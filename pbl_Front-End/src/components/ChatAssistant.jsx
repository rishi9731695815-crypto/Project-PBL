import { useEffect, useRef, useState } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { askAssistant } from "../services/api.js";
import AssistantMarkdown from "./AssistantMarkdown.jsx";
import { readAssistantChat, saveAssistantChat } from "./assistantChatSession.js";

function assistantErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED") return "The assistant took too long to respond. Please try again.";
  return "Could not connect to the JanSahay backend. Make sure the backend server is running, then try again.";
}

export default function ChatAssistant() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState(() => readAssistantChat("Hello! Ask me about JanSahay, available schemes, your saved schemes, or current trends."));
  const messagesRef = useRef(null);
  useEffect(() => { saveAssistantChat(messages); }, [messages]);
  useEffect(() => {
    const conversation = messagesRef.current;
    if (conversation) conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setMessages((items) => [...items, { role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const history = messages.slice(-6).map(({ role, text: content }) => ({ role, content }));
      const answer = await askAssistant(text, { history });
      setMessages((items) => [...items, { role: "assistant", text: answer }]);
    } catch (error) {
      setMessages((items) => [...items, { role: "assistant", text: assistantErrorMessage(error) }]);
    } finally {
      setBusy(false);
    }
  }

  return <section className="chat-box"><div ref={messagesRef} className="chat-messages" aria-live="polite">{messages.map((message, index) => <div key={index} className={`chat-message ${message.role === "user" ? "user-message" : "bot-message"}`}>{message.role === "assistant" ? <AssistantMarkdown>{message.text}</AssistantMarkdown> : message.text}</div>)}{busy && <p className="chat-message bot-message">Thinking…</p>}</div><form className="chat-form" onSubmit={send}><input value={input} onChange={(event) => { setInput(event.target.value); if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight; }} placeholder="Ask about a scheme or what's trending…" disabled={busy}/><button aria-label={busy ? "Sending message" : "Send"} disabled={busy || !input.trim()}>{busy ? <LoaderCircle size={18} className="chat-loading-spinner"/> : <ArrowUp size={18}/>}</button></form><small>Your message and relevant JanSahay data are sent to Groq for replies. Account name or saved-scheme details are included only when you ask about them. Verify requirements with official sources.</small></section>;
}
