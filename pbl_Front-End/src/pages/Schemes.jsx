import { useMemo, useState } from "react";
import { ChevronDown, Filter, Search, X } from "lucide-react";
import PortalSchemeCard from "../components/PortalSchemeCard.jsx";

export default function Schemes({ schemes, saved, showSaved = false, onSave, onDetails, onViewMore, t, localized, onBrowseAll }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All areas");
  const categories = ["All areas", ...new Set(schemes.map((item) => item.category))];
  const visibleSchemes = useMemo(() => {
    const term = query.trim().toLowerCase();
    return schemes.filter((scheme) => {
      const textMatch = !term || `${scheme.name} ${scheme.category} ${scheme.summary} ${scheme.eligibility}`.toLowerCase().includes(term);
      const categoryMatch = category === "All areas" || scheme.category === category;
      return textMatch && categoryMatch && (!showSaved || saved.includes(scheme.id));
    });
  }, [category, query, saved, schemes, showSaved]);

  return <section className="explore-section page-width" id="explore">
    <div className="section-head"><div>
      <p className="eyebrow">{t("directory")}</p>
      <h2>{showSaved ? t("savedTitle") : t("exploreTitle")}</h2>
      <p className="section-subtitle">{t("directoryText")}</p>
    </div><span className="result-count">{visibleSchemes.length} {t("shown")}</span></div>
    <div className="directory-tools">
      <label className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")} />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}</label>
      <label className="category-select"><Filter size={16} /><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={t("allAreas")}>{categories.map((item) => <option key={item} value={item}>{localized(item)}</option>)}</select><ChevronDown size={15} /></label>
    </div>
    {visibleSchemes.length ? <div className="scheme-grid">{visibleSchemes.map((scheme) => <PortalSchemeCard key={scheme.id} scheme={scheme} saved={saved.includes(scheme.id)} onSave={onSave} onDetails={onViewMore ?? onDetails} t={t} localized={localized} />)}</div> : <div className="empty-state">
      <div className="empty-icon"><Search size={22} /></div><h3>{showSaved ? t("nothingSaved") : t("noSchemes")}</h3>
      <p>{showSaved ? t("savedEmpty") : t("searchEmpty")}</p>
      {showSaved && <button className="text-button" onClick={onBrowseAll}>{t("browseAll")}</button>}
    </div>}
  </section>;
}
