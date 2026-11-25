import { useEffect, useRef, useState } from "react";
import { ArrowRight, LoaderCircle, Sparkles, X } from "lucide-react";
import { askAssistant } from "../services/api.js";
import AssistantMarkdown from "./AssistantMarkdown.jsx";
import { readAssistantChat, saveAssistantChat } from "./assistantChatSession.js";
import ElectricBorder from "./ElectricBorder.jsx";

function assistantErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED") return "The assistant took too long to respond. Please try again.";
  return "Could not connect to the JanSahay backend. Make sure the backend server is running, then try again.";
}

export default function SchemeAssistant({ onClose, t, user }) {
  const greeting = user?.name ? `Hi ${user.name}! What can I do for you?` : "Hi! What can I do for you?";
  const [messages, setMessages] = useState(() => readAssistantChat(user?.id, greeting, greeting));
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const conversationRef = useRef(null);
  useEffect(() => { saveAssistantChat(user?.id, messages); }, [user?.id, messages]);
  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || loading) return;
    setMessages((items) => [...items, { role: "user", text }]);
    setQuestion("");
    setLoading(true);
    try {
      const answer = await askAssistant(text);
      setMessages((items) => [...items, { role: "assistant", text: answer }]);
    } catch (error) {
      setMessages((items) => [...items, { role: "assistant", text: assistantErrorMessage(error) }]);
    } finally {
      setLoading(false);
    }
  }

  return <div className="modal-backdrop" onMouseDown={onClose}>
    <ElectricBorder className="assistant-electric-border" color="#68a9ff" glowColor="#3b82f6" speed={0.55} chaos={0.28} spread={0.32} strands={2} thickness={1.15} glow={0.32} intensity={0.58} flicker={0.28} arcs={0} borderRadius={19} interactive={false} style={{ width: "min(550px, 100%)" }}>
      <section className="assistant-panel" onMouseDown={(event) => event.stopPropagation()} aria-label="Scheme assistant">
        <div className="panel-heading"><div className="assistant-avatar"><Sparkles size={19} /></div><div><strong>{t("schemeGuide")}</strong><span>{t("searchCatalog")}</span></div><button className="icon-button" onClick={onClose} aria-label="Close"><X /></button></div>
        <div ref={conversationRef} className="conversation" aria-live="polite">{messages.map((message, index) => <div key={index} className={`chat-bubble ${message.role}`}>{message.role === "assistant" ? <AssistantMarkdown>{message.text}</AssistantMarkdown> : message.text}</div>)}{loading && <p className="chat-bubble assistant">Thinking…</p>}</div>
        <form className="chat-entry" onSubmit={ask}><input value={question} onChange={(event) => { setQuestion(event.target.value); if (conversationRef.current) conversationRef.current.scrollTop = conversationRef.current.scrollHeight; }} placeholder={t("askSupport")} aria-label="Ask the scheme guide" disabled={loading} /><button aria-label={loading ? "Sending message" : t("send")} disabled={loading || !question.trim()}>{loading ? <LoaderCircle size={18} className="chat-loading-spinner"/> : <ArrowRight size={18} />}</button></form>
      </section>
    </ElectricBorder>
  </div>;
}
