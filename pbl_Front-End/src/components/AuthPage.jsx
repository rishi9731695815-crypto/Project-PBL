import { ArrowLeft, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import TextType from "./TextType.jsx";
import LightTunnel from "./LightTunnel.jsx";
import "./AuthPage.css";

const AuthBackdrop = memo(function AuthBackdrop({ fixed = false }) {
  return <div className={`auth-backdrop ${fixed ? "auth-backdrop-fixed" : "auth-backdrop-absolute"}`} aria-hidden="true">
    <LightTunnel className="auth-backdrop-tunnel" cableColor="#ffffff" pulseColor="#3b82f6" tunnelColor="#ffffff" cableCount={32} pulseDensity={0.55} dpr={0.75} flowDirection="inward" mouseInteraction={false} clickSurge={false} />
    <div className="auth-backdrop-glow" />
    <div className="auth-backdrop-grid" />
  </div>;
});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const initializedGoogleClients = new Set();
let activeGoogleSignInCallback = null;

export default function AuthPage({
  mode,
  t,
  error,
  challenge,
  required = false,
  language,
  onLanguageChange,
  onSubmit,
  onVerifyOTP,
  onOtpVerified,
  onClearError,
  onResendOTP,
  onCancelOTP,
  onNavigate,
  onHome,
  onGoogleSignIn,
  categories = [],
}) {
  const isSignup = mode === "signup";
  const pendingChallenge = challenge?.purpose === (isSignup ? "signup" : "login") ? challenge : null;
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [resending, setResending] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpPhase, setOtpPhase] = useState("idle");
  const [otpProgress, setOtpProgress] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const authCardRef = useRef(null);
  const otpRefs = useRef([]);
  const googleButtonRef = useRef(null);
  const sendLock = useRef(false);

  useEffect(() => {
    activeGoogleSignInCallback = onGoogleSignIn;
  }, [onGoogleSignIn]);

  useEffect(() => {
    authCardRef.current?.scrollTo({ top: 0 });
    authCardRef.current?.querySelector(".auth-form-panel")?.scrollTo({ top: 0 });
  }, [mode]);

  useEffect(() => {
    if (!googleClientId || pendingChallenge || !googleButtonRef.current) return undefined;
    let timer;
    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled) return;
      const googleIdentity = window.google?.accounts?.id;
      if (!googleIdentity) {
        timer = window.setTimeout(renderGoogleButton, 100);
        return;
      }
      if (!initializedGoogleClients.has(googleClientId)) {
        googleIdentity.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (!response?.credential) return;
            Promise.resolve(activeGoogleSignInCallback?.(response.credential)).catch(() => {});
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        initializedGoogleClients.add(googleClientId);
      }
      googleButtonRef.current.replaceChildren();
      const width = Math.max(220, Math.min(440, Math.floor(googleButtonRef.current.getBoundingClientRect().width)));
      googleIdentity.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: isSignup ? "signup_with" : "signin_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
      });
    };
    renderGoogleButton();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [isSignup, pendingChallenge]);

  useEffect(() => {
    if (!pendingChallenge?.resendAt) {
      setSecondsRemaining(0);
      return undefined;
    }
    const updateCountdown = () => setSecondsRemaining(Math.max(0, Math.ceil((Date.parse(pendingChallenge.resendAt) - Date.now()) / 1000)));
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [pendingChallenge?.challengeId, pendingChallenge?.resendAt]);

  useEffect(() => { setOtpCode(""); setOtpPhase("idle"); }, [pendingChallenge?.challengeId]);

  function updateOtp(value, index) {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setOtpPhase("idle");
    onClearError?.();
    if (digits.length > 1) {
      setOtpCode(digits);
      otpRefs.current[Math.min(digits.length, 5)]?.focus();
      if (digits.length === 6) void verifyOtp(digits);
      return;
    }
    const next = otpCode.split("");
    if (digits) next[index] = digits;
    else next[index] = "";
    const normalized = Array.from({ length: 6 }, (_, position) => next[position] || "").join("");
    setOtpCode(normalized);
    if (digits && index < 5) otpRefs.current[index + 1]?.focus();
    if (normalized.length === 6) void verifyOtp(normalized);
  }

  function handleOtpKeyDown(event, index) {
    if (event.key === "Backspace" && !otpCode[index] && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) otpRefs.current[index + 1]?.focus();
  }

  async function verifyOtp(code) {
    if (otpPhase === "orbit" || otpPhase === "loading" || otpPhase === "success") return;
    setOtpPhase("orbit");
    const verificationPromise = Promise.resolve().then(() => onVerifyOTP(code)).catch(() => false);
    await new Promise((resolve) => window.setTimeout(resolve, 1600 + (code.length - 1) * 60 + 180));
    setOtpPhase("loading");
    setOtpProgress(0);
    const startedAt = performance.now();
    const progressTimer = window.setInterval(() => {
      setOtpProgress(Math.min(99, Math.floor(((performance.now() - startedAt) / 2000) * 100)));
    }, 50);
    let verified = false;
    try {
      const [result] = await Promise.all([
        verificationPromise,
        new Promise((resolve) => window.setTimeout(resolve, 2000)),
      ]);
      verified = result;
    } catch {
      verified = false;
    } finally {
      window.clearInterval(progressTimer);
    }
    setOtpProgress(100);
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    if (!verified) {
      setOtpPhase("error");
      window.setTimeout(() => {
        setOtpPhase((current) => current === "error" ? "idle" : current);
        setOtpCode("");
        onClearError?.();
        otpRefs.current[0]?.focus();
      }, 1600);
      return;
    }
    setOtpPhase("success");
    window.setTimeout(() => onOtpVerified?.(), 1350);
  }

  async function submitOtp(event) {
    event.preventDefault();
    if (otpCode.length !== 6 || otpPhase === "loading") return;
    await verifyOtp(otpCode);
  }

  async function submitCredentials(event) {
    if (sendLock.current) { event.preventDefault(); return; }
    sendLock.current = true;
    setSendingCode(true);
    try { await onSubmit(event); }
    finally { sendLock.current = false; setSendingCode(false); }
  }

  const remainingLabel = `${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, "0")}`;
  const otpInputs = Array.from({ length: 6 }, (_, index) => <input
    key={index}
    ref={(element) => { otpRefs.current[index] = element; }}
    className="otp-digit"
    type="text"
    inputMode="numeric"
    autoComplete={index === 0 ? "one-time-code" : "off"}
    aria-label={`Verification digit ${index + 1}`}
    value={otpCode[index] || ""}
    onChange={(event) => updateOtp(event.target.value, index)}
    onKeyDown={(event) => handleOtpKeyDown(event, index)}
    onPaste={(event) => { event.preventDefault(); const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); if (pasted) { setOtpCode(pasted); setOtpPhase("idle"); onClearError?.(); otpRefs.current[Math.min(pasted.length, 5)]?.focus(); if (pasted.length === 6) void verifyOtp(pasted); } }}
    maxLength="6"
    disabled={otpPhase === "loading" || otpPhase === "success" || otpPhase === "error"}
    required={index === 0}
  />);

  if (pendingChallenge) return <main className="otp-standalone-page">
    <AuthBackdrop />
    <section className={`otp-standalone-card otp-phase-${otpPhase}`} aria-labelledby="otp-access-title">
      <h1 id="otp-access-title">{otpPhase === "orbit" || otpPhase === "loading" ? "Verifying…" : otpPhase === "success" ? "Access Granted" : otpPhase === "error" ? "Verification Failed" : "Enter Access Code"}</h1>
      <p className="otp-standalone-subtitle">{otpPhase === "orbit" ? "Securing your verification code." : otpPhase === "loading" ? "Securely checking your email code." : otpPhase === "success" ? "Your email has been verified." : otpPhase === "error" ? "The code could not be verified. Please try again." : <>A 6-digit code has been sent to <strong>{pendingChallenge.destination}</strong>.</>}</p>
      <div className={`otp-standalone-stage otp-stage-${otpPhase}`}>
        {otpPhase === "idle" || otpPhase === "error" ? <div className="otp-digit-group" role="group" aria-label="Six-digit email verification code">{otpInputs}</div> : otpPhase === "orbit" ? <div className="otp-orbit-layer" aria-hidden="true"><div className="otp-orbit-ring spin">{Array.from(otpCode).map((digit, index) => { const angle = index / otpCode.length * Math.PI * 2 - Math.PI / 2; return <span className="otp-orbit-node node-fly" key={index} style={{ "--dx": `${Math.cos(angle) * 70}px`, "--dy": `${Math.sin(angle) * 70}px`, animationDelay: `${index * 60}ms` }}>{digit}</span>; })}</div></div> : otpPhase === "loading" ? <div className="otp-loading-wrap" aria-label={`Checking code, ${otpProgress} percent`}><div className="otp-loading-core"><div className="otp-loading-ring" /><div className="otp-loading-pulse" /><div className="otp-loading-inner">{otpProgress}</div></div></div> : <div className="otp-success-wrap" aria-label="Verified">
          <div className="otp-success-flash" />
          {Array.from({ length: 18 }, (_, index) => { const angle = index / 18 * Math.PI * 2; const distance = 64 + (index % 3) * 17; const colors = ["#10b981", "#34d399", "#6ee7b7", "#3f82f7", "#8bb5ff", "#fbbf24", "#22d3ee"]; return <span className="otp-confetti" key={index} style={{ "--cx": `${Math.cos(angle) * distance}px`, "--cy": `${Math.sin(angle) * distance}px`, "--confetti-color": colors[index % colors.length], animationDelay: `${0.05 + (index % 4) * 0.06}s` }} />; })}
          <div className="otp-success-mark"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></div>
          <span className="otp-success-badge">Verified</span>
        </div>}
      </div>
      {error && otpPhase !== "loading" && otpPhase !== "success" && <p className="otp-standalone-error" role="alert">{error}</p>}
      {otpPhase !== "loading" && otpPhase !== "success" && <div className="otp-standalone-resend">
        <span>Didn't receive it?</span>
        <button type="button" disabled={secondsRemaining > 0 || resending || pendingChallenge.resendsRemaining === 0} onClick={async () => { setResending(true); await onResendOTP(); setResending(false); }}>
          {resending ? "Sending…" : pendingChallenge.resendsRemaining === 0 ? "Resend limit reached" : secondsRemaining > 0 ? `Resend in ${remainingLabel}` : "Resend"}
        </button>
      </div>}
    </section>
  </main>;

  return (
    <>
    <AuthBackdrop fixed />
    <section className="auth-page-wrap">
      <section ref={authCardRef} className={`auth-layout ${isSignup ? "auth-layout-signup" : "auth-layout-login"}`}>
        <aside className="auth-brand-panel">
          <button className="auth-back" type="button" onClick={onHome}>
            <ArrowLeft size={17} /> {t("home")}
          </button>
          <div className="auth-brand-content">
            <div className="auth-logo"><span><img src="/scheme-civic-logo.png" alt="" /></span> Jan<span className="auth-logo-accent">Sahay</span></div>
            <p className="auth-welcome">{isSignup ? t("signupWelcome") : t("loginTitle")}</p>
            <h1>{t("authHeadline")}</h1>
            <TextType
              as="p"
              className="auth-typed-line"
              text={[t("authEffectOne"), t("authEffectTwo"), t("authEffectThree")]}
              typingSpeed={76}
              pauseDuration={1850}
              deletingSpeed={28}
              cursorColor="#95bbff"
            />
          </div>
          <p className="auth-brand-footnote">{t("authBrandNote")}</p>
        </aside>

        <div className={`auth-form-panel ${pendingChallenge ? "auth-form-panel-otp" : ""}`}>
          <label className="auth-language-switch">
            <span>{t("language")}</span>
            <select value={language} onChange={(event) => onLanguageChange(event.target.value)} aria-label={t("language")}>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="kn">ಕನ್ನಡ</option>
            </select>
          </label>
          {!pendingChallenge && <div className="auth-mobile-logo"><span><img src="/scheme-civic-logo.png" alt="" /></span> Jan<span> Sahay</span></div>}
          {!pendingChallenge && <div className="auth-form-heading">
            <span className="auth-form-icon">{isSignup ? <UserRound size={19} /> : <LockKeyhole size={19} />}</span>
            <h2>{isSignup ? t("signup") : t("login")}</h2>
            <p>{isSignup ? t("signupText") : t("loginText")}</p>
          </div>}
          {required && <p className="auth-required-note">{t("authRequired")}</p>}

          {!pendingChallenge && <div className="auth-google-area">
            {googleClientId
              ? <div ref={googleButtonRef} className="auth-google-button" aria-label={isSignup ? "Sign up with Google" : "Sign in with Google"} />
              : <><button className="auth-google-button auth-google-unconfigured" type="button" onClick={() => onGoogleSignIn?.()}><span className="auth-google-mark" aria-hidden="true">G</span><span>Continue with Google</span></button><p className="auth-google-setup">Add a Google web client ID to enable this option.</p></>}
          </div>}
          {!pendingChallenge && <div className="auth-divider"><span>or continue with email</span></div>}

          {pendingChallenge ? <form className={`auth-form auth-otp-form otp-phase-${otpPhase}`} onSubmit={submitOtp}>
            <span className="otp-eyebrow">SECURE VERIFICATION</span>
            <h3 className="auth-otp-title">{otpPhase === "loading" ? "Verifying your code" : otpPhase === "success" ? "Email verified" : otpPhase === "error" ? "Verification failed" : "Verify your email"}</h3>
            <p className="auth-otp-note">{otpPhase === "loading" ? "Securely checking your code…" : otpPhase === "success" ? "Your account is verified." : otpPhase === "error" ? "That code could not be verified. Please try again." : <>Enter the six-digit code sent to <strong>{pendingChallenge.destination}</strong>.</>}</p>
            <div className="otp-stage" aria-live="polite">
              {otpPhase === "idle" || otpPhase === "error" ? <div className="otp-digit-group" role="group" aria-label="Six-digit email verification code">{otpInputs}</div> : otpPhase === "loading" ? <><div className="otp-orbit" aria-hidden="true">{Array.from(otpCode).map((digit, index) => <span className="otp-orbit-node" key={index} style={{ "--node-index": index }}>{digit}</span>)}</div><div className="otp-loader" aria-label="Checking code"><span /></div></> : <div className="otp-success-mark" aria-label="Verified"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></div>}
            </div>
            {error && otpPhase !== "loading" && otpPhase !== "success" && <p className="auth-error" role="alert">{error}</p>}
            {otpPhase !== "success" && <button className="auth-submit" type="submit" disabled={otpPhase === "loading" || otpCode.length !== 6}>{otpPhase === "loading" ? "Verifying…" : "Verify code"}</button>}
            {otpPhase !== "loading" && otpPhase !== "success" && <button className="auth-otp-resend" type="button" disabled={secondsRemaining > 0 || resending || pendingChallenge.resendsRemaining === 0} onClick={async () => { setResending(true); await onResendOTP(); setResending(false); }}>
              {resending ? "Sending…" : pendingChallenge.resendsRemaining === 0 ? "Resend limit reached" : secondsRemaining > 0 ? `Resend code in ${remainingLabel}` : "Resend code"}
            </button>}
            {otpPhase !== "loading" && otpPhase !== "success" && <button className="auth-otp-back" type="button" onClick={onCancelOTP}>Change details</button>}
          </form> : <form className="auth-form" onSubmit={submitCredentials}>
            {isSignup && <>
              <label>{t("fullName")}<input name="name" type="text" autoComplete="name" placeholder={t("namePlaceholder")} required /></label>
              <div className="auth-field-row">
                <label>{t("phoneNumber")}<input name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="[+]?[0-9\s\x2d\x28\x29]{7,20}" title={t("phoneHint")} placeholder={t("phonePlaceholder")} defaultValue="+91 " required /></label>
                <label>{t("dateOfBirth")}<input name="dob" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} required /></label>
              </div>
            </>}
            {isSignup && categories.length > 0 && <fieldset className="auth-category-picker">
              <legend>Who should we find schemes for? <span>Optional</span></legend>
              <div>{categories.map((category) => <label key={category}><input type="checkbox" name="preferredCategories" value={category} /><span>{category}</span></label>)}</div>
            </fieldset>}
            <label>{t("email")}<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label>{t("password")}
              <span className="auth-password-wrap">
                <input name="password" type={showPassword ? "text" : "password"} minLength="8" autoComplete={isSignup ? "new-password" : "current-password"} placeholder="••••••••" required />
                <button type="button" aria-label={showPassword ? t("hidePassword") : t("showPassword")} onClick={() => setShowPassword((show) => !show)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </span>
            </label>
            {isSignup && <label>{t("confirmPassword")}
              <span className="auth-password-wrap">
                <input name="confirm" type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="••••••••" required />
                <button type="button" aria-label={showConfirm ? t("hidePassword") : t("showPassword")} onClick={() => setShowConfirm((show) => !show)}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </span>
            </label>}
            {isSignup && <label className="auth-consent"><input type="checkbox" name="consent" required /> <span>{t("signupConsent")}</span></label>}
            <p className="auth-channel-note">A verification code will be sent to your email address.</p>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={sendingCode}>
              {sendingCode && <span className="auth-button-spinner" aria-hidden="true" />}
              {sendingCode ? "Sending verification code…" : "Send verification code"}
            </button>
          </form>}

          {!pendingChallenge && <p className="auth-switch">
            {isSignup ? t("alreadyAccount") : t("noAccount")}{" "}
            <button type="button" onClick={() => onNavigate(isSignup ? "login" : "register")}>
              {isSignup ? t("login") : t("signupLink")}
            </button>
          </p>}
          {!pendingChallenge && <p className="auth-privacy-note">{t("localDemo")}</p>}
        </div>
      </section>
    </section>
    </>
  );
}
