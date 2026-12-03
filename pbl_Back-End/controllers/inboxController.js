import Scheme from "../models/Scheme.js";
import User from "../models/User.js";

export async function listInbox(req, res) {
  const activeSchemes = await Scheme.find({}, { id: 1, name: 1 }).lean();
  const activeSchemeIds = new Set(activeSchemes.map((scheme) => String(scheme.id)));
  const activeSchemeNames = new Set(activeSchemes.map((scheme) => String(scheme.name).trim().toLocaleLowerCase()));
  const isLaxmithTestNotice = (message) => message.type.startsWith("scheme-")
    && /^laxmith\s+was\s+(?:added|updated|removed)$/i.test(String(message.title || "").trim());
  const testNotices = (req.user.inbox || []).filter(isLaxmithTestNotice);
  const staleUpdates = (req.user.inbox || []).filter((message) => {
    if (message.type !== "scheme-update") return false;
    if (isLaxmithTestNotice(message)) return false;
    if (message.sourceId) return !activeSchemeIds.has(String(message.sourceId));
    const legacyName = String(message.title || "").replace(/\s+was updated$/i, "").trim().toLocaleLowerCase();
    return !legacyName || !activeSchemeNames.has(legacyName);
  });
  const cleanupIds = [...new Set([...staleUpdates, ...testNotices].map((message) => String(message._id)))];
  if (cleanupIds.length) {
    // Pull just the stale subdocuments so concurrent inbox reads/marks cannot
    // overwrite each other through a versioned User document save.
    await User.updateOne({ _id: req.user._id }, { $pull: { inbox: { _id: { $in: cleanupIds } } } });
  }
  const freshUser = cleanupIds.length ? await User.findById(req.user._id).select("inbox").lean() : req.user;
  const messages = (freshUser?.inbox || []).slice().sort((left, right) => right.createdAt - left.createdAt);
  return res.json({ messages, unreadCount: messages.filter((message) => !message.readAt).length });
}

export async function markInboxMessageRead(req, res) {
  const updatedUser = await User.findOneAndUpdate(
    { _id: req.user._id, "inbox._id": req.params.id },
    { $set: { "inbox.$.readAt": new Date() } },
    { returnDocument: "after", projection: { inbox: 1 } },
  ).lean();
  const message = updatedUser?.inbox?.find((item) => String(item._id) === String(req.params.id));
  if (!message) return res.status(404).json({ message: "Inbox message not found." });
  return res.json({ message });
}

export async function markAllInboxRead(req, res) {
  const now = new Date();
  await User.updateOne(
    { _id: req.user._id },
    { $set: { "inbox.$[notice].readAt": now } },
    { arrayFilters: [{ "notice.readAt": null }] },
  );
  return res.json({ unreadCount: 0 });
}
