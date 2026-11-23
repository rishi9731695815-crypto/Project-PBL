import { useMemo, useState } from "react";
import { BookmarkCheck, CalendarDays, ImagePlus, Languages, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";

function formatDate(value, language) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const locale = language === "hi" ? "hi-IN" : language === "kn" ? "kn-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(date);
}

async function preparePhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 10 * 1024 * 1024) throw new Error("The image must be smaller than 10 MB.");
  const bitmap = await createImageBitmap(file);
  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This image could not be processed.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function Profile({ user, savedCount, language, onLanguageChange, onUpdateProfile, t }) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const details = useMemo(() => [
    { label: t("fullName"), value: user.name || "—", Icon: UserRound },
    { label: t("dateOfBirth"), value: formatDate(user.dob, language), Icon: CalendarDays },
    { label: t("email"), value: user.email || "—", Icon: Mail },
    { label: t("phoneNumber"), value: user.phone || "—", Icon: Phone },
  ], [user, language, t]);
  const initials = (user.name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  async function uploadPhoto(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const photo = await preparePhoto(file);
      onUpdateProfile({ photo });
    } catch (error) {
      setPhotoError(error.message || t("profilePhotoError"));
    } finally {
      setPhotoBusy(false);
    }
  }

  return <section className="account-page profile-page page-width">
    <p className="eyebrow">{t("profile")}</p>
    <h1>{t("profileTitle")}</h1>
    <p className="profile-intro">{t("profileIntro")}</p>

    <div className="profile-overview">
      <div className="profile-overview__identity">
        <div className="profile-avatar" aria-hidden="true">{user.photo ? <img src={user.photo} alt="" /> : initials}</div>
        <div className="profile-overview__user">
          <p className="profile-overview__label">{t("profileAccount")}</p>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <label className={`profile-photo-upload${photoBusy ? " is-busy" : ""}`}>
            <ImagePlus size={15} aria-hidden="true" />
            <span>{photoBusy ? t("profilePhotoSaving") : user.photo ? t("profilePhotoChange") : t("profilePhotoUpload")}</span>
            <input type="file" accept="image/*" onChange={uploadPhoto} disabled={photoBusy} aria-label={t("profilePhotoUpload")} />
          </label>
          {photoError && <p className="profile-photo-error" role="alert">{photoError}</p>}
        </div>
      </div>
      <div className="profile-saved-count"><BookmarkCheck size={19} aria-hidden="true" /><strong>{savedCount}</strong><span>{t("savedCount")}</span></div>
    </div>

    <div className="profile-sections">
      <section className="profile-info-card" aria-labelledby="profile-personal-heading">
        <div className="profile-info-card__heading"><UserRound size={18} aria-hidden="true" /><h2 id="profile-personal-heading">{t("profilePersonalDetails")}</h2></div>
        <dl className="profile-detail-list">
          {details.slice(0, 2).map(({ label, value, Icon }) => <div className="profile-detail" key={label}><dt><Icon size={16} aria-hidden="true" />{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
      <section className="profile-info-card" aria-labelledby="profile-contact-heading">
        <div className="profile-info-card__heading"><Phone size={18} aria-hidden="true" /><h2 id="profile-contact-heading">{t("profileContactDetails")}</h2></div>
        <dl className="profile-detail-list">
          {details.slice(2).map(({ label, value, Icon }) => <div className="profile-detail" key={label}><dt><Icon size={16} aria-hidden="true" />{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
      <section className="profile-info-card profile-preferences" aria-labelledby="profile-preferences-heading">
        <div className="profile-info-card__heading"><Languages size={18} aria-hidden="true" /><h2 id="profile-preferences-heading">{t("profilePreferences")}</h2></div>
        <label className="profile-language">{t("profileLanguage")}<select value={language} onChange={(event) => onLanguageChange(event.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select></label>
      </section>
    </div>
    <p className="profile-private-note"><ShieldCheck size={16} aria-hidden="true" />{t("profilePasswordNote")}</p>
  </section>;
}
