import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCheckCircle, FaCloudUploadAlt, FaUserGraduate } from "react-icons/fa";
import { getMyStudentProfile, updateMyStudentProfile } from "../../service/userService";
import uploadProfileImage from "../../services/profileImageUpload";
import getEnrollUploadUrls from "../../services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "../../services/putObjectService";
import { storeActions } from "../../store/useStore";

const emptyForm = {
  first_name: "", middle_name: "", last_name: "", phone_number: "", gender: "",
  dob: "", district: "", state: "", pin: "", qualification: "", college: "",
};

const fieldClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100";
const labelClass = "block text-sm font-semibold text-slate-700";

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

  const completion = useMemo(() => {
    const fields = [form.first_name, form.last_name, user.email, form.phone_number, form.gender, form.dob,
      form.district, form.state, form.pin, form.qualification, form.college, profile.profile_image, profile.resume];
    return Math.round((fields.filter((value) => String(value || "").trim()).length / fields.length) * 100);
  }, [form, profile.profile_image, profile.resume, user.email]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const viewResume = async (event) => {
    event.preventDefault();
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
    const folderId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const inputName = "resume";
    const uploads = await getEnrollUploadUrls([{ inputName, filename: file.name, filetype: file.type || "application/octet-stream" }]);
    const upload = uploads[inputName];
    if (!upload?.uploadUrl || !upload.fileKey) throw new Error("Resume upload URL nahi mila");
    await putObjectService(upload.uploadUrl, file, file.type || "application/octet-stream");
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
      const mergedUser = {
        ...user,
        ...updated,
        student_profile: { ...profile, ...updated.student_profile },
      };
      storeActions.setAuth({ ...auth, user: mergedUser });
      setPhotoFile(null);
      setResumeFile(null);
      toast.success("Student profile save ho gaya");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Profile save nahi ho paya");
    } finally { setSaving(false); }
  };

  const shownImage = photoFile ? URL.createObjectURL(photoFile) : profile.profile_image;
  const name = [form.first_name, form.middle_name, form.last_name].filter(Boolean).join(" ");

  return <div className="space-y-6">
    <section className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-orange-900 px-6 py-7 text-white sm:px-8">
        <div className="flex flex-wrap items-center gap-4">
          {shownImage ? <img src={shownImage} alt="Student profile" className="h-20 w-20 rounded-2xl border-2 border-white/70 object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-500 text-3xl font-black">{form.first_name?.[0]?.toUpperCase() || "S"}</div>}
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><FaUserGraduate className="text-orange-300"/><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">STUDENT PROFILE</span></div><h2 className="mt-2 text-2xl font-black">{name || "Your profile"}</h2><p className="mt-1 break-all text-sm text-slate-300">{user.email || "Email unavailable"}</p></div>
          <div className="min-w-40 rounded-2xl bg-white/10 p-4"><div className="flex justify-between text-xs font-bold"><span>PROFILE COMPLETE</span><span>{completion}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-orange-400 transition-all" style={{ width: `${completion}%` }} /></div></div>
        </div>
      </div>
      <form onSubmit={save} className="space-y-7 p-5 sm:p-8">
        <section><h3 className="text-lg font-extrabold text-slate-900">Personal details</h3><p className="mt-1 text-sm text-slate-500">Keep your contact details current so the academy can reach you.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className={labelClass}>First name<input required minLength={2} maxLength={50} autoComplete="given-name" className={fieldClass} value={form.first_name} onChange={(e) => update("first_name", e.target.value)} /></label>
            <label className={labelClass}>Middle name<input maxLength={50} autoComplete="additional-name" className={fieldClass} value={form.middle_name} onChange={(e) => update("middle_name", e.target.value)} /></label>
            <label className={labelClass}>Last name<input maxLength={50} autoComplete="family-name" className={fieldClass} value={form.last_name} onChange={(e) => update("last_name", e.target.value)} /></label>
            <label className={labelClass}>Email address<input readOnly disabled className={`${fieldClass} cursor-not-allowed bg-slate-50 text-slate-500`} value={user.email || ""} /><span className="mt-1 block text-xs font-normal text-slate-500">Login email is managed by account security.</span></label>
            <label className={labelClass}>Phone number<input required type="tel" autoComplete="tel" pattern="[0-9+() -]{10,20}" className={fieldClass} value={form.phone_number} onChange={(e) => update("phone_number", e.target.value)} placeholder="+91 98765 43210" /></label>
            <label className={labelClass}>Date of birth<input type="date" autoComplete="bday" className={fieldClass} value={form.dob} onChange={(e) => update("dob", e.target.value)} /></label>
            <label className={labelClass}>Gender<select className={fieldClass} value={form.gender} onChange={(e) => update("gender", e.target.value)}><option value="">Select</option>{["Male", "Female", "Other", "Prefer not to say"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className={labelClass}>City / District<input maxLength={100} autoComplete="address-level2" className={fieldClass} value={form.district} onChange={(e) => update("district", e.target.value)} /></label>
            <label className={labelClass}>State<input maxLength={100} autoComplete="address-level1" className={fieldClass} value={form.state} onChange={(e) => update("state", e.target.value)} /></label>
            <label className={labelClass}>PIN code<input inputMode="numeric" pattern="[0-9]{4,10}" maxLength={10} autoComplete="postal-code" className={fieldClass} value={form.pin} onChange={(e) => update("pin", e.target.value)} /></label>
          </div>
        </section>
        <section className="border-t border-slate-100 pt-6"><h3 className="text-lg font-extrabold text-slate-900">Education</h3><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Highest qualification<input maxLength={150} className={fieldClass} value={form.qualification} onChange={(e) => update("qualification", e.target.value)} placeholder="e.g. B.Tech, pursuing" /></label><label className={labelClass}>College / University<input maxLength={180} className={fieldClass} value={form.college} onChange={(e) => update("college", e.target.value)} placeholder="College or university name" /></label></div></section>
        <section className="border-t border-slate-100 pt-6"><h3 className="text-lg font-extrabold text-slate-900">Profile photo & resume</h3><div className="mt-4 grid gap-4 md:grid-cols-2"><label className="cursor-pointer rounded-2xl border border-dashed border-orange-300 bg-orange-50/50 p-5"><span className="flex items-center gap-2 font-bold text-slate-800"><FaCloudUploadAlt className="text-orange-600"/>Profile photo</span><span className="mt-1 block text-xs text-slate-500">JPEG, PNG or WebP; maximum 5 MB.</span><input className="mt-3 block w-full text-sm" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />{photoFile && <span className="mt-2 block text-xs font-semibold text-emerald-700">Selected: {photoFile.name}</span>}</label><label className="cursor-pointer rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 p-5"><span className="flex items-center gap-2 font-bold text-slate-800"><FaCloudUploadAlt className="text-blue-600"/>Resume / CV</span><span className="mt-1 block text-xs text-slate-500">PDF, DOC or DOCX; maximum 10 MB.</span><input className="mt-3 block w-full text-sm" type="file" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />{resumeFile ? <span className="mt-2 block text-xs font-semibold text-emerald-700">Selected: {resumeFile.name}</span> : profile.resume && <button type="button" disabled={openingResume} className="mt-2 inline-block text-xs font-bold text-blue-700 underline disabled:opacity-60" onClick={viewResume}>{openingResume ? "Opening resume…" : "View current resume"}</button>}</label></div></section>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5"><p className="flex items-center gap-2 text-xs text-slate-500"><FaCheckCircle className="text-emerald-600"/>Your profile details are visible only to authorized academy staff.</p><button type="submit" disabled={saving} className="rounded-xl bg-orange-500 px-6 py-3 font-extrabold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60">{saving ? "Saving profile…" : "Save profile"}</button></div>
      </form>
    </section>
  </div>;
};

export default StudentProfilePanel;
