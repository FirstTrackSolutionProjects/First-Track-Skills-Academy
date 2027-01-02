import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaBan, FaCheckCircle, FaCloudUploadAlt, FaEdit, FaExclamationTriangle, FaSpinner, FaTag, FaTimes, FaTrashAlt } from "react-icons/fa";
import { softDeleteBatch, updateBatchStatus } from "../../../service/batchService";
import { softDeleteCourse, updateCourseStatus } from "../../../service/courseService";
import { updateMentorProfile } from "../../../service/mentorService";
import { softDeleteUser, updateStudentProfileByAdmin, updateUserProfile, updateUserStatus } from "../../../service/userService";
import { superadminUserProfileSchema } from "../../../validator/adminProfileSchema";
import { mapZodIssuesToFieldErrors } from "../../../validator/validation";
import uploadProfileImage from "../../../services/profileImageUpload";
import { getMentorProfileImage, getMentorRosterPhotoFallback } from "../../../utils/mentorProfileImage";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
export const DetailModal = ({ title, rows, target, onClose, onRefresh, currentUser, onEditPricing }) => {
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(Boolean(target?.startEditing));

  const nameRow = rows?.find((r) => r.label.includes("Name") || r.label.includes("Title"));
  const roleRow = rows?.find((r) => r.label.includes("Role") || r.label.includes("Category"));
  const statusRow = rows?.find((r) => r.label.includes("Status"));

  const isSelf = target?.type === "USER" && target?.id === currentUser?.id;
  const isSuperadminTarget = target?.type === "USER" && (target?.role === "SUPERADMIN" || target?.entity?.role === "SUPERADMIN");
  const canEditUserProfile = ["ADMIN", "SUPERADMIN"].includes(currentUser?.role) && target?.type === "USER";
  const isActive = target?.is_active !== false;

  const handleExecuteAction = async () => {
    if (!confirmAction || !target) return;
    try {
      setActionLoading(true);

      if (target.type === "USER") {
        if (confirmAction.type === "DISABLE") {
          await updateUserStatus(target.id, { is_active: false });
          toast.success("Account disabled successfully. User cannot log in.");
        } else if (confirmAction.type === "ENABLE") {
          await updateUserStatus(target.id, { is_active: true });
          toast.success("Account re-enabled successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteUser(target.id);
          toast.success("Account removed (soft deleted) from active records.");
        }
      } else if (target.type === "COURSE") {
        if (confirmAction.type === "DISABLE") {
          await updateCourseStatus(target.id, { is_active: false });
          toast.success("Course disabled successfully.");
        } else if (confirmAction.type === "ENABLE") {
          await updateCourseStatus(target.id, { is_active: true });
          toast.success("Course activated successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteCourse(target.id);
          toast.success("Course removed (soft deleted) successfully.");
        }
      } else if (target.type === "BATCH") {
        if (confirmAction.type === "DISABLE") {
          await updateBatchStatus(target.id, { status: "CANCELLED" });
          toast.success("Batch cancelled successfully.");
        } else if (confirmAction.type === "ENABLE") {
          await updateBatchStatus(target.id, { status: "ACTIVE" });
          toast.success("Batch reactivated successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteBatch(target.id);
          toast.success("Batch removed (soft deleted) successfully.");
        }
      }

      await onRefresh?.();
      onClose();
    } catch (error) {
      toast.error(error.message || "Failed to update status");
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  if (editingProfile) {
    return (
      <EditUserProfileModal
        user={target.entity}
        onCancel={() => setEditingProfile(false)}
        onSuccess={async () => {
          await onRefresh?.();
          onClose();
        }}
      />
    );
  }

  const entity = target?.entity || {};
  const photo = target?.type === "USER"
    ? getMentorProfileImage(entity) || entity.student_profile?.profile_image || entity.admin_profile?.profile_image || entity.profile_image
    : null;
  const mentorPhotoFallback = getMentorRosterPhotoFallback(entity);
  const designation = rows?.find((r) => r.label === "Designation");
  const subjectsRow = rows?.find((r) => r.label.includes("Subjects"));
  const longRows = rows?.filter((r) => r.label.includes("Bio") || r.label === "Description") || [];
  const metaRows = rows?.filter((r) => ["Account ID", "Account Created", "Course ID", "Batch ID", "Created At"].includes(r.label)) || [];
  const shownElsewhere = [nameRow, roleRow, statusRow, designation, subjectsRow, ...longRows, ...metaRows];
  const detailRows = rows?.filter((r) => !shownElsewhere.includes(r)) || [];
  const isOff = !isActive || /disabled|inactive|cancelled/i.test(String(statusRow?.value || ""));
  const noun = target?.type === "USER" ? "Account" : target?.type === "COURSE" ? "Course" : "Batch";

  const askToggle = () => setConfirmAction({
    type: isActive ? "DISABLE" : "ENABLE",
    label: `${isActive ? "Disable" : "Enable"} this ${noun.toLowerCase()}?`,
    message: target.type === "USER"
      ? (isActive ? "The user will be blocked from logging in until re-enabled." : "The user will be able to log in immediately.")
      : target.type === "COURSE"
      ? (isActive ? "It will become unavailable for new batch creation." : "The course will be active again.")
      : (isActive ? "The batch will be cancelled and ongoing activities paused." : "The batch will be active again."),
  });
  const askRemove = () => setConfirmAction({
    type: "REMOVE",
    label: `Remove this ${noun.toLowerCase()}?`,
    message: "It will be removed from active directories. Historical records stay safe in the database.",
  });

  const button = "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-center gap-4 bg-slate-900 p-5 sm:p-6">
          {photo ? (
            <img src={photo} alt="" onError={(event) => {
              if (mentorPhotoFallback && event.currentTarget.getAttribute("src") !== mentorPhotoFallback) event.currentTarget.src = mentorPhotoFallback;
            }} className="h-20 w-20 shrink-0 rounded-2xl object-cover object-top ring-2 ring-orange-500" />
          ) : (
            <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-3xl font-black text-slate-900">
              {String(nameRow?.value?.[0] || "U").toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-2xl font-black text-white">{nameRow?.value || title}</h3>
            <p className="text-sm text-slate-300">{designation?.value || title}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
              {roleRow && <span className="rounded-full bg-white/10 px-3 py-1 text-white">{roleRow.value}</span>}
              {statusRow && (
                <span className={`rounded-full px-3 py-1 ${isOff ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                  {isActive ? statusRow.value : "Disabled"}
                </span>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="self-start rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20">
            <FaTimes />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {detailRows.map((row) => (
              <div key={row.label} className="min-w-0">
                <dt className="text-xs text-slate-500">{row.label}</dt>
                <dd className="mt-0.5 break-words text-sm font-bold text-slate-900">
                  {row.href ? <a href={row.href} target="_blank" rel="noreferrer" className="text-orange-700 underline">{row.value}</a> : row.value}
                </dd>
              </div>
            ))}
          </dl>

          {subjectsRow && (
            <section className="mt-5 border-t border-slate-100 pt-5">
              <h4 className="text-sm font-extrabold text-slate-900">Expertise</h4>
              <ul className="mt-2 flex flex-wrap gap-2">
                {String(subjectsRow.value).split(",").map((subject) => (
                  <li key={subject} className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-800">{subject.trim()}</li>
                ))}
              </ul>
            </section>
          )}

          {longRows.map((row) => (
            <section key={row.label} className="mt-5 border-t border-slate-100 pt-5">
              <h4 className="text-sm font-extrabold text-slate-900">{row.label}</h4>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{row.value}</p>
            </section>
          ))}

          {metaRows.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
              {metaRows.map((row) => <span key={row.label}>{row.label}: {row.value}</span>)}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          {confirmAction ? (
            <div role="alert" className="flex flex-wrap items-center gap-3">
              <FaExclamationTriangle className="text-rose-600" />
              <div className="min-w-48 flex-1">
                <p className="text-sm font-extrabold text-slate-900">{confirmAction.label}</p>
                <p className="text-xs text-slate-600">{confirmAction.message}</p>
              </div>
              <button type="button" disabled={actionLoading} onClick={() => setConfirmAction(null)} className={`${button} border border-slate-300 bg-white text-slate-700`}>Cancel</button>
              <button type="button" disabled={actionLoading} onClick={handleExecuteAction} className={`${button} ${confirmAction.type === "ENABLE" ? "bg-emerald-600" : "bg-rose-600"} text-white`}>
                {actionLoading && <FaSpinner className="animate-spin" />}
                Yes, {confirmAction.type.toLowerCase()}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {target && !isSuperadminTarget && !isSelf && (
                <button type="button" onClick={askToggle} className={`${button} ${isActive ? "border border-amber-300 bg-white text-amber-800 hover:bg-amber-50" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}>
                  {isActive ? <FaBan /> : <FaCheckCircle />} {isActive ? "Disable" : "Enable"} {noun.toLowerCase()}
                </button>
              )}
              {canEditUserProfile && (
                <button type="button" onClick={() => setEditingProfile(true)} className={`${button} border border-slate-300 bg-white text-slate-800 hover:border-orange-500`}>
                  <FaEdit /> Edit profile
                </button>
              )}
              {target?.type === "COURSE" && currentUser?.role === "SUPERADMIN" && (
                <button type="button" onClick={() => { onEditPricing?.(target.entity); onClose(); }} className={`${button} border border-slate-300 bg-white text-slate-800 hover:border-orange-500`}>
                  <FaTag /> Edit pricing
                </button>
              )}
              {isSelf && <span className="text-xs text-slate-500">This is your own account.</span>}
              {isSuperadminTarget && !isSelf && <span className="text-xs text-slate-500">Superadmin accounts cannot be disabled or removed.</span>}
              {target && !isSuperadminTarget && !isSelf && (
                <button type="button" onClick={askRemove} className={`${button} ml-auto text-rose-700 hover:bg-rose-100`}>
                  <FaTrashAlt /> Remove
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const getEditableUserProfile = (user) => {
  const profile =
    user.student_profile || user.mentor_profile || user.admin_profile || {};
  const getValue = (field) => user[field] ?? profile[field] ?? "";
  const fallbackNameParts = (user.student_name || user.name || "").split(" ");
  const dob = getValue("dob");

  return {
    first_name: getValue("first_name") || fallbackNameParts[0] || "",
    middle_name: getValue("middle_name"),
    last_name: getValue("last_name") || fallbackNameParts.slice(1).join(" "),
    email: getValue("email"),
    gender: getValue("gender"),
    phone_number: getValue("phone_number"),
    dob: dob ? String(dob).slice(0, 10) : "",
    district: getValue("district"),
    state: getValue("state"),
    pin: getValue("pin"),
    qualification: getValue("qualification"),
    college: getValue("college") || user.student_college || user.college_name || "",
    profile_image: getValue("profile_image"),
    resume: getValue("resume"),
    department: getValue("department"),
    bio: getValue("bio"),
    designation: getValue("designation"),
    subjects: Array.isArray(getValue("subjects"))
      ? getValue("subjects").join(", ")
      : getValue("subjects"),
  };
};

const EditUserProfileModal = ({ user, onCancel, onSuccess }) => {
  const [form, setForm] = useState(() => getEditableUserProfile(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [profileImagePreviewUrl, setProfileImagePreviewUrl] = useState("");
  const isAdmin = ["ADMIN", "SUPERADMIN"].includes(user.role);
  const isMentor = user.role === "MENTOR";
  const isStudent = user.role === "STUDENT";
  const existingProfileImage =
    user.student_profile?.profile_image || user.mentor_profile?.profile_image || user.admin_profile?.profile_image || user.profile_image || "";
  const hasExistingProfileImage = Boolean(existingProfileImage);

  const profileImagePreview = removeProfileImage
    ? ""
    : profileImagePreviewUrl || existingProfileImage;

  useEffect(() => () => {
    if (profileImagePreviewUrl.startsWith("blob:")) URL.revokeObjectURL(profileImagePreviewUrl);
  }, [profileImagePreviewUrl]);

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0] || null;
    setProfileImageFile(file);
    setProfileImagePreviewUrl(file ? URL.createObjectURL(file) : "");
    setRemoveProfileImage(false);
    event.target.value = "";
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const editableFields = { ...form };
    if (!isAdmin) delete editableFields.department;
    if (!isMentor) {
      delete editableFields.bio;
      delete editableFields.subjects;
    }

    const parsed = superadminUserProfileSchema.safeParse(editableFields);
    if (!parsed.success) {
      setErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted profile fields");
      return;
    }

    const payload = { ...parsed.data };
    if (isMentor && payload.subjects !== undefined) {
      const subjects = payload.subjects
        .split(",")
        .map((subject) => subject.trim())
        .filter(Boolean);
      if (subjects.length > 20 || subjects.some((subject) => subject.length > 50)) {
        setErrors((previous) => ({ ...previous, subjects: "Enter up to 20 expertise areas, each 50 characters or fewer." }));
        toast.error("Please check the expertise list");
        return;
      }
      payload.subjects = subjects;
    }
    let updatePayload = isMentor
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "bio", "designation", "subjects"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, ["middle_name", "last_name", "phone_number", "bio", "designation"].includes(field) && payload[field] === "" ? null : payload[field]])
        )
      : isStudent
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, ["middle_name", "last_name", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"].includes(field) && payload[field] === "" ? null : payload[field]])
        )
      : isAdmin
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "department"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, ["middle_name", "last_name", "phone_number", "department"].includes(field) && payload[field] === "" ? null : payload[field]])
        )
      : payload;

    try {
      setSaving(true);
      if (isMentor) {
        if (profileImageFile) updatePayload = { ...updatePayload, profile_image: await uploadProfileImage(profileImageFile) };
        else if (removeProfileImage) updatePayload = { ...updatePayload, profile_image: null };
        await updateMentorProfile(user.id, updatePayload);
      } else if (isStudent) {
        if (profileImageFile) updatePayload = { ...updatePayload, profile_image: await uploadProfileImage(profileImageFile) };
        else if (removeProfileImage) updatePayload = { ...updatePayload, profile_image: null };
        await updateStudentProfileByAdmin(user.id, updatePayload);
      } else {
        await updateUserProfile(user.id, updatePayload);
      }
      toast.success("User profile updated successfully");
      await onSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to update user profile");
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: "first_name", label: "First Name", required: true },
    { name: "middle_name", label: "Middle Name" },
    { name: "last_name", label: "Last Name" },
    { name: "email", label: "Email Address", type: "email", required: true },
    { name: "phone_number", label: "Phone Number" },
    { name: "gender", label: "Gender" },
    { name: "dob", label: "Date of Birth", type: "date" },
    { name: "district", label: "District" },
    { name: "state", label: "State" },
    { name: "pin", label: "PIN / Postal Code" },
    { name: "qualification", label: "Highest Qualification" },
    { name: "college", label: "College / University" },
    ...(isMentor ? [{ name: "designation", label: "Designation / Role" }] : []),
    { name: "resume", label: "Resume URL" },
    ...(isAdmin ? [{ name: "department", label: "Department" }] : []),
    ...(isMentor
      ? [
          { name: "subjects", label: "Subjects / Expertise" },
          { name: "bio", label: "Bio / Experience", multiline: true },
        ]
      : []),
  ].filter((field) =>
    isStudent
      ? ["first_name", "middle_name", "last_name", "email", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"].includes(field.name)
      : isAdmin
      ? ["first_name", "middle_name", "last_name", "email", "phone_number", "department"].includes(field.name)
      : !isMentor || ["first_name", "middle_name", "last_name", "email", "phone_number", "designation", "subjects", "bio"].includes(field.name)
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border-t-8 border-orange-500 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Edit User Profile</h3>
            <p className="mt-1 text-sm text-slate-500">{fullName(user) || user.email}</p>
          </div>
          <button type="button" onClick={onCancel} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {(isMentor || isStudent) && (
            <section className="mb-5 rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {profileImagePreview ? (
                  <img src={profileImagePreview} alt={`${isStudent ? "Student" : "Mentor"} profile preview`} className="h-20 w-20 rounded-2xl border-2 border-white object-cover shadow" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-black text-orange-400">{(user.first_name?.[0] || (isStudent ? "S" : "M")).toUpperCase()}</div>
                )}
                <div className="min-w-0 flex-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600" htmlFor="user-profile-photo">Profile photo</label>
                  <label htmlFor="user-profile-photo" className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-bold text-orange-700 hover:bg-orange-100">
                    <FaCloudUploadAlt /> {profileImageFile ? "Choose another photo" : "Upload / replace photo"}
                  </label>
                  <input id="user-profile-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleProfileImageChange} />
                  <p className="mt-2 text-xs text-slate-500">JPEG, PNG, or WebP; up to 5 MB. The photo is stored in academy image storage.</p>
                  {hasExistingProfileImage && (
                    <label className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-rose-700">
                      <input type="checkbox" checked={removeProfileImage} onChange={(event) => { setRemoveProfileImage(event.target.checked); if (event.target.checked) { setProfileImageFile(null); setProfileImagePreviewUrl(""); } }} />
                      Remove current photo
                    </label>
                  )}
                </div>
              </div>
            </section>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label
                key={field.name}
                className={`block ${field.multiline ? "sm:col-span-2" : ""}`}
              >
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  {field.label}{field.required ? " *" : ""}
                </span>
                {field.type === "select" ? (
                  <select name={field.name} value={form[field.name]} onChange={handleChange} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-hidden">
                    {field.options.map((option) => <option key={option || "none"} value={option}>{option || "Select source"}</option>)}
                  </select>
                ) : field.multiline ? (
                  <textarea
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                    rows={3}
                    maxLength={field.name === "bio" ? 1000 : undefined}
                    className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-hidden"
                  />
                ) : (
                  <input
                    type={field.type || "text"}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                    required={field.required}
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-hidden ${
                      errors[field.name]
                        ? "border-red-400 focus:border-red-500"
                        : "border-slate-200 bg-slate-50 focus:border-orange-500"
                    }`}
                  />
                )}
                {errors[field.name] && (
                  <span className="mt-1 block text-xs font-medium text-red-600">{errors[field.name]}</span>
                )}
                {isMentor && field.name === "bio" && <span className="mt-1 block text-right text-xs text-slate-400">{String(form.bio || "").length}/1000</span>}
              </label>
            ))}
          </div>
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={onCancel} disabled={saving} className="rounded-full border-2 border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-50">
              {saving && <FaSpinner className="animate-spin" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

