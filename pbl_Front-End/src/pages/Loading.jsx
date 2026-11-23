export default function Loading({ label = "Loading scheme details…" }) {
  return <section className="loading-page" role="status" aria-live="polite">
    <div className="loading-mark"><span /></div>
    <p>{label}</p>
  </section>;
}
