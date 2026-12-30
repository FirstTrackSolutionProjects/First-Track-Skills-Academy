import { useState } from "react";
import { toast } from "react-toastify";
import { FaSpinner, FaUserGraduate } from "react-icons/fa";
import { softDeleteUser, updateUserStatus } from "../../service/userService";
import { EmptyState, Pagination, StatusBadge } from "./AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

export const StudentAccountsPanel = ({ studentsPage, loading, canManageOwnerFields = false, onPageChange, onOpenStudent, onEditStudent }) => {
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();

  const students = (studentsPage.data || []).filter(
    (user) => !user.role || String(user.role).toUpperCase() === "STUDENT"
  );
  const visible = students.filter((s) =>
    [fullName(s), s.email, s.student_profile?.college, s.student_profile?.course_interest]
      .filter(Boolean).join(" ").toLowerCase().includes(term)
  );

  // API call ke baad list dobara load hoti hai
  const runAction = async (id, action, message) => {
    try {
      setBusyId(id);
      await action();
      toast.success(message);
      await onPageChange(studentsPage.page);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  const button = "rounded-lg border px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-900 p-6 text-white">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-2xl text-slate-900"><FaUserGraduate /></span>
          <div>
            <h3 className="text-2xl font-black">Student Accounts</h3>
            <p className="text-sm text-slate-300">Includes learners who have not enrolled in a course yet.</p>
          </div>
        </div>
        <p className="text-sm font-bold text-slate-300"><span className="mr-2 text-3xl font-black text-orange-400">{students.length}</span>on this page</p>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search name, email, college or course"
        aria-label="Search students"
        className="h-11 w-full max-w-md rounded-full border border-slate-200 bg-white px-5 text-sm shadow-sm outline-none focus:border-orange-500"
      />

      {loading ? (
        <p className="flex items-center justify-center gap-3 py-16 font-semibold text-slate-700"><FaSpinner className="animate-spin text-orange-500" /> Loading student accounts...</p>
      ) : !visible.length ? (
        <EmptyState text={search ? "No student accounts match your search." : "No registered student accounts found."} />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {visible.map((s) => {
            const name = fullName(s) || "Unnamed Student";
            const profile = s.student_profile || {};
            const active = s.is_active !== false;
            return (
              <li key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 font-black text-orange-400">
                    {name[0].toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">{name}</p>
                    <p className="truncate text-xs text-slate-500">{s.email}</p>
                  </div>
                  <StatusBadge status={active ? "ACTIVE" : "INACTIVE"} />
                </div>

                <div className="my-4 text-sm">
                  <p className="font-semibold text-slate-800">{profile.course_interest || "No course selected"}</p>
                  <p className="text-slate-500">{profile.college || "College not added"}</p>
                  {canManageOwnerFields && (
                    <p className="mt-1 text-xs text-slate-500">
                      Source: {profile.lead_source || "Not assigned"}, Discount: {Number(profile.discount_percentage) || 0}%
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => onOpenStudent(s)} className={`${button} border-slate-900 bg-slate-900 text-white`}>View</button>
                  <button type="button" onClick={() => onEditStudent(s)} className={`${button} border-orange-500 bg-orange-500 text-slate-900`}>Edit</button>
                  <button type="button" disabled={busyId === s.id} onClick={() => window.confirm(`${active ? "Deactivate" : "Activate"} ${name}?`) && runAction(s.id, () => updateUserStatus(s.id, { is_active: !active }), "Account status updated")} className={`${button} border-slate-300 text-slate-700`}>
                    {active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => window.confirm(`Delete ${name}?`) && runAction(s.id, () => softDeleteUser(s.id), "Account deleted")}
                    className={`${button} ml-auto border-red-200 bg-red-50 text-red-700`}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={onPageChange} />}
    </div>
  );
};