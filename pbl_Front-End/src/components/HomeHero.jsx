import { ArrowDownRight, MessageCircle } from "lucide-react";
import PatternWaves from "./PatternWaves.jsx";
import "./HomeHero.css";

export default function HomeHero({ t, navigateTo, openAssistant, heroImage = "" }) {
  return <section className={`home-hero${heroImage ? " home-hero--custom-image" : ""}`} aria-labelledby="home-hero-title">
    {heroImage && <img className="home-hero__background" src={heroImage} alt="" aria-hidden="true" />}
    <div className="home-hero__surface" aria-hidden="true" />
    <PatternWaves
      className="home-hero__pattern"
      preset="pond"
      pattern="dot"
      wave="ripple"
      color="#75a8ff"
      backgroundColor="rgba(0, 0, 0, 0)"
      spacing={12}
      markSize={0.86}
      depth={0.82}
      shine={1.1}
      contrast={1.38}
      speed={0.5}
      scale={1}
      direction={35}
      opacity={0.94}
      fade="edges"
      fadeSize={0.2}
      interactive
      cursorSize={70}
      cursorStrength={0.88}
      intro
    />
    <div className="home-hero__content">
      <p className="home-hero__kicker"><span />{t("heroKicker")}</p>
      <h1 id="home-hero-title" className="home-hero__title">
        {t("heroFirst")}<br /><em>{t("heroSecond")}</em>
      </h1>
      <p className="home-hero__description">{t("heroCopy")}</p>
      <div className="home-hero__actions">
        <button className="home-hero__button home-hero__button--primary" onClick={() => navigateTo("matcher")}>
          {t("findScheme")} <ArrowDownRight size={17} />
        </button>
        <button className="home-hero__button home-hero__button--secondary" onClick={openAssistant}>
          <MessageCircle size={17} /> {t("askGuide")}
        </button>
      </div>
    </div>
    <span className="home-hero__wordmark" aria-hidden="true">JANSAHAY</span>
  </section>;
}
