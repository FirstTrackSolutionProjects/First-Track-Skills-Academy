import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaCamera, FaUserTie } from "react-icons/fa";
import { updateMyMentorProfile } from "../../service/mentorService";
import uploadProfileImage from "../../services/profileImageUpload";
import { storeActions } from "../../store/useStore";
import { InfoBox, Panel } from "./MentorUI";

const toMentorForm = (user) => {
  const profile = user?.mentor_profile || {};
  return {
    phone_number: profile.phone_number || user?.phone_number || "",
    designation: profile.designation || "",
    subjects: Array.isArray(profile.subjects) ? profile.subjects.join(", ") : profile.subjects || "",
    bio: profile.bio || "",
  };
};

const MentorProfilePanel = ({ auth, user, batches = [] }) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [form, setForm] = useState(() => toMentorForm(user));
  const profile = user?.mentor_profile || {};
  const profileImageUrl = profile.profile_image || "";
  const fullName = [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ") || user?.name || "Mentor";

  useEffect(() => {
    setForm(toMentorForm(user));
  }, [user]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(profileImageUrl);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile, profileImageUrl]);

  const cancelEdit = () => {
    setForm(toMentorForm(user));
    setPhotoFile(null);
    setPhotoError("");
    setEditing(false);
  };

  const choosePhoto = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    setPhotoError("");
    if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoFile(null);
      setPhotoError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setPhotoFile(null);
      setPhotoError("The image must be 5 MB or smaller.");
      return;
    }
    setPhotoFile(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (photoError) return;
    try {
      setSaving(true);
      const payload = {
        ...form,
        subjects: form.subjects.split(",").map((subject) => subject.trim()).filter(Boolean),
      };
      if (photoFile) payload.profile_image = await uploadProfileImage(photoFile);
      const updated = await updateMyMentorProfile(payload);
      storeActions.setAuth({
        ...auth,
        user: {
          ...user,
          ...updated,
          mentor_profile: { ...user.mentor_profile, ...updated.mentor_profile },
        },
      });
      setPhotoFile(null);
      setPhotoError("");
      setEditing(false);
      toast.success("Mentor profile saved");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel icon={<FaUserTie />} title="Personal Profile">
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50/90 to-amber-50/70 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {photoPreviewUrl ? <img src={photoPreviewUrl} alt={`${fullName} profile`} className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-md" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl font-bold text-white">{(user?.first_name?.[0] || "M").toUpperCase()}</div>}
          <div>
            <div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-bold text-slate-900">{fullName}</h3><span className="rounded-full border border-orange-200 bg-orange-100 px-3 py-0.5 text-xs font-bold text-orange-700">MENTOR</span></div>
            <p className="mt-0.5 text-sm text-slate-600">{user?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => editing ? cancelEdit() : setEditing(true)} className="rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-bold text-orange-700 hover:bg-orange-50">{editing ? "Cancel edit" : "Edit profile"}</button>
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">Active verified account</span>
        </div>
      </div>

      <h4 className="mb-4 text-base font-bold text-slate-800">Personal &amp; Contact Details</h4>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InfoBox label="Full Name" value={fullName} />
        <InfoBox label="Email Address" value={user?.email || "N/A"} />
        <InfoBox label="Phone Number" value={profile.phone_number || user?.phone_number || "Not provided"} />
        <InfoBox label="Role" value="MENTOR" />
        <InfoBox label="Account ID" value={`#MEN-${user?.id || "001"}`} />
        <InfoBox label="Account Status" value="Active" />
      </div>

      <h4 className="mb-4 text-base font-bold text-slate-800">Instructor &amp; Mentorship Overview</h4>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InfoBox label="Assigned Batches" value={`${batches.length} Active Batches`} />
        <InfoBox label="Specialization" value={Array.isArray(profile.subjects) ? profile.subjects.join(", ") : profile.subjects || "Not added"} />
        <InfoBox label="Instructor Status" value="Official Academy Mentor" />
        {profile.designation && <InfoBox label="Designation" value={profile.designation} />}
        {profile.bio && <div className="sm:col-span-2 lg:col-span-3"><InfoBox label="Bio / Experience" value={profile.bio} /></div>}
      </div>

      {editing && <form onSubmit={saveProfile} className="mt-6 grid gap-4 rounded-2xl border border-orange-100 bg-orange-50/50 p-5 sm:grid-cols-2">
        {[["phone_number", "Phone number"], ["designation", "Designation"], ["subjects", "Expertise (comma separated)"]].map(([name, label]) => <label key={name} className="text-sm font-bold text-slate-700">{label}<input value={form[name]} onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium" /></label>)}
        <div className="rounded-xl border border-orange-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-700">Profile photo</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {photoPreviewUrl ? <img src={photoPreviewUrl} alt="Selected mentor profile preview" className="h-20 w-20 rounded-2xl border border-slate-200 object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-100 text-2xl font-black text-orange-700">{(user?.first_name?.[0] || "M").toUpperCase()}</div>}
            <div className="min-w-0 flex-1">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"><FaCamera />{photoFile ? "Choose another photo" : "Change profile photo"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choosePhoto} /></label>
              <p className="mt-2 truncate text-xs text-slate-500">{photoFile ? photoFile.name : "Current photo stays until you choose a replacement."}</p>
              {photoError && <p role="alert" className="mt-1 text-sm font-semibold text-rose-600">{photoError}</p>}
              <p className="mt-1 text-xs text-slate-500">JPEG, PNG or WebP · up to 5 MB</p>
            </div>
          </div>
        </div>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Bio / Experience<textarea value={form.bio} onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))} maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium" /></label>
        <div className="flex items-center justify-between text-xs text-slate-500 sm:col-span-2"><span>Separate expertise areas with commas.</span><span>{form.bio.length}/1000</span></div>
        <button type="submit" disabled={saving || Boolean(photoError)} className="rounded-xl bg-orange-500 px-5 py-3 font-bold text-slate-950 disabled:opacity-50 sm:col-span-2">{saving ? "Saving..." : "Save profile"}</button>
      </form>}
    </Panel>
  );
};

export default MentorProfilePanel;
