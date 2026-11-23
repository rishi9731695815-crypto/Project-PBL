import { useEffect, useMemo, useState } from "react";
import "./TextType.css";

/** Small, dependency-free TextType effect for short decorative headings. */
export default function TextType({
  text,
  as: Component = "span",
  typingSpeed = 58,
  pauseDuration = 1700,
  deletingSpeed = 28,
  className = "",
  cursorColor = "currentColor",
}) {
  const textKey = Array.isArray(text) ? text.join("\u0000") : String(text ?? "");
  const phrases = useMemo(() => textKey.split("\u0000"), [textKey]);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const activePhrase = phrases[phraseIndex % phrases.length] || "";
  const characters = useMemo(() => {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(activePhrase), (part) => part.segment);
    }
    return Array.from(activePhrase);
  }, [activePhrase]);

  useEffect(() => {
    const phraseLength = characters.length;
    let delay = deleting ? deletingSpeed : typingSpeed;
    if (!deleting && count === phraseLength) delay = pauseDuration;

    const timer = window.setTimeout(() => {
      if (!deleting && count < phraseLength) setCount((value) => value + 1);
      else if (!deleting) setDeleting(true);
      else if (count > 0) setCount((value) => value - 1);
      else {
        setDeleting(false);
        setPhraseIndex((value) => (value + 1) % phrases.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [characters, count, deleting, deletingSpeed, pauseDuration, phraseIndex, phrases.length, typingSpeed]);

  const visibleCharacters = characters.slice(0, count);
  const completedText = visibleCharacters.slice(0, -1).join("");
  const newestCharacter = visibleCharacters.at(-1);
  return (
    <Component className={`text-type ${className}`}>
      <span className="text-type__sr">{phrases.join(". ")}</span>
      <span aria-hidden="true">{completedText}{newestCharacter && <span key={`${phraseIndex}-${count}`} className={deleting ? undefined : "text-type__glyph"}>{newestCharacter}</span>}</span>
      <span className="text-type__cursor" style={{ color: cursorColor }} aria-hidden="true">|</span>
    </Component>
  );
}
