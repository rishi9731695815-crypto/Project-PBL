import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import FlipCard from "./FlipCard.jsx";
import SchemeSaveToggle from "./SchemeSaveToggle.jsx";

export default function PortalSchemeCard({ scheme, saved, onSave, onDetails, t, localized }) {
  const [flipped, setFlipped] = useState(false);
  const cardImage = scheme.image || scheme.imageUrl || scheme.thumbnail || "";

  return <article className={`scheme-card flip-scheme-card ${scheme.color}`}>
    <SchemeSaveToggle
      saved={saved}
      onToggle={() => onSave(scheme.id)}
      saveLabel={t("saveScheme")}
      savedLabel={t("savedState")}
      removeLabel={t("removeSaved")}
    />
    <FlipCard
      className="scheme-flip"
      flipped={flipped}
      onFlipChange={setFlipped}
      label={scheme.name}
      front={<div className={`scheme-flip-copy scheme-flip-front${cardImage ? " has-art" : ""}`}>
        <span className="category-tag">{localized(scheme.category)}</span>
        <h3>{scheme.name}</h3>
        {cardImage && <div key={cardImage} className="scheme-card-art"><img src={cardImage} alt={`${scheme.name} scheme`} loading="lazy" onError={event => { event.currentTarget.parentElement.hidden = true; }}/></div>}
        <span className="flip-prompt">{t("selectCard")} <RotateCcw size={14} /></span>
      </div>}
      back={<div className="scheme-flip-copy scheme-flip-back">
        <span className="category-tag">{localized(scheme.category)}</span>
        <p>{scheme.summary}</p>
        <div className="flip-benefit"><span>{t("offer")}</span><strong>{scheme.benefit}</strong></div>
        <small>{scheme.eligibility}</small>
        <span className="flip-prompt">{t("flipBack")} <RotateCcw size={14} /></span>
      </div>}
    />
    {flipped && <button className="scheme-view-more" onClick={() => onDetails(scheme)}>
      {t("viewMore")} <ArrowRight size={16} />
    </button>}
  </article>;
}
