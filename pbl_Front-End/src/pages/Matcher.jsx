import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Sparkles } from "lucide-react";

const needs = ["Education", "Healthcare", "Housing", "Income support", "Start or grow a business", "Banking"];
const audiences = ["Student", "Farmer", "Worker", "Family", "Business owner"];

export default function Matcher({ catalogue, t, localized, onDetails }) {
  const [answers, setAnswers] = useState({ need: "", audience: "" });
  const [showMatches, setShowMatches] = useState(false);
  const matches = useMemo(() => {
    if (!showMatches) return [];
    return catalogue.map((scheme) => ({
      scheme,
      score: Number(!answers.need || (scheme.need || []).includes(answers.need)) + Number(!answers.audience || (scheme.audience || []).includes(answers.audience)),
    })).filter((result) => result.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((result) => result.scheme);
  }, [answers, catalogue, showMatches]);

  return <section className="matcher page-width" id="matcher">
    <div className="matcher-title">
      <span className="matcher-icon"><Sparkles size={18} /></span>
      <div><p className="eyebrow">{t("matchKicker")}</p><h2>{t("matchTitle")}</h2></div>
    </div>
    <div className="matcher-fields">
      <label>{t("lookingFor")}<span className="select-wrap"><select value={answers.need} onChange={(event) => setAnswers({ ...answers, need: event.target.value })}>
        <option value="">{t("anySupport")}</option>{needs.map((item) => <option key={item} value={item}>{localized(item)}</option>)}
      </select><ChevronDown size={16} /></span></label>
      <label>{t("forWhom")}<span className="select-wrap"><select value={answers.audience} onChange={(event) => setAnswers({ ...answers, audience: event.target.value })}>
        <option value="">{t("myselfFamily")}</option>{audiences.map((item) => <option key={item} value={item}>{localized(item)}</option>)}
      </select><ChevronDown size={16} /></span></label>
      <button className="button button-dark matcher-button" onClick={() => setShowMatches(true)}>{t("showMatches")} <ArrowRight size={16} /></button>
    </div>
    {showMatches && <div className="match-results">
      <div className="match-explainer"><Check size={17} />{t("matchNotice")}</div>
      {matches.length ? <div className="match-list">{matches.map((scheme) => <button key={scheme.id} onClick={() => onDetails(scheme)}>
        <span><strong>{scheme.name}</strong><small>{localized(scheme.category)} · {scheme.benefit}</small></span><ArrowRight size={17} />
      </button>)}</div> : <p>{t("noMatches")}</p>}
    </div>}
  </section>;
}
