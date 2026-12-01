import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Clock3, MessageCircle, Save, Search, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import HomeHero from "../components/HomeHero.jsx";
import ElectricBorder from "../components/ElectricBorder.jsx";
import { getUserDashboard } from "../services/api.js";
import "./HomeDashboard.css";

function SchemeRows({ items, onDetails, emptyText, showClicks = false }) {
  if (!items?.length) return <p className="dashboard-empty">{emptyText}</p>;
  return <div className="dashboard-scheme-list">{items.map((scheme) => <article className="dashboard-scheme-row" key={scheme.id || scheme._id}>
    <span className="dashboard-scheme-icon"><BookOpen size={16}/></span>
    <div className="dashboard-scheme-copy"><strong>{scheme.name}</strong><span>{scheme.category}{showClicks ? ` · ${scheme.clicks} official page opens` : ""}</span>{scheme.benefit && <small>{scheme.benefit}</small>}</div>
    <button type="button" onClick={() => onDetails(scheme)} aria-label={`View ${scheme.name}`}>View <ArrowRight size={14}/></button>
  </article>)}</div>;
}

function DashboardCard({ children, className = "" }) {
  return <ElectricBorder className={`dashboard-card-electric ${className}`} color="#68a9ff" glowColor="#3b82f6" speed={0.45} chaos={0.25} spread={0.28} strands={2} thickness={1} glow={0.28} intensity={0.5} flicker={0.24} arcs={0} borderRadius={16} interactive={false} intro={false} style={{ height: "100%" }}>
    <section className="user-dashboard-card">{children}</section>
  </ElectricBorder>;
}

export default function Home({ t, navigateTo, openAssistant, user, onDetails, heroImage }) {
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const preferenceKey = (user?.preferredCategories || []).slice().sort().join("|");

  useEffect(() => {
    if (!user) { setDashboard(null); return; }
    let active = true;
    getUserDashboard().then((data) => { if (active) { setDashboard(data); setDashboardError(""); } })
      .catch((error) => { if (active) setDashboardError(error.response?.data?.message || "Could not load the dashboard data."); });
    return () => { active = false; };
  }, [user?.id, preferenceKey]);

  return <>
    <HomeHero t={t} navigateTo={navigateTo} openAssistant={openAssistant} heroImage={heroImage} />

    {user && <section className="user-dashboard page-width" aria-label="Your JanSahay dashboard">
      <div className="user-dashboard-heading"><div><p className="eyebrow">PERSONALIZED FOR YOU</p><h1>Your dashboard</h1><p>Fresh schemes and popular starting points from the current catalogue.</p></div><button type="button" onClick={() => navigateTo("saved")}><Save size={16}/> Saved schemes</button></div>
      {dashboardError && <p className="user-dashboard-error" role="alert">{dashboardError}</p>}
      <div className="user-dashboard-grid">
        <DashboardCard className="user-dashboard-recommendations">
          <div className="user-dashboard-card-heading"><span><Sparkles size={17}/></span><div><h2>Recommended for you</h2><p>{dashboard?.personalized ? "Matched to who you said the scheme is for" : "Popular picks from JanSahay"}</p></div></div>
          <SchemeRows items={dashboard?.recommended} onDetails={onDetails} emptyText="No matching schemes are available yet."/>
        </DashboardCard>
        <DashboardCard>
          <div className="user-dashboard-card-heading"><span><TrendingUp size={17}/></span><div><h2>Trending schemes</h2><p>Most opened official pages · last 30 days</p></div></div>
          <SchemeRows items={dashboard?.trending} onDetails={onDetails} emptyText="No official page opens have been recorded yet." showClicks/>
        </DashboardCard>
        <DashboardCard>
          <div className="user-dashboard-card-heading"><span><Clock3 size={17}/></span><div><h2>Recently added</h2><p>Newest schemes in JanSahay</p></div></div>
          <SchemeRows items={dashboard?.newest} onDetails={onDetails} emptyText="No schemes have been added yet."/>
        </DashboardCard>
      </div>
    </section>}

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
