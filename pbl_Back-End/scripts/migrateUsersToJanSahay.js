import "dotenv/config";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

try {
  await client.connect();
  const sourceDatabase = client.db("test");
  const source = sourceDatabase.collection("users");
  const destination = client.db("jansahay").collection("users");
  const users = await source.find({}).toArray();
  const destinationCount = await destination.countDocuments({});
  const ids = users.map(({ _id }) => _id);
  const existingIds = new Set((await destination.find({ _id: { $in: ids } }, { projection: { _id: 1 } }).toArray()).map(({ _id }) => String(_id)));
  const pending = users.filter(({ _id }) => !existingIds.has(String(_id)));
  const emails = pending.map(({ email }) => email).filter(Boolean);
  const conflictingEmails = await destination.countDocuments({ email: { $in: emails } });

  console.log(JSON.stringify({
    sourceDatabase: sourceDatabase.databaseName,
    sourceUsers: users.length,
    destinationDatabase: "jansahay",
    destinationUsers: destinationCount,
    usersToCopy: pending.length,
    emailConflicts: conflictingEmails,
    mode: process.argv.includes("--apply") ? "apply" : "dry-run",
  }));

  if (!process.argv.includes("--apply")) {
    console.log("Review the counts, then rerun with --apply to copy missing user documents. Source records remain untouched.");
  } else if (conflictingEmails > 0) {
    throw new Error("Copy stopped: destination already has a different user with a matching email.");
  } else if (pending.length > 0) {
    await destination.insertMany(pending, { ordered: true });
    console.log(`Copied ${pending.length} user document(s). The source records remain in the original database.`);
  } else {
    console.log("No user documents need copying.");
  }
} catch (error) {
  console.error("User migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
