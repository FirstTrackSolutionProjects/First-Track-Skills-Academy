import { useState } from "react";
import { toast } from "react-toastify";
import { FaBan, FaCheckCircle, FaEdit, FaExclamationTriangle, FaSpinner, FaTag, FaTimes, FaTrashAlt } from "react-icons/fa";
import { softDeleteBatch, updateBatchStatus } from "../../service/batchService";
import { softDeleteCourse, updateCourseStatus } from "../../service/courseService";
import { updateMentorProfile } from "../../service/mentorService";
import { softDeleteUser, updateStudentProfileByAdmin, updateUserProfile, updateUserStatus } from "../../service/userService";
import { superadminUserProfileSchema } from "../../validator/adminProfileSchema";
import { mapZodIssuesToFieldErrors } from "../../validator/validation";
import uploadProfileImage from "../../services/profileImageUpload";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
export const DetailModal = ({ title, rows, target, onClose, onRefresh, currentUser, onEditPricing }) => {
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="-mx-6 -mt-6 flex shrink-0 items-start justify-between bg-slate-900 p-6 sm:-mx-8 sm:-mt-8">
          <div className="flex items-center gap-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black shadow-md ${
              target?.type === "COURSE" 
                ? "bg-orange-500 text-slate-900"
                : target?.type === "BATCH"
                ? "bg-orange-500 text-slate-900"
                : "bg-orange-500 text-slate-900"
            }`}>
              {(nameRow?.value?.[0] || "U").toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-black text-white">{title}</h3>
                {roleRow && (
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                    {roleRow.value}
                  </span>
                )}
                {statusRow && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    !isActive || statusRow.value?.toLowerCase().includes("disabled") || statusRow.value?.toLowerCase().includes("inactive") || statusRow.value?.toLowerCase().includes("cancelled")
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}>
                    {!isActive ? "Disabled" : statusRow.value}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {target?.type === "COURSE"
                  ? "Skills Academy curriculum and course configuration record."
                  : target?.type === "BATCH"
                  ? "Cohort allocation, schedule, and capacity details."
                  : "Complete profile and directory record from Skills Academy directory."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-white hover:bg-red-500 transition"
          >
            <FaTimes className="text-lg" />
          </button>
        </div>

        {/* Rows */}
        <div className="mt-6 overflow-y-auto pr-1 grid sm:grid-cols-2 gap-4 flex-1">
          {rows?.map((row) => (
            <div
              key={row.label}
              className={`rounded-2xl border-l-4 border-orange-500 bg-slate-50 p-4 ${
                row.label.includes("Bio") || row.label.includes("Subjects") || row.label.includes("Description") || row.label.includes("Address")
                  ? "sm:col-span-2"
                  : ""
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{row.label}</p>
              {row.href ? (
                <a
                  href={row.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block break-all text-sm font-semibold text-orange-700 underline"
                >
                  {row.value}
                </a>
              ) : (
                <p className="mt-1 break-words text-sm font-semibold text-slate-800">{row.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* Confirmation banner if action chosen */}
        {confirmAction && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 shrink-0 animate-fadeIn">
            <div className="flex items-start gap-3">
              <FaExclamationTriangle className="text-rose-500 mt-0.5 text-base shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-bold text-rose-900">{confirmAction.label}</p>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">{confirmAction.message}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleExecuteAction}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-bold transition shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    {actionLoading && <FaSpinner className="animate-spin text-xs" />}
                    Confirm &amp; Proceed
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-3.5 py-1.5 text-xs font-semibold transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {canEditUserProfile && (
              <button
                type="button"
                onClick={() => setEditingProfile(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 shadow-2xs hover:bg-blue-100 transition"
              >
                <FaEdit />
                <span>Edit Profile</span>
              </button>
            )}
            {target && !isSuperadminTarget && !isSelf && (
              <>
                {/* Disable / Enable Button */}
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    if (isActive) {
                      setConfirmAction({
                        type: "DISABLE",
                        label: `Disable ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                        message: target.type === "USER"
                          ? "Are you sure you want to disable this account? The user will be blocked from logging into the platform until re-enabled."
                          : target.type === "COURSE"
                          ? "Are you sure you want to disable this course? It will become unavailable for new batch creation."
                          : "Are you sure you want to cancel this batch? Ongoing activities will be paused.",
                      });
                    } else {
                      setConfirmAction({
                        type: "ENABLE",
                        label: `Enable ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                        message: target.type === "USER"
                          ? "Are you sure you want to re-enable this account? The user will be able to log in immediately."
                          : target.type === "COURSE"
                          ? "Are you sure you want to re-activate this course?"
                          : "Are you sure you want to reactivate this batch?",
                      });
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition border shadow-2xs ${
                    isActive
                      ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                  title={isActive ? "Disable / Lock" : "Re-enable Access"}
                >
                  {isActive ? <FaBan className="text-amber-600" /> : <FaCheckCircle className="text-emerald-600" />}
                  <span>{isActive ? `Disable ${target.type === "USER" ? "Account" : target.type === "COURSE" ? "Course" : "Batch"}` : `Enable ${target.type === "USER" ? "Account" : target.type === "COURSE" ? "Course" : "Batch"}`}</span>
                </button>

                {/* Remove (Soft Delete) Button */}
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setConfirmAction({
                      type: "REMOVE",
                      label: `Remove ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                      message: `Are you sure you want to remove this ${target.type.toLowerCase()}? It will be soft-deleted and removed from active directories. Historical records are safely preserved in the database.`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 shadow-2xs hover:bg-rose-100 transition"
                  title="Remove from system"
                >
                  <FaTrashAlt className="text-rose-500" />
                  <span>Remove {target.type === "USER" ? (target.role ? target.role.charAt(0) + target.role.slice(1).toLowerCase() : "User") : target.type === "COURSE" ? "Course" : "Batch"}</span>
                </button>

                {target?.type === "COURSE" && currentUser?.role === "SUPERADMIN" && (
                  <button
                    type="button"
                    onClick={() => {
                      onEditPricing?.(target.entity);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-bold text-purple-700 shadow-2xs hover:bg-purple-100 transition cursor-pointer"
                    title="Change Course Pricing & Discount (Superadmin Only)"
                  >
                    <FaTag className="text-purple-600" />
                    <span>Edit Pricing &amp; Discount</span>
                  </button>
                )}
              </>
            )}

            {isSelf && (
              <span className="text-xs text-slate-400 italic">
                (This is your active logged-in account)
              </span>
            )}
            {isSuperadminTarget && !isSelf && (
              <span className="text-xs text-slate-400 italic">
                (Superadmin accounts cannot be disabled or removed)
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="rounded-full bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-sm ml-auto"
          >
            Close Details
          </button>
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
    subjects: Array.isArray(getValue("subjects"))
      ? getValue("subjects").join(", ")
      : getValue("subjects"),
  };
};

const EditUserProfileModal = ({ user, onCancel, onSuccess }) => {
  const [form, setForm] = useState(() => getEditableUserProfile(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const isAdmin = ["ADMIN", "SUPERADMIN"].includes(user.role);
  const isMentor = user.role === "MENTOR";
  const isStudent = user.role === "STUDENT";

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
      if (subjects.length > 0) payload.subjects = subjects;
      else delete payload.subjects;
    }
    const updatePayload = isMentor
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "bio", "subjects"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, payload[field]])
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
        await updateMentorProfile(user.id, updatePayload);
      } else if (isStudent) {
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
    { name: "profile_image", label: "Profile Image URL" },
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
      : !isMentor || ["first_name", "middle_name", "last_name", "email", "phone_number", "subjects", "bio"].includes(field.name)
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
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label
                key={field.name}
                className={`block ${field.multiline ? "sm:col-span-2" : ""}`}
              >
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  {field.label}{field.required ? " *" : ""}
                </span>
                {field.multiline ? (
                  <textarea
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                    rows={3}
                    className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-hidden"
                  />
                ) : (
                  <input
                    type={field.type || "text"}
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