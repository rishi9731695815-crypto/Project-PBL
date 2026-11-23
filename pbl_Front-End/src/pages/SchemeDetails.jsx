import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Loading from "./Loading.jsx";
import { getScheme } from "../services/api.js";

export default function SchemeDetails({ schemeId, t, localized, onBack }) {
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    getScheme(schemeId)
      .then((result) => {
        if (!active) return;
        setScheme(result || null);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [schemeId]);

  if (loading) return <Loading label={t("loadingScheme")} />;
  if (failed || !scheme) return <section className="scheme-detail-page page-width">
    <button className="detail-back" onClick={onBack}><ArrowLeft size={17} /> {t("backToSchemes")}</button>
    <div className="empty-state"><h2>{t("schemeUnavailable")}</h2><button className="text-button" onClick={onBack}>{t("backToSchemes")}</button></div>
  </section>;

  return <article className="scheme-detail-page page-width">
    <button className="detail-back" onClick={onBack}><ArrowLeft size={17} /> {t("backToSchemes")}</button>
    <div className="scheme-detail-card">
      <span className="category-tag">{localized(scheme.category)}</span>
      <p className="eyebrow">{t("schemeOverview")}</p>
      <h1>{scheme.name}</h1>
      <p className="details-summary">{scheme.summary || scheme.description}</p>
      <dl className="details-list">
        <div><dt>{t("potentialBenefit")}</dt><dd>{scheme.benefit || t("benefitCheckOfficial")}</dd></div>
        <div><dt>{t("whoEligible")}</dt><dd>{scheme.eligibility || t("eligibilityCheckOfficial")}</dd></div>
        <div><dt>{t("source")}</dt><dd>{scheme.updated || t("officialSource")}</dd></div>
      </dl>
      <p className="source-note">{t("verifyNotice")}</p>
      {(scheme.official || scheme.link) && <a className="button button-dark" href={scheme.official || scheme.link} target="_blank" rel="noreferrer">{t("visitOfficial")} <ExternalLink size={16} /></a>}
    </div>
  </article>;
}
