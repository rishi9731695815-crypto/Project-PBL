import { useState } from "react";
import { ArrowLeft, CheckCircle2, Send, Star } from "lucide-react";
import PeekRating from "../components/PeekRating.jsx";
import { submitFeedback } from "../services/api.js";
import "./FeedbackPage.css";

export const feedbackQuestions = [
  { id: "find", label: "How easy was it to find a scheme that fits your needs?" },
  { id: "clarity", label: "How clear were the scheme descriptions and benefits?" },
  { id: "recommendations", label: "How relevant were the recommendations?" },
  { id: "navigation", label: "How easy was it to move around the website?" },
  { id: "assistant", label: "How helpful was the Scheme Guide chatbot?" },
  { id: "trust", label: "How useful were the official source links?" },
];
const choices = ["Very poor", "Poor", "Okay", "Good", "Excellent"];

export default function FeedbackPage({ onBack, onAbout }) {
  const [overallRating, setOverallRating] = useState(0);
  const [answers, setAnswers] = useState({});
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await submitFeedback({ overallRating, answers: feedbackQuestions.map(({ id }) => ({ questionId: id, answer: answers[id] })), comment });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "We couldn't submit your feedback. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="feedback-page page-width">
    <button type="button" className="feedback-back" onClick={onBack}><ArrowLeft size={16}/> Back</button>
    <p className="eyebrow">JANSAHAY / YOUR FEEDBACK</p>
    <h1>Help us make JanSahay better</h1>
    <p className="feedback-intro">A quick rating helps us understand what works and what needs attention.</p>
    {submitted ? <section className="feedback-success" role="status"><CheckCircle2 size={36}/><h2>Thank you for your feedback.</h2><p>Your response has been shared with the JanSahay team.</p><button type="button" onClick={onAbout}>Meet the developers</button></section> : <form onSubmit={submit}>
      <section className="feedback-block feedback-overall"><div><span className="feedback-step">01</span><div><h2>Overall experience</h2><p>How would you rate JanSahay overall?</p></div></div><PeekRating value={overallRating} onChange={setOverallRating} count={5} shape="star" labels={["Poor", "Fair", "Good", "Great", "Excellent"]} activeColor="#ffc45c" idleColor="#7384a7" tipColor="#1d3358" tipTextColor="#eef5ff" size={34} lift={7} magnify={1.12} ariaLabel="Overall website rating"/><span className="feedback-required">Required</span></section>
      <section className="feedback-block"><div className="feedback-block-heading"><span className="feedback-step">02</span><div><h2>How was your experience?</h2><p>Select one answer for each question.</p></div></div><div className="feedback-questions">{feedbackQuestions.map((question, index) => <fieldset className="feedback-question" key={question.id}><legend><span>{String(index + 1).padStart(2, "0")}</span>{question.label}</legend><div className="feedback-choice-list">{choices.map((choice, choiceIndex) => <label className={answers[question.id] === choice ? "is-selected" : ""} key={choice}><input type="radio" name={question.id} value={choice} required checked={answers[question.id] === choice} onChange={() => setAnswers((current) => ({ ...current, [question.id]: choice }))}/><span className="feedback-choice-stars" aria-hidden="true">{"★".repeat(choiceIndex + 1)}</span><span>{choice}</span></label>)}</div></fieldset>)}</div></section>
      <section className="feedback-block feedback-comment"><label htmlFor="feedback-comment"><span className="feedback-step">03</span><span><strong>Anything else you’d like us to know?</strong><small>Tell us what worked well or what we could improve.</small></span></label><textarea id="feedback-comment" value={comment} onChange={(event) => setComment(event.target.value)} minLength={2} maxLength={1500} required rows={5} placeholder="Share your feedback…"/><div className="feedback-comment-meta"><span>Visible to JanSahay administrators.</span><span>{comment.length}/1,500</span></div></section>
      {error && <p className="feedback-error" role="alert">{error}</p>}
      <div className="feedback-actions"><button type="submit" disabled={busy || overallRating < 1 || feedbackQuestions.some(({ id }) => !answers[id]) || comment.trim().length < 2}>{busy ? <><span className="feedback-spinner"/> Sending…</> : <><Send size={16}/> Send feedback</>}</button><span><Star size={14} fill="currentColor"/> Six quick questions + one written comment</span></div>
    </form>}
  </section>;
}
