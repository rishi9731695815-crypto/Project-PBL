import { useEffect } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { trackSchemeApplication } from "../services/api.js";

export default function SchemeInfoModal({ scheme, onClose, t, localized }) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!scheme) return null;
  return <div className="modal-backdrop scheme-info-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="scheme-info-panel" role="dialog" aria-modal="true" aria-labelledby="scheme-info-title">
      <button className="icon-button scheme-info-close" onClick={onClose} aria-label={t("close")}><X size={20} /></button>
      <p className="eyebrow">{localized(scheme.category)} · {t("details")}</p>
      <h2 id="scheme-info-title">{scheme.name}</h2>
      <p className="scheme-info-summary">{scheme.summary}</p>
      <div className="scheme-info-highlights">
        <div><span>{t("potentialBenefit")}</span><strong>{scheme.benefit}</strong></div>
        <div><span>{t("whoEligible")}</span><strong>{scheme.eligibility}</strong></div>
      </div>
      <div className="scheme-info-columns">
        <section>
          <h3>{t("documentsNeeded")}</h3>
          <ul>{(scheme.documents || []).map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
        <section>
          <h3>{t("applicationSteps")}</h3>
          <ol>{(scheme.procedure || []).map((item) => <li key={item}>{item}</li>)}</ol>
        </section>
      </div>
      <p className="scheme-info-note">{scheme.checklistNote} {t("checklistNotice")}</p>
      <a className="scheme-info-official" href={scheme.official} target="_blank" rel="noreferrer" onClick={() => trackSchemeApplication(scheme.id, scheme.name)}>
        {t("officialApplicationLink")} <ArrowUpRight size={17} />
      </a>
    </section>
  </div>;
}
