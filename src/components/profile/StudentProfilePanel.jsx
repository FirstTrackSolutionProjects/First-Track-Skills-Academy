import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  FaUser, FaPhoneAlt, FaGraduationCap, FaFileAlt, FaCamera,
  FaCloudUploadAlt, FaCheckCircle, FaLock, FaTimes,
} from "react-icons/fa";
import { getMyStudentProfile, updateMyStudentProfile } from "../../service/userService";
import uploadProfileImage from "../../services/profileImageUpload";
import getEnrollUploadUrls from "../../services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "../../services/putObjectService";
import { storeActions } from "../../store/useStore";

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const Field = ({ label, className = "", children }) => (
  <label className={`block text-sm font-semibold text-slate-600 ${className}`}>
    {label}
    {children}
  </label>
);

const Card = ({ icon: Icon, title, hint, children }) => (
  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
        <Icon />
      </span>
      <div>
        <h3 className="font-black text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{hint}</p>
      </div>
    </div>
    {children}
  </section>
);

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
    <form onSubmit={save} className="mx-auto grid max-w-6xl items-start gap-5 xl:grid-cols-[18rem_1fr]">
      {/* Profile card, badi screen par left side mein tika rehta hai */}
      <aside className="overflow-hidden rounded-3xl border border-slate-200 bg-white text-center shadow-sm xl:sticky xl:top-24">
        <div className="relative h-24 overflow-hidden bg-[#0d1428]">
          <div aria-hidden="true" className="absolute -right-10 -top-16 h-40 w-40 rounded-full border-2 border-orange-500/50 p-3">
            <div className="h-full w-full rounded-full border-2 border-orange-500/25" />
          </div>
        </div>
        <div className="px-5 pb-5">
          <div className="relative mx-auto -mt-14 h-28 w-28">
            {shownImage ? (
              <button type="button" onClick={() => setZoomed(true)} aria-label="View profile photo" className="block cursor-zoom-in rounded-full focus-visible:ring-4 focus-visible:ring-orange-300">
                <img src={shownImage} alt="Student profile" className="h-28 w-28 rounded-full border-4 border-white object-cover ring-2 ring-orange-500" />
              </button>
            ) : (
              <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-orange-500 text-4xl font-black text-slate-900">
                {form.first_name?.[0]?.toUpperCase() || "S"}
              </span>
            )}
            <label title="Change photo" className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#0d1428] text-white shadow-lg hover:bg-orange-500 focus-within:ring-4 focus-within:ring-orange-300">
              <FaCamera />
              <input type="file" aria-label="Change profile photo (JPEG, PNG or WebP, maximum 5 MB)" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <h2 className="mt-3 break-words text-xl font-black capitalize text-slate-900">{name || "Your profile"}</h2>
          <p className="break-all text-sm text-slate-500">{user.email || "Email unavailable"}</p>
          <div className="mt-5 text-left">
            <div className="flex justify-between text-sm font-semibold text-slate-600">
              <span>Profile completed</span>
              <span className="font-black text-slate-900">{completion}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full transition-all ${completion === 100 ? "bg-emerald-500" : "bg-orange-500"}`} style={{ width: `${completion}%` }} />
            </div>
          </div>
          {photoFile && <p className="mt-3 text-sm font-bold text-emerald-600">New photo selected. Save to apply.</p>}
          <button type="submit" disabled={saving} className="mt-5 hidden w-full cursor-pointer rounded-full bg-orange-500 py-3 text-sm font-black text-slate-950 hover:bg-orange-400 disabled:cursor-wait disabled:opacity-60 xl:block">
            {saving ? "Saving profile…" : "Save profile"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
        <Card icon={FaUser} title="Personal details" hint="Your name and basic information">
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
        </Card>

        <Card icon={FaPhoneAlt} title="Contact and address" hint="So the academy can reach you">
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
        </Card>

        <Card icon={FaGraduationCap} title="Education" hint="Your highest qualification">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Highest qualification"><input maxLength={150} placeholder="e.g. B.Tech, pursuing" {...bind("qualification")} /></Field>
            <Field label="College / University"><input maxLength={180} placeholder="College or university name" {...bind("college")} /></Field>
          </div>
        </Card>

        <Card icon={FaFileAlt} title="Resume / CV" hint="PDF, DOC or DOCX, maximum 10 MB">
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
        </Card>

        <p className="flex items-center gap-2 text-sm text-slate-500">
          <FaCheckCircle className="text-emerald-500" /> Visible only to authorized academy staff
        </p>

        {/* Chhoti screen par save button neeche chipka rehta hai */}
        <button type="submit" disabled={saving} className="sticky bottom-4 z-10 w-full rounded-full bg-orange-500 py-3 text-sm font-black text-slate-950 shadow-xl disabled:opacity-60 xl:hidden">
          {saving ? "Saving profile…" : "Save profile"}
        </button>
      </div>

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