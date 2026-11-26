import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { askAssistant } from "../services/api.js";
import AssistantMarkdown from "./AssistantMarkdown.jsx";
import { readAssistantChat, saveAssistantChat } from "./assistantChatSession.js";
import ElectricBorder from "./ElectricBorder.jsx";
import PromptBar from "./PromptBar.jsx";

const NO_OPTIONS = [];

function assistantErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED") return "The assistant took too long to respond. Please try again.";
  return "Could not connect to the JanSahay backend. Make sure the backend server is running, then try again.";
}

const ChatBubble = memo(function ChatBubble({ message }) {
  return <div className={`chat-bubble ${message.role}`}>{message.role === "assistant" ? <AssistantMarkdown>{message.text}</AssistantMarkdown> : message.text}</div>;
});

export default function SchemeAssistant({ onClose, t, user }) {
  const greeting = user?.name ? `Hi ${user.name}! What can I do for you?` : "Hi! What can I do for you?";
  const [messages, setMessages] = useState(() => readAssistantChat(user?.id, greeting, greeting));
  const messagesRef = useRef(messages);
  const [loading, setLoading] = useState(false);
  const conversationRef = useRef(null);
  const loadingRef = useRef(false);
  const requestRef = useRef(null);

  useEffect(() => { messagesRef.current = messages; saveAssistantChat(user?.id, messages); }, [user?.id, messages]);
  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages]);
  useEffect(() => () => requestRef.current?.abort(), []);

  const ask = useCallback(async (text) => {
    const prompt = text.trim();
    if (!prompt || loadingRef.current) return;
    loadingRef.current = true;
    const controller = new AbortController();
    requestRef.current = controller;
    const history = messagesRef.current.slice(-6).map(({ role, text }) => ({ role, content: text.slice(0, 700) }));
    setMessages((items) => [...items, { role: "user", text: prompt }]);
    setLoading(true);
    try {
      const answer = await askAssistant(prompt, { signal: controller.signal, history });
      setMessages((items) => [...items, { role: "assistant", text: answer }]);
    } catch (error) {
      if (!controller.signal.aborted) setMessages((items) => [...items, { role: "assistant", text: assistantErrorMessage(error) }]);
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const stop = useCallback(() => requestRef.current?.abort(), []);

  return <div className="modal-backdrop assistant-backdrop" onMouseDown={onClose}>
    <ElectricBorder className="assistant-electric-border" color="#68a9ff" glowColor="#3b82f6" speed={0.3} chaos={0.12} spread={0.12} strands={1} thickness={0.8} glow={0.14} intensity={0.32} flicker={0.08} arcs={0} borderRadius={19} interactive={false} pixelRatio={0.9} frameRate={18} style={{ width: "min(550px, 100%)" }}>
      <section className="assistant-panel" onMouseDown={(event) => event.stopPropagation()} aria-label="Scheme assistant">
        <div className="panel-heading"><div className="assistant-avatar"><Sparkles size={19} /></div><div><strong>{t("schemeGuide")}</strong><span>{t("searchCatalog")}</span></div><button className="icon-button" onClick={onClose} aria-label="Close"><X /></button></div>
        <div ref={conversationRef} className="conversation" aria-live="polite">{messages.map((message, index) => <ChatBubble key={index} message={message}/>)}{loading && <p className="chat-bubble assistant">Thinking…</p>}</div>
        <PromptBar className="scheme-assistant-prompt" placeholder={t("askSupport")} sources={NO_OPTIONS} commands={NO_OPTIONS} models={NO_OPTIONS} efforts={NO_OPTIONS} sparkBoost={0} width={550} radius={12} background="#091326" color="#e5edfc" menuBackground="#14213b" sparkColor="#76a9ff" busy={loading} onSend={ask} onStop={stop}/>
      </section>
    </ElectricBorder>
  </div>;
}
