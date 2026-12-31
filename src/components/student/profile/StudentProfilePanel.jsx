import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  FaUser, FaPhoneAlt, FaGraduationCap, FaFileAlt, FaCamera,
  FaCloudUploadAlt, FaCheckCircle, FaLock, FaTimes,
} from "react-icons/fa";
import { getMyStudentProfile, updateMyStudentProfile } from "../../../service/userService";
import uploadProfileImage from "../../../services/profileImageUpload";
import getEnrollUploadUrls from "../../../services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "../../../services/putObjectService";
import { storeActions } from "../../../store/useStore";

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const Field = ({ label, className = "", children }) => (
  <label className={`block text-sm font-semibold text-slate-600 ${className}`}>
    {label}
    {children}
  </label>
);

const tabs = [
  ["personal", "Personal", FaUser],
  ["contact", "Contact", FaPhoneAlt],
  ["education", "Education", FaGraduationCap],
  ["resume", "Resume", FaFileAlt],
];

const StudentProfilePanel = ({ auth }) => {
  const user = auth?.user || {};
  const profile = user.student_profile || {};
  const [form, setForm] = useState(() => ({
    first_name: user.first_name || "", middle_name: user.middle_name || "", last_name: user.last_name || "",
    phone_number: profile.phone_number || user.phone_number || "", gender: profile.gender || "",
    dob: profile.dob?.slice(0, 10) || "", district: profile.district || "", state: profile.state || "",
    pin: profile.pin || "", qualification: profile.qualification || "", college: profile.college || "",
  }));
  const [photoFile, setPhotoFile] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [openingResume, setOpeningResume] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [tab, setTab] = useState("personal");
  const [ownerDiscountPercentage, setOwnerDiscountPercentage] = useState(() => Number(profile.discount_percentage) || 0);

  useEffect(() => {
    let active = true;
    getMyStudentProfile()
      .then((refreshed) => {
        if (!active) return;
        setOwnerDiscountPercentage(Number(refreshed?.student_profile?.discount_percentage) || 0);
        const latestAuth = storeActions.getAuth() || auth;
        storeActions.setAuth({
          ...latestAuth,
          user: {
            ...latestAuth.user,
            ...refreshed,
            student_profile: {
              ...latestAuth.user?.student_profile,
              ...refreshed?.student_profile,
            },
          },
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user.id]);

  // Esc dabane par badi photo band ho jati hai
  useEffect(() => {
    if (!zoomed) return;
    const close = (e) => e.key === "Escape" && setZoomed(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [zoomed]);

  const completion = useMemo(() => {
    const fields = [form.first_name, form.last_name, user.email, form.phone_number, form.gender, form.dob,
      form.district, form.state, form.pin, form.qualification, form.college, profile.profile_image, profile.resume];
    return Math.round((fields.filter((value) => String(value || "").trim()).length / fields.length) * 100);
  }, [form, profile.profile_image, profile.resume, user.email]);

  const bind = (key) => ({
    className: fieldClass,
    value: form[key],
    onChange: (e) => setForm((current) => ({ ...current, [key]: e.target.value })),
  });

  const viewResume = async () => {
    if (openingResume) return;
    const resumeWindow = window.open("about:blank", "_blank");
    if (!resumeWindow) {
      toast.error("Resume kholne ke liye browser pop-ups allow karein");
      return;
    }
    setOpeningResume(true);
    try {
      const refreshed = await getMyStudentProfile();
      const resumeUrl = refreshed?.student_profile?.resume;
      if (!resumeUrl) throw new Error("Saved resume link nahi mila. Resume dobara upload karke save karein.");
      storeActions.setAuth({ ...auth, user: { ...user, ...refreshed, student_profile: { ...profile, ...refreshed.student_profile } } });
      resumeWindow.opener = null;
      resumeWindow.location.replace(resumeUrl);
    } catch (error) {
      resumeWindow.close();
      toast.error(error.response?.data?.message || error.message || "Resume open nahi ho paya");
    } finally {
      setOpeningResume(false);
    }
  };

  const uploadResume = async (file) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "doc", "docx"].includes(ext)) throw new Error("Resume file PDF, DOC ya DOCX hona chahiye");
    if (file.size > 10 * 1024 * 1024) throw new Error("Resume 10 MB se chhota hona chahiye");
    const inputName = "resume";
    const type = file.type || "application/octet-stream";
    const uploads = await getEnrollUploadUrls([{ inputName, filename: file.name, filetype: type }]);
    const upload = uploads[inputName];
    if (!upload?.uploadUrl || !upload.fileKey) throw new Error("Resume upload URL nahi mila");
    await putObjectService(upload.uploadUrl, file, type);
    return upload.fileKey;
  };

  const save = async (event) => {
    event.preventDefault();
    // Galat field kisi band tab mein ho to pehle wo tab kholo, phir browser ka message dikhao
    const invalid = [...event.currentTarget.elements].find((el) => el.willValidate && !el.validity.valid);
    if (invalid) {
      setTab(invalid.closest("[data-tab]").dataset.tab);
      setTimeout(() => invalid.reportValidity());
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        phone_number: form.phone_number.trim() || null,
        gender: form.gender || null,
        dob: form.dob || null,
        pin: form.pin.trim() || null,
      };
      if (photoFile) payload.profile_image = await uploadProfileImage(photoFile);
      if (resumeFile) payload.resume = await uploadResume(resumeFile);
      const updated = await updateMyStudentProfile(payload);
      storeActions.setAuth({
        ...auth,
        user: { ...user, ...updated, student_profile: { ...profile, ...updated.student_profile } },
      });
      setPhotoFile(null);
      setResumeFile(null);
      toast.success("Student profile save ho gaya");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Profile save nahi ho paya");
    } finally {
      setSaving(false);
    }
  };

  const shownImage = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : profile.profile_image),
    [photoFile, profile.profile_image]
  );
  const name = [form.first_name, form.middle_name, form.last_name].filter(Boolean).join(" ");

  return (
    <form noValidate onSubmit={save} className="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
      {/* Student ID card: photo ke chaaron taraf profile completion ring */}
      <header className="relative overflow-hidden bg-[#0d1428] p-6 text-white sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-80 w-[30rem] rounded-full border-2 border-orange-500/40 p-5">
          <div className="h-full w-full rounded-full border-2 border-orange-500/20" />
        </div>
        <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <div className="relative shrink-0 rounded-full p-1.5" style={{ background: `conic-gradient(#f97316 ${completion}%, rgba(255,255,255,0.15) 0)` }}>
            {shownImage ? (
              <button type="button" onClick={() => setZoomed(true)} aria-label="View profile photo" className="block cursor-zoom-in rounded-full">
                <img src={shownImage} alt="Student profile" className="h-28 w-28 rounded-full border-4 border-[#0d1428] object-cover" />
              </button>
            ) : (
              <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#0d1428] bg-orange-500 text-4xl font-black text-slate-900">
                {form.first_name?.[0]?.toUpperCase() || "S"}
              </span>
            )}
            <label title="Change photo" className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-slate-900 shadow-lg hover:bg-orange-100 focus-within:ring-4 focus-within:ring-orange-400">
              <FaCamera />
              <input type="file" aria-label="Change profile photo (JPEG, PNG or WebP, maximum 5 MB)" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <div className="min-w-0">
            <h2 className="break-words text-3xl font-black capitalize">{name || "Your profile"}</h2>
            <p className="break-all text-sm text-slate-400">{user.email || "Email unavailable"}</p>
            <p className="mt-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-orange-300">Profile {completion}% complete</p>
            {ownerDiscountPercentage > 0 && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1.5 text-sm font-bold text-emerald-300">{ownerDiscountPercentage}% owner discount available at enrollment checkout</p>}
            {photoFile && <p className="mt-2 text-sm font-bold text-emerald-400">New photo selected. Save to apply.</p>}
          </div>
        </div>
      </header>

      <nav aria-label="Profile sections" className="flex overflow-x-auto border-b border-slate-200 px-3">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-5 py-4 text-sm font-bold ${tab === key ? "border-orange-500 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900"}`}>
            <Icon className={tab === key ? "text-orange-500" : ""} /> {label}
          </button>
        ))}
      </nav>

      <div className="min-h-[17rem] p-5 sm:p-8">
        <div data-tab="personal" hidden={tab !== "personal"}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="First name"><input required minLength={2} maxLength={50} autoComplete="given-name" {...bind("first_name")} /></Field>
            <Field label="Middle name"><input maxLength={50} autoComplete="additional-name" {...bind("middle_name")} /></Field>
            <Field label="Last name"><input maxLength={50} autoComplete="family-name" {...bind("last_name")} /></Field>
            <Field label="Date of birth"><input type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} {...bind("dob")} /></Field>
            <Field label="Gender">
              <select {...bind("gender")}>
                <option value="">Select</option>
                {["Male", "Female", "Other", "Prefer not to say"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <div data-tab="contact" hidden={tab !== "contact"}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Email address" className="lg:col-span-2">
              <input readOnly disabled className={fieldClass} value={user.email || ""} />
              <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500"><FaLock /> Managed by account security</span>
            </Field>
            <Field label="Phone number"><input required type="tel" autoComplete="tel" pattern="[0-9+() -]{10,20}" placeholder="+91 98765 43210" {...bind("phone_number")} /></Field>
            <Field label="City / District"><input maxLength={100} autoComplete="address-level2" {...bind("district")} /></Field>
            <Field label="State"><input maxLength={100} autoComplete="address-level1" {...bind("state")} /></Field>
            <Field label="PIN code"><input inputMode="numeric" pattern="[0-9]{4,10}" maxLength={10} autoComplete="postal-code" {...bind("pin")} /></Field>
          </div>
        </div>
        <div data-tab="education" hidden={tab !== "education"}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Highest qualification"><input maxLength={150} placeholder="e.g. B.Tech, pursuing" {...bind("qualification")} /></Field>
            <Field label="College / University"><input maxLength={180} placeholder="College or university name" {...bind("college")} /></Field>
          </div>
        </div>
        <div data-tab="resume" hidden={tab !== "resume"}>
          <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 hover:border-orange-500 hover:bg-orange-50 focus-within:ring-4 focus-within:ring-orange-200">
            <FaCloudUploadAlt className="shrink-0 text-3xl text-orange-500" />
            <span className="min-w-0 break-all text-sm font-bold text-slate-900">
              {resumeFile ? resumeFile.name : profile.resume ? "Upload a new resume" : "Upload your resume"}
            </span>
            <input type="file" className="sr-only" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />
          </label>
          {profile.resume && (
            <button type="button" disabled={openingResume} onClick={viewResume} className="mt-4 cursor-pointer rounded-full bg-[#0d1428] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-60">
              {openingResume ? "Opening resume…" : "View current resume"}
            </button>
          )}
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-8">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <FaCheckCircle className="text-emerald-500" /> Visible only to authorized academy staff
        </p>
        <button type="submit" disabled={saving} className="cursor-pointer rounded-full bg-orange-500 px-8 py-3 text-sm font-black text-slate-950 hover:bg-orange-400 disabled:cursor-wait disabled:opacity-60">
          {saving ? "Saving profile…" : "Save profile"}
        </button>
      </footer>

      {zoomed && shownImage && (
        <div role="dialog" aria-modal="true" aria-label="Profile photo" onClick={() => setZoomed(false)} className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-6">
          <button type="button" autoFocus aria-label="Close photo" onClick={() => setZoomed(false)} className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-900 hover:bg-orange-500">
            <FaTimes />
          </button>
          <img src={shownImage} alt={name || "Student profile"} onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-[min(90vw,36rem)] rounded-3xl object-contain shadow-2xl" />
        </div>
      )}
    </form>
  );
};

export default StudentProfilePanel;
