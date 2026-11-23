import { Link } from "react-router-dom";
export default function NotFound(){return <section className="not-found-page page-width"><p className="eyebrow">404</p><h1>We couldn't find that page.</h1><p>The address may have changed or the page may no longer exist.</p><Link className="button button-dark" to="/home">Go to home</Link></section>}
