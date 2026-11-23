import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bookmark, BookmarkCheck } from "lucide-react";
import "./SchemeSaveToggle.css";

export default function SchemeSaveToggle({ saved, onToggle, saveLabel, savedLabel, removeLabel }) {
  const reduceMotion = useReducedMotion();
  const label = saved ? savedLabel : saveLabel;

  return <motion.button
    type="button"
    className={`scheme-save-toggle ${saved ? "is-saved" : ""}`}
    aria-label={saved ? removeLabel : saveLabel}
    aria-pressed={saved}
    title={saved ? removeLabel : saveLabel}
    onClick={onToggle}
    whileTap={reduceMotion ? undefined : { scale: 0.94 }}
    transition={{ duration: 0.18 }}
  >
    <span className="scheme-save-icon" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={saved ? "saved" : "unsaved"}
          className="scheme-save-icon-inner"
          initial={reduceMotion ? false : { rotate: saved ? -24 : 18, scale: 0.72, opacity: 0 }}
          animate={reduceMotion ? { rotate: 0, scale: 1, opacity: 1 } : saved ? { rotate: [0, -16, 12, -7, 0], scale: [0.85, 1.18, 1] , opacity: 1 } : { rotate: 0, scale: 1, opacity: 1 }}
          exit={reduceMotion ? undefined : { rotate: 18, scale: 0.72, opacity: 0 }}
          transition={{ duration: reduceMotion ? 0.12 : 0.62, ease: "easeOut" }}
        >
          {saved ? <BookmarkCheck size={17} strokeWidth={2.2} /> : <Bookmark size={17} strokeWidth={2} />}
        </motion.span>
      </AnimatePresence>
    </span>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={label}
        className="scheme-save-label"
        initial={reduceMotion ? false : { opacity: 0, y: 4, filter: "blur(2px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -3, filter: "blur(2px)" }}
        transition={{ duration: reduceMotion ? 0.1 : 0.2 }}
      >{label}</motion.span>
    </AnimatePresence>
    <span className="scheme-save-wave" aria-hidden="true" />
  </motion.button>;
}
