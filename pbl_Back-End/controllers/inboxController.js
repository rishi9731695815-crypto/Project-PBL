export async function listInbox(req, res) {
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
