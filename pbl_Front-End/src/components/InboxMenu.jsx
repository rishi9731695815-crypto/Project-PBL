import { useEffect, useRef, useState } from "react";
import { CheckCheck, Mail, X } from "lucide-react";
import { getInbox, markAllInboxRead, markInboxRead } from "../services/api.js";
import "./InboxMenu.css";

export default function InboxMenu({ user }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const rootRef = useRef(null);
  const unreadCount = messages.filter((message) => !message.readAt).length;

  useEffect(() => {
    if (!user?.id) { setMessages([]); setOpen(false); return undefined; }
    let active = true;
    getInbox().then((data) => { if (active) { setMessages(data.messages || []); setError(""); } })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load your inbox."); });
    return () => { active = false; };
  }, [user?.id, open]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [open]);

  async function markRead(message) {
    if (message.readAt) return;
    try {
      const updated = await markInboxRead(message._id);
      setMessages((items) => items.map((item) => item._id === updated._id ? updated : item));
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not mark this message as read."); }
  }

  async function markEverythingRead() {
    try {
      await markAllInboxRead();
      const readAt = new Date().toISOString();
      setMessages((items) => items.map((item) => item.readAt ? item : { ...item, readAt }));
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not update your inbox."); }
  }

  return <div className="inbox-menu" ref={rootRef}>
    <button type="button" className="inbox-trigger" aria-label={`Inbox${unreadCount ? `, ${unreadCount} unread` : ""}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}><Mail size={19}/>{unreadCount > 0 && <span>{unreadCount > 99 ? "99+" : unreadCount}</span>}</button>
    {open && <section className="inbox-popover" aria-label="Inbox messages">
      <header><div><h2>Inbox</h2><p>{unreadCount ? `${unreadCount} unread message${unreadCount === 1 ? "" : "s"}` : "Your JanSahay updates"}</p></div><button type="button" aria-label="Close inbox" onClick={() => setOpen(false)}><X size={17}/></button></header>
      {unreadCount > 0 && <button type="button" className="inbox-mark-all" onClick={markEverythingRead}><CheckCheck size={14}/> Mark all read</button>}
      {error && <p className="inbox-error" role="alert">{error}</p>}
      <div className="inbox-message-list">{messages.length ? messages.map((message) => <button type="button" key={message._id} className={`inbox-message${message.readAt ? " is-read" : " is-unread"}`} onClick={() => markRead(message)}><span className={`inbox-message-type ${message.type === "scheme-update" ? "is-scheme" : "is-reply"}`}>{message.type === "scheme-update" ? "Scheme update" : "Feedback reply"}</span><strong>{message.title}</strong><span className="inbox-message-date">{new Date(message.createdAt).toLocaleString()}</span><span className="inbox-message-copy">{message.message}</span></button>) : !error && <p className="inbox-empty">No messages yet. Scheme updates and feedback replies will appear here.</p>}</div>
    </section>}
  </div>;
}
