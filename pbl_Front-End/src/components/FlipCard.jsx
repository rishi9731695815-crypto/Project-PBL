import { motion, useReducedMotion } from "framer-motion";
import "./FlipCard.css";

export default function FlipCard({ className = "", flipped, onFlipChange, label, front, back }) {
  const reduceMotion = useReducedMotion();
  const flip = () => onFlipChange(!flipped);

  return <div
    className={`flip-card ${className}`}
    role="button"
    tabIndex={0}
    aria-label={`${label}. ${flipped ? "Back side" : "Front side"}. Activate to flip.`}
    aria-pressed={flipped}
    onClick={flip}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        flip();
      }
    }}
  >
    <motion.div
      className="flip-card-rotor"
      animate={{ rotateY: flipped ? 180 : 0 }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 180, damping: 22 }}
    >
      <div className="flip-card-face flip-card-front" aria-hidden={flipped}>{front}</div>
      <div className="flip-card-face flip-card-back" aria-hidden={!flipped}>{back}</div>
    </motion.div>
  </div>;
}
