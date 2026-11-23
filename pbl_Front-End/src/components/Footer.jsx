import { Link } from "react-router-dom";
export default function Footer(){return <footer className="footer"><Link className="brand footer-brand" to="/"><span>Jan<span className="brand-accent">Sahay</span></span></Link><p>Making government scheme information easier to understand.</p><span>© {new Date().getFullYear()} JanSahay · Educational project</span></footer>}
