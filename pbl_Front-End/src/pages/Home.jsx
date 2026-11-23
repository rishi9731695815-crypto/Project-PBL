import { ArrowRight, MessageCircle, Search, ShieldCheck, Sparkles } from "lucide-react";
import HomeHero from "../components/HomeHero.jsx";

export default function Home({ t, navigateTo, openAssistant }) {
  return <>
    <HomeHero t={t} navigateTo={navigateTo} openAssistant={openAssistant} />

    <section className="feature-panel page-width" aria-label="Portal features">
      <button className="portal-feature" onClick={() => navigateTo("explore")}>
        <span className="portal-feature-icon"><Search size={25} /></span>
        <h2>{t("featureExplore")}</h2><p>{t("featureExploreText")}</p>
      </button>
      <button className="portal-feature" onClick={() => navigateTo("matcher")}>
        <span className="portal-feature-icon"><Sparkles size={25} /></span>
        <h2>{t("featureMatch")}</h2><p>{t("featureMatchText")}</p>
      </button>
      <button className="portal-feature" onClick={openAssistant}>
        <span className="portal-feature-icon"><ShieldCheck size={25} /></span>
        <h2>{t("featureTrusted")}</h2><p>{t("featureTrustedText")}</p>
      </button>
    </section>

    <section className="human-help page-width">
      <div className="human-help-icon"><MessageCircle size={20} /></div>
      <div>
        <p className="eyebrow">{t("helpKicker")}</p>
        <h2>{t("helpTitle")}</h2>
        <p>{t("helpText")}</p>
      </div>
      <button className="button button-outline" onClick={openAssistant}>{t("openGuide")} <ArrowRight size={16} /></button>
    </section>
  </>;
}
