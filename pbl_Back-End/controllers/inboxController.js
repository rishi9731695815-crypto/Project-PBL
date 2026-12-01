import Scheme from "../models/Scheme.js";

export async function listInbox(req, res) {
  const activeSchemes = await Scheme.find({}, { id: 1, name: 1 }).lean();
  const activeSchemeIds = new Set(activeSchemes.map((scheme) => String(scheme.id)));
  const activeSchemeNames = new Set(activeSchemes.map((scheme) => String(scheme.name).trim().toLocaleLowerCase()));
  const staleUpdates = (req.user.inbox || []).filter((message) => {
    if (message.type !== "scheme-update") return false;
    if (message.sourceId) return !activeSchemeIds.has(String(message.sourceId));
    const legacyName = String(message.title || "").replace(/\s+was updated$/i, "").trim().toLocaleLowerCase();
    return !legacyName || !activeSchemeNames.has(legacyName);
  });
  if (staleUpdates.length) {
    const staleIds = new Set(staleUpdates.map((message) => String(message.sourceId || "")));
    const staleNames = new Set(staleUpdates.map((message) => String(message.title || "").replace(/\s+was updated$/i, "").trim().toLocaleLowerCase()));
    const retainedMessages = (req.user.inbox || []).filter((message) => {
      if (message.type !== "scheme-update") return true;
      if (message.sourceId) return !staleIds.has(String(message.sourceId));
      const legacyName = String(message.title || "").replace(/\s+was updated$/i, "").trim().toLocaleLowerCase();
      return !staleNames.has(legacyName);
    });
    const alreadyNotified = new Set(retainedMessages.filter((message) => message.type === "scheme-removed").map((message) => String(message.sourceId || message.title || "").toLocaleLowerCase()));
    const removedAt = new Date();
    for (const message of staleUpdates) {
      const sourceId = String(message.sourceId || "");
      const schemeName = String(message.title || "Scheme").replace(/\s+was updated$/i, "").trim();
      if (alreadyNotified.has((sourceId || schemeName).toLocaleLowerCase())) continue;
      retainedMessages.push({
        type: "scheme-removed",
        title: `${schemeName || "Scheme"} was removed`,
        message: "This scheme is no longer available in the JanSahay catalogue.",
        sourceId,
        createdAt: removedAt,
        readAt: null,
      });
      alreadyNotified.add((sourceId || schemeName).toLocaleLowerCase());
    }
    req.user.inbox = retainedMessages.slice(-100);
    await req.user.save();
  }
  const messages = (req.user.inbox || []).slice().sort((left, right) => right.createdAt - left.createdAt);
  return res.json({ messages, unreadCount: messages.filter((message) => !message.readAt).length });
}

export async function markInboxMessageRead(req, res) {
  const message = req.user.inbox.id(req.params.id);
  if (!message) return res.status(404).json({ message: "Inbox message not found." });
  if (!message.readAt) {
    message.readAt = new Date();
    await req.user.save();
  }
  return res.json({ message });
}

export async function markAllInboxRead(req, res) {
  const now = new Date();
  let changed = false;
  for (const message of req.user.inbox || []) {
    if (!message.readAt) { message.readAt = now; changed = true; }
  }
  if (changed) await req.user.save();
  return res.json({ unreadCount: 0 });
}
