import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaCamera, FaEnvelope, FaPen, FaPhoneAlt } from "react-icons/fa";
import { getMyMentorProfile, updateMyMentorProfile } from "../../service/mentorService";
import uploadProfileImage from "../../services/profileImageUpload";
import { storeActions } from "../../store/useStore";

const toMentorForm = (user) => {
  const profile = user?.mentor_profile || {};
  return {
    phone_number: profile.phone_number || user?.phone_number || "",
    designation: profile.designation || "",
    subjects: Array.isArray(profile.subjects) ? profile.subjects.join(", ") : profile.subjects || "",
    bio: profile.bio || "",
    dob: profile.dob?.slice(0, 10) || "",
  };
};

const card = "rounded-2xl border border-slate-200 bg-white p-6";
const input = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium outline-none focus:border-orange-500";

const MentorProfilePanel = ({ auth, user, batches = [] }) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [profileUser, setProfileUser] = useState(user);
  const [profileImageUnavailable, setProfileImageUnavailable] = useState(false);
  const [imageRefreshAttempted, setImageRefreshAttempted] = useState(false);
  const [form, setForm] = useState(() => toMentorForm(user));
  const profile = profileUser?.mentor_profile || {};
  const profileImageUrl = profile.profile_image || "";
  const fullName = [profileUser?.first_name, profileUser?.middle_name, profileUser?.last_name].filter(Boolean).join(" ") || profileUser?.name || "Mentor";
  const phone = profile.phone_number || profileUser?.phone_number || "Not provided";
  const subjects = toMentorForm(profileUser).subjects.split(",").map((s) => s.trim()).filter(Boolean);

  useEffect(() => {
    let active = true;
    getMyMentorProfile()
      .then((latest) => {
        if (!active) return;
        setProfileUser((current) => ({ ...current, ...latest, mentor_profile: { ...current?.mentor_profile, ...latest.mentor_profile } }));
        setProfileImageUnavailable(false);
        setImageRefreshAttempted(false);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl.startsWith("blob:")) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const cancelEdit = () => {
    setForm(toMentorForm(profileUser));
    setPhotoFile(null);
    setPhotoPreviewUrl("");
    setPhotoError("");
    setEditing(false);
  };

  const choosePhoto = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    setPhotoError("");
    if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoFile(null);
      setPhotoPreviewUrl("");
      setPhotoError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setPhotoFile(null);
      setPhotoPreviewUrl("");
      setPhotoError("The image must be 5 MB or smaller.");
      return;
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : "");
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
      setProfileUser((current) => ({ ...current, ...updated, mentor_profile: { ...current?.mentor_profile, ...updated.mentor_profile } }));
      storeActions.setAuth({
        ...auth,
        user: {
          ...profileUser,
          ...updated,
          mentor_profile: { ...profileUser.mentor_profile, ...updated.mentor_profile },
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

  const field = (name, label) => (
    <label className="text-sm font-semibold text-slate-700">
      {label}
      <input value={form[name]} onChange={(e) => setForm((c) => ({ ...c, [name]: e.target.value }))} className={input} />
    </label>
  );

  const handleProfileImageError = () => {
    if (photoPreviewUrl) {
      setPhotoPreviewUrl("");
      return;
    }
    if (imageRefreshAttempted) {
      setProfileImageUnavailable(true);
      return;
    }
    setImageRefreshAttempted(true);
    getMyMentorProfile()
      .then((latest) => {
        setProfileUser((current) => ({ ...current, ...latest, mentor_profile: { ...current?.mentor_profile, ...latest.mentor_profile } }));
        const freshImageUrl = latest.mentor_profile?.profile_image;
        setProfileImageUnavailable(!freshImageUrl || freshImageUrl === profileImageUrl);
      })
      .catch(() => setProfileImageUnavailable(true));
  };

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="h-28 bg-slate-900" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6">
          <div className="flex flex-wrap items-end gap-5">
            {(photoPreviewUrl || profileImageUrl) && !profileImageUnavailable ? (
              <img src={photoPreviewUrl || profileImageUrl} alt={`${fullName} profile`} onError={handleProfileImageError} className="-mt-14 h-28 w-28 rounded-full border-4 border-white object-cover object-top" />
            ) : (
              <span className="-mt-14 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-orange-500 text-4xl font-black text-white">{fullName[0].toUpperCase()}</span>
            )}
            <div className="pt-3">
              <h3 className="text-2xl font-black text-slate-900">{fullName}</h3>
              <p className="text-sm text-slate-500">{profile.designation || "Academy Mentor"}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-2 break-all"><FaEnvelope className="text-orange-500" />{profileUser?.email}</span>
                <span className="inline-flex items-center gap-2"><FaPhoneAlt className="text-orange-500" />{phone}</span>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => (editing ? cancelEdit() : setEditing(true))} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400">
            {!editing && <FaPen />} {editing ? "Cancel" : "Edit profile"}
          </button>
        </div>
      </section>

      {editing ? (
        <form onSubmit={saveProfile} className={`${card} grid gap-4 sm:grid-cols-2`}>
          {field("phone_number", "Phone number")}
          {field("designation", "Designation")}
          {field("subjects", "Expertise (comma separated)")}
          <label className="text-sm font-semibold text-slate-700">
            Date of birth
            <input type="date" max={new Date().toISOString().slice(0, 10)} value={form.dob} onChange={(event) => setForm((current) => ({ ...current, dob: event.target.value }))} className={input} />
          </label>
          <div className="text-sm font-semibold text-slate-700">
            Profile photo
            <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 hover:border-orange-500">
              <FaCamera className="text-orange-500" />
              <span className="truncate">{photoFile ? photoFile.name : "Choose JPEG, PNG or WebP (max 5 MB)"}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choosePhoto} />
            </label>
            {photoError && <p role="alert" className="mt-1 text-rose-600">{photoError}</p>}
          </div>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
            Bio / Experience ({form.bio.length}/1000)
            <textarea value={form.bio} onChange={(e) => setForm((c) => ({ ...c, bio: e.target.value }))} maxLength={1000} rows={4} className={input} />
          </label>
          <button type="submit" disabled={saving || Boolean(photoError)} className="rounded-lg bg-slate-900 px-6 py-2.5 font-bold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-end">
            {saving ? "Saving..." : "Save profile"}
          </button>
        </form>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className={`${card} lg:col-span-2`}>
            <h4 className="font-bold text-slate-900">About</h4>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{profile.bio || "No bio added yet. Use Edit profile to add your experience."}</p>
            <h4 className="mt-6 font-bold text-slate-900">Expertise</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {subjects.length ? subjects.map((s) => <span key={s} className="rounded-full bg-orange-50 px-3 py-1.5 text-sm font-semibold text-orange-800">{s}</span>) : <span className="text-sm text-slate-500">Not added</span>}
            </div>
          </section>

          <section className={card}>
            <h4 className="font-bold text-slate-900">Account</h4>
            <dl className="mt-2 divide-y divide-slate-100 text-sm">
              {[["Account ID", `#MEN-${profileUser?.id || "001"}`], ["Role", "Mentor"], ["Status", "Active"], ["Active batches", batches.length]].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
};

export default MentorProfilePanel;
