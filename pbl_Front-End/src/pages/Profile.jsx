import { useState } from "react";
import { BookmarkCheck, ImagePlus, Languages, Mail, Phone, ShieldCheck, UserRound, Save } from "lucide-react";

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

export default function Profile({ user, categories = [], savedCount, language, onLanguageChange, onUpdateProfile, t }) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [preferredCategories, setPreferredCategories] = useState(user.preferredCategories || []);
  const initials = (user.name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  async function uploadPhoto(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const photo = await preparePhoto(file);
      await onUpdateProfile({ photo });
    } catch (error) {
      setPhotoError(error.message || t("profilePhotoError"));
    } finally {
      setPhotoBusy(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      await onUpdateProfile({ name: values.get("name"), phone: String(values.get("phone") || "").replace(/[\s()-]/g, ""), dob: values.get("dob"), preferredCategories });
      setSaveMessage("Your profile has been updated.");
    } catch (error) {
      setSaveError(error.message || "Could not update your profile.");
    } finally {
      setSaving(false);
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

    <form className="profile-sections profile-edit-form" onSubmit={saveProfile}>
      <section className="profile-info-card" aria-labelledby="profile-personal-heading">
        <div className="profile-info-card__heading"><UserRound size={18} aria-hidden="true" /><h2 id="profile-personal-heading">{t("profilePersonalDetails")}</h2></div>
        <label className="profile-edit-field">{t("fullName")}<input name="name" defaultValue={user.name || ""} maxLength={100} required /></label>
        <label className="profile-edit-field">{t("dateOfBirth")}<input name="dob" type="date" defaultValue={user.dob || ""} /></label>
      </section>
      <section className="profile-info-card" aria-labelledby="profile-contact-heading">
        <div className="profile-info-card__heading"><Phone size={18} aria-hidden="true" /><h2 id="profile-contact-heading">{t("profileContactDetails")}</h2></div>
        <label className="profile-edit-field profile-email-field"><span><Mail size={15} aria-hidden="true" />{t("email")}</span><input value={user.email || ""} readOnly aria-readonly="true" /><small>Email address is linked to your account and cannot be changed here.</small></label>
        <label className="profile-edit-field">{t("phoneNumber")}<input name="phone" type="tel" defaultValue={user.phone || ""} placeholder="+91 98765 43210" /></label>
      </section>
      <section className="profile-info-card profile-preferences" aria-labelledby="profile-preferences-heading">
        <div className="profile-info-card__heading"><Languages size={18} aria-hidden="true" /><h2 id="profile-preferences-heading">{t("profilePreferences")}</h2></div>
        <p className="profile-category-hint">Choose the people and support areas that fit you. We use them to personalize recommendations.</p>
        <div className="google-preferences-options profile-category-options">{categories.map((category) => <label key={category}><input type="checkbox" checked={preferredCategories.includes(category)} onChange={(event) => setPreferredCategories((items) => event.target.checked ? [...items, category] : items.filter((item) => item !== category))} />{category}</label>)}</div>
        <label className="profile-language">{t("profileLanguage")}<select value={language} onChange={(event) => onLanguageChange(event.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select></label>
      </section>
      <div className="profile-edit-actions"><div aria-live="polite">{saveError && <p className="profile-save-error" role="alert">{saveError}</p>}{saveMessage && <p className="profile-save-success">{saveMessage}</p>}</div><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : <><Save size={16} />Save changes</>}</button></div>
    </form>
    <p className="profile-private-note"><ShieldCheck size={16} aria-hidden="true" />{t("profilePasswordNote")}</p>
  </section>;
}
