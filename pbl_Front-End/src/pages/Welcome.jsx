import { ArrowUpRight, Leaf } from "lucide-react";
import LightTunnel from "../components/LightTunnel";
import "./Welcome.css";

export default function Welcome({ t, onNavigate }) {
  return <section className="welcome-screen" aria-labelledby="welcome-title">
    <LightTunnel
      className="welcome-screen__tunnel"
      cableColor="#ffffff"
      pulseColor="#3b82f6"
      tunnelColor="#ffffff"
      cableCount={56}
      pulseDensity={0.55}
      dpr={1}
      flowDirection="inward"
      mouseInteraction
      clickSurge
      aria-hidden="true"
    />
    <div className="welcome-screen__glow" aria-hidden="true" />
    <div className="welcome-screen__grid" aria-hidden="true" />
    <div className="welcome-screen__content">
      <div className="welcome-screen__brand"><span className="welcome-screen__mark"><img src="/scheme-civic-logo.png" alt="" /></span><span>Jan<span>Sahay</span></span></div>
      <p className="welcome-screen__kicker">{t("heroKicker")}</p>
      <h1 id="welcome-title">{t("heroFirst")}<br /><em>{t("heroSecond")}</em></h1>
      <p className="welcome-screen__copy">{t("heroCopy")}</p>
      <div className="welcome-screen__actions">
        <button className="welcome-screen__login" onClick={() => onNavigate("login")}>{t("login")}<ArrowUpRight size={17} aria-hidden="true" /></button>
        <button className="welcome-screen__signup" onClick={() => onNavigate("register")}>{t("signup")}</button>
      </div>
    </div>
    <div className="welcome-screen__corner-note" aria-hidden="true"><span />A clearer guide to public support</div>
  </section>;
}
