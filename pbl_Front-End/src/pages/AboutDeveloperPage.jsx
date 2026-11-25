import { useEffect, useRef, useState } from "react";
import { ArrowRight, MessageSquareText } from "lucide-react";
import ReflectiveCard from "../components/ReflectiveCard.jsx";
import SlideCommit from "../components/SlideCommit.jsx";
import rishiPortrait from "../assets/rishi-profile-etch.jpg";
import surajPortrait from "../assets/suraj-profile-etch.jpg";
import sujithPortrait from "../assets/sujith-profile-etch.png";
import laxmithPortrait from "../assets/laxmith-profile-etch.jpg";
import lampMarkup from "../assets/developer-lamp.svg?raw";
import "./AboutDeveloperPage.css";

const team = [
  { name: "Rishi Bhargav NA", id: "JS-01", portrait: rishiPortrait },
  { name: "Surappa", id: "JS-02", portrait: surajPortrait },
  { name: "Sujith kumar shetty", id: "JS-03", portrait: sujithPortrait },
  { name: "Laxmith", id: "JS-04", portrait: laxmithPortrait },
];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function AboutDeveloperPage({ onBack, onFeedback }) {
  const [isLit, setIsLit] = useState(false);
  const [pull, setPull] = useState(0);
  const drag = useRef(null);
  const frame = useRef(0);
  const dustFrame = useRef(0);
  const lampRef = useRef(null);
  const dustCanvasRef = useRef(null);
  const isLitRef = useRef(isLit);
  const audioContextRef = useRef(null);

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
  }, []);
  useEffect(() => { isLitRef.current = isLit; }, [isLit]);
  useEffect(() => {
    const canvas = dustCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };
    const particles = Array.from({ length: 960 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      radius: Math.random() * 1.4 + 0.6,
      vx: (Math.random() - 0.4) * 0.35,
      vy: -Math.random() * 0.4 - 0.15,
      alpha: Math.random() * 0.6 + 0.2,
      pulse: Math.random() * Math.PI,
      pulseSpeed: Math.random() * 0.03 + 0.01,
    }));
    resize();
    window.addEventListener("resize", resize);
    const render = () => {
      context.clearRect(0, 0, width, height);
      particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.pulse += particle.pulseSpeed;
        if (particle.y < 0) particle.y = height;
        if (particle.x < 0) particle.x = width;
        if (particle.x > width) particle.x = 0;
        const pulseAlpha = (Math.sin(particle.pulse) * 0.3 + 0.7) * particle.alpha;
        const brightness = isLitRef.current ? 1 : 0.18;
        context.save();
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(160, 200, 255, ${pulseAlpha * brightness})`;
        if (isLitRef.current) {
          context.shadowBlur = 9;
          context.shadowColor = "rgba(59, 130, 246, 0.8)";
        }
        context.fill();
        context.restore();
      });
      dustFrame.current = requestAnimationFrame(render);
    };
    dustFrame.current = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(dustFrame.current);
      window.removeEventListener("resize", resize);
    };
  }, []);
  useEffect(() => {
    const svg = lampRef.current?.querySelector("svg");
    if (!svg) return;
    const cord = svg.querySelector(".elastic-cord-path");
    const bead = svg.querySelector(".cord-bead-group");
    if (cord) cord.setAttribute("d", `M 245 212 Q ${245 + pull * 0.035} ${256 + pull * 0.48} ${245 + pull * 0.06} ${300 + pull}`);
    if (bead) bead.setAttribute("transform", `translate(${245 + pull * 0.06} ${300 + pull})`);
  }, [pull]);

  function beginPull(event) {
    if (!event.target.closest?.("[data-lamp-cord]") || event.button !== 0) return;
    event.preventDefault();
    getAudioContext();
    cancelAnimationFrame(frame.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, startY: event.clientY, moved: false };
  }
  function movePull(event) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const dy = Math.max(0, event.clientY - drag.current.startY);
    drag.current.moved ||= dy > 5;
    setPull(clamp(dy * 500 / (lampRef.current?.clientHeight || 500), 0, 108));
  }
  function endPull(event) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const shouldToggle = pull > 20 || !drag.current.moved;
    drag.current = null;
    const turningOn = shouldToggle ? !isLit : isLit;
    playPullSound(pull, turningOn);
    if (shouldToggle) setIsLit(turningOn);
    const start = performance.now();
    const initial = pull;
    const rebound = (now) => {
      const progress = clamp((now - start) / 620, 0, 1);
      setPull(initial * Math.exp(-5.4 * progress) * Math.cos(progress * Math.PI * 2.2));
      if (progress < 1) frame.current = requestAnimationFrame(rebound);
      else setPull(0);
    };
    frame.current = requestAnimationFrame(rebound);
  }
  function getAudioContext() {
    if (audioContextRef.current) {
      if (audioContextRef.current.state === "suspended") audioContextRef.current.resume();
      return audioContextRef.current;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContextRef.current = new AudioContextClass();
    return audioContextRef.current;
  }
  function playPullSound(pullDistance, turningOn) {
    try {
      const audio = getAudioContext();
      if (!audio) return;
      const now = audio.currentTime;
      const pluck = audio.createOscillator();
      const pluckGain = audio.createGain();
      pluck.type = "triangle";
      pluck.frequency.setValueAtTime(480 + Math.min(260, pullDistance * 3), now);
      pluck.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      pluckGain.gain.setValueAtTime(0.18, now);
      pluckGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      pluck.connect(pluckGain);
      pluckGain.connect(audio.destination);
      pluck.start(now);
      pluck.stop(now + 0.15);
      if (pullDistance < 20) return;
      const snap = audio.createOscillator();
      const snapGain = audio.createGain();
      snap.type = "sine";
      snap.frequency.setValueAtTime(turningOn ? 1800 : 1500, now + 0.02);
      snap.frequency.exponentialRampToValueAtTime(320, now + 0.08);
      snapGain.gain.setValueAtTime(0.16, now + 0.02);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      snap.connect(snapGain);
      snapGain.connect(audio.destination);
      snap.start(now + 0.02);
      snap.stop(now + 0.1);
    } catch { /* Audio is an optional enhancement; the pull interaction still works. */ }
  }
  function onLampKeyDown(event) {
    if ((event.key === "Enter" || event.key === " ") && event.target.closest?.("[data-lamp-cord]")) {
      event.preventDefault();
      setIsLit((lit) => !lit);
    }
  }

  return <section className="developer-about" data-lit={isLit} aria-label="About the JanSahay developers">
    <button className="developer-about__feedback" type="button" onClick={onFeedback}><MessageSquareText size={16}/> Share feedback</button>
    <div className="developer-about__ambient" aria-hidden="true" />
    <canvas className="developer-about__dust" ref={dustCanvasRef} aria-hidden="true" />
    <div className="developer-about__lamp-stage">
      <div className="developer-about__lamp-halo" aria-hidden="true" />
      <div className="developer-about__lamp" ref={lampRef} role="button" tabIndex={0} aria-label="Pull the lamp cord to reveal the developer cards" aria-pressed={isLit} onPointerDown={beginPull} onPointerMove={movePull} onPointerUp={endPull} onPointerCancel={endPull} onKeyDown={onLampKeyDown} dangerouslySetInnerHTML={{ __html: lampMarkup }} />
      {!isLit && <p className="developer-about__hint"><span aria-hidden="true">↕</span> Pull the lamp cord to meet the team</p>}
    </div>
    <div className={`developer-about__team${isLit ? " is-visible" : ""}`} aria-hidden={!isLit}>
      <div className="developer-about__team-heading"><p>THE BUILDERS</p><h2>Built with care, by our team.</h2></div>
      <div className="developer-about__cards">
        {team.map((member, index) => <div className="developer-about__card-slot" key={member.id} style={{ "--card-index": index }}>
          <ReflectiveCard name={member.name} role="Software Developer" badge="JanSahay Builder" status="Team" statusColor="#e7bd62" idLabel="Education" idValue="BE in CSE" portrait={member.portrait} portraitAlt={member.portrait ? `${member.name} portrait` : undefined} theme="dark" tint="#f1b9a4" metalness={0.92} roughness={0.24} blurStrength={4} grayscale={0.22} shine={1.35} glare={0.62} webcam={false} width={300} height={390} radius={22} />
        </div>)}
      </div>
    </div>
    {isLit && <SlideCommit className="developer-about__slide-back" label="Slide to go back" doneLabel="Going back" onConfirm={() => playPullSound(40, false)} onDone={() => window.setTimeout(() => onBack?.(), 520)} trackColor="#0b1c37" handleColor="#3b82f6" successColor="#2563eb" dangerColor="#ef4444" width={280} height={56} radius={28} speed={56} returnBounce={0.38} landingDip={0.026} holdMs={0} icon={<ArrowRight size={19} strokeWidth={2.2} aria-hidden="true" />} />}
  </section>;
}
