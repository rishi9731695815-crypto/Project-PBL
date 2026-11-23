import { useState } from "react";
import { ArrowRight, ShieldCheck, Sparkles, X } from "lucide-react";

export default function SchemeAssistant({ onClose, allSchemes, t }) {
  const [messages, setMessages] = useState([{ by: "assistant", text: t("assistantIntro") }]);
  const [question, setQuestion] = useState("");

  function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    const normalized = text.toLowerCase();
    const found = allSchemes.filter((scheme) =>
      `${scheme.category} ${scheme.name} ${scheme.summary} ${scheme.need.join(" ")}`
        .toLowerCase().split(/\s+/).some((word) => word.length > 3 && normalized.includes(word))
    );
    const reply = found.length
      ? t("assistantMatched").replace("{schemes}", found.map((scheme) => scheme.name).join(", "))
      : t("assistantNoMatch");
    setMessages((items) => [...items, { by: "user", text }, { by: "assistant", text: reply }]);
    setQuestion("");
  }

  return <div className="modal-backdrop" onMouseDown={onClose}>
    <section className="assistant-panel" onMouseDown={(event) => event.stopPropagation()} aria-label="Scheme assistant">
      <div className="panel-heading"><div className="assistant-avatar"><Sparkles size={19} /></div><div><strong>{t("schemeGuide")}</strong><span>{t("searchCatalog")}</span></div><button className="icon-button" onClick={onClose} aria-label="Close"><X /></button></div>
      <div className="assistant-note"><ShieldCheck size={16} />{t("guideDisclaimer")}</div>
      <div className="conversation">{messages.map((message, index) => <p key={index} className={`chat-bubble ${message.by}`}>{message.text}</p>)}</div>
      <form className="chat-entry" onSubmit={ask}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={t("askSupport")} aria-label="Ask the scheme guide" /><button aria-label={t("send")}><ArrowRight size={18} /></button></form>
    </section>
  </div>;
}
