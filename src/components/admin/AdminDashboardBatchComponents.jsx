import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaBuilding, FaClipboardList, FaGraduationCap, FaHistory, FaLayerGroup, FaSearch, FaSpinner, FaSyncAlt, FaTimes, FaUserCheck, FaUserTie, FaUserTimes } from "react-icons/fa";
import { getBatchStudents, getBatchSubstitutes, assignPrimaryMentor, assignSubstituteMentor, updateSubstituteStatus, allocateStudentsToBatch, unallocateStudent, transferStudentBatch, autoAllocateStudents, getUnallocatedStudents } from "../../service/batchService";
import { Panel, StatusBadge } from "./AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;
export const ManageMentorsModal = ({ batch, mentors, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState("primary");
  const [primaryMentorId, setPrimaryMentorId] = useState(batch?.mentor_id || "");
  const [substituteForm, setSubstituteForm] = useState({
    substitute_mentor_id: "",
    start_date: "",
    end_date: "",
    reason: "",
  });
  const [substitutes, setSubstitutes] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);

  const batchId = batch?.id;
  const loadHistory = useCallback(async () => {
    if (!batchId) return;
    try {
      setLoadingHistory(true);
      const data = await getBatchSubstitutes(batchId);
      setSubstitutes(data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [batchId]);

  useEffect(() => {
    if (!batchId) return undefined;
    let active = true;
    getBatchSubstitutes(batchId)
      .then((data) => { if (active) setSubstitutes(data || []); })
      .catch((err) => { if (active) toast.error(err.message); })
      .finally(() => { if (active) setLoadingHistory(false); });
    return () => { active = false; };
  }, [batchId]);

  const handleUpdatePrimary = async (e) => {
    e.preventDefault();
    if (!primaryMentorId) return toast.error("Please select a primary mentor");
    try {
      setSaving(true);
      await assignPrimaryMentor(batch.id, primaryMentorId);
      toast.success("Primary instructor updated successfully");
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignSubstitute = async (e) => {
    e.preventDefault();
    if (!substituteForm.substitute_mentor_id) return toast.error("Please select a substitute mentor");
    if (!substituteForm.start_date || !substituteForm.end_date) return toast.error("Start and end date are required");
    try {
      setSaving(true);
      await assignSubstituteMentor(batch.id, substituteForm);
      toast.success("Substitute mentor assigned successfully");
      setSubstituteForm({ substitute_mentor_id: "", start_date: "", end_date: "", reason: "" });
      await loadHistory();
      onSuccess?.();
      setActiveTab("history");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEndSubstitute = async (substituteId) => {
    try {
      setSaving(true);
      await updateSubstituteStatus(batch.id, substituteId, "COMPLETED");
      toast.success("Substitute coverage ended");
      await loadHistory();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border-t-8 border-orange-500 bg-white p-6 sm:p-8 shadow-2xl my-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div>
            <span className="rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-700">
              {batch.batch_timing} BATCH
            </span>
            <h3 className="text-xl font-black text-slate-900 mt-1">Manage Mentors: {batch.batch_name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">Course: {batch.course?.title || "N/A"}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2.5 text-slate-600 hover:bg-red-500 hover:text-white transition"
          >
            <FaTimes />
          </button>
        </div>

        <div className="flex border-b border-slate-200 mt-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("primary")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "primary"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaUserTie />
            Primary Instructor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("substitute")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "substitute"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaUserCheck />
            Assign Substitute
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "history"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaHistory />
            Substitute History ({substitutes.length})
          </button>
        </div>

        {activeTab === "primary" && (
          <form onSubmit={handleUpdatePrimary} className="space-y-5">
            <div className="rounded-2xl border-l-4 border-orange-500 bg-slate-50 p-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Currently Assigned Primary
              </span>
              <p className="font-bold text-slate-900 text-base">
                {batch.mentor ? fullName(batch.mentor) || batch.mentor.email : "No Primary Mentor Assigned"}
              </p>
              <p className="text-xs text-slate-500">{batch.mentor?.email}</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Select New Primary Instructor
              </label>
              <select
                value={primaryMentorId}
                onChange={(e) => setPrimaryMentorId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                required
              >
                <option value="">-- Choose Instructor --</option>
                {mentors.filter(isActiveMentor).map((m) => (
                  <option key={m.id} value={m.id}>
                    {fullName(m) || m.email} ({m.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border-2 border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-orange-500 hover:bg-orange-400 px-5 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <FaSpinner className="animate-spin" />}
                Save Primary Instructor
              </button>
            </div>
          </form>
        )}

        {activeTab === "substitute" && (
          <form onSubmit={handleAssignSubstitute} className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              Assign a substitute mentor to cover classes during leave or emergencies. Substitute instructors
              gain access to this batch roster and class schedules for the specified duration.
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Substitute Instructor
              </label>
              <select
                value={substituteForm.substitute_mentor_id}
                onChange={(e) =>
                  setSubstituteForm({ ...substituteForm, substitute_mentor_id: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                required
              >
                <option value="">-- Choose Substitute Mentor --</option>
                {mentors
                  .filter((m) => isActiveMentor(m) && String(m.id) !== String(batch.mentor_id))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {fullName(m) || m.email} ({m.email})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Coverage Start Date
                </label>
                <input
                  type="date"
                  value={substituteForm.start_date}
                  onChange={(e) => setSubstituteForm({ ...substituteForm, start_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Coverage End Date
                </label>
                <input
                  type="date"
                  value={substituteForm.end_date}
                  onChange={(e) => setSubstituteForm({ ...substituteForm, end_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Reason / Remarks (Optional)
              </label>
              <textarea
                rows={2}
                value={substituteForm.reason}
                onChange={(e) => setSubstituteForm({ ...substituteForm, reason: e.target.value })}
                placeholder="e.g. Leave of absence, medical leave, conference coverage"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border-2 border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-orange-500 hover:bg-orange-400 px-5 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <FaSpinner className="animate-spin" />}
                Assign Substitute Mentor
              </button>
            </div>
          </form>
        )}

        {activeTab === "history" && (
          <div>
            {loadingHistory ? (
              <div className="flex justify-center p-8">
                <FaSpinner className="animate-spin text-orange-500 text-2xl" />
              </div>
            ) : substitutes.length ? (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {substitutes.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-2xl border-l-4 border-orange-500 bg-slate-50 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {fullName(sub.substitute_mentor) || sub.substitute_mentor?.email || "Substitute"}
                        </span>
                        <StatusBadge status={sub.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Period: {sub.start_date?.slice(0, 10)} to {sub.end_date?.slice(0, 10)}
                      </p>
                      {sub.reason && <p className="text-xs text-slate-600 mt-0.5">Reason: {sub.reason}</p>}
                    </div>

                    {sub.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => handleEndSubstitute(sub.id)}
                        disabled={saving}
                        className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 transition"
                      >
                        End Coverage
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-xs text-slate-500">
                No substitutes assigned to this batch yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const BatchRosterModal = ({ batch, batches, onClose, onSuccess }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [transferringId, setTransferringId] = useState(null);
  const [targetBatchId, setTargetBatchId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const batchId = batch?.id;
  const loadStudents = useCallback(async () => {
    if (!batchId) return;
    try {
      setLoading(true);
      const data = await getBatchStudents(batchId);
      setStudents(data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    if (!batchId) return undefined;
    let active = true;
    getBatchStudents(batchId)
      .then((data) => { if (active) setStudents(data || []); })
      .catch((err) => { if (active) toast.error(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [batchId]);

  const handleUnallocate = async (enrollmentId, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName || "this student"} from this batch?`))
      return;
    try {
      setActionLoading(true);
      await unallocateStudent(batch.id, enrollmentId);
      toast.success("Student removed from batch");
      await loadStudents();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransfer = async (enrollmentId) => {
    if (!targetBatchId) return toast.error("Please select a target batch");
    try {
      setActionLoading(true);
      await transferStudentBatch(batch.id, {
        enrollment_id: enrollmentId,
        target_batch_id: targetBatchId,
      });
      toast.success("Student transferred successfully");
      setTransferringId(null);
      setTargetBatchId("");
      await loadStudents();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const otherBatches = batches.filter(
    (b) => b.course_id === batch.course_id && b.id !== batch.id && b.status === "ACTIVE"
  );

  const filteredStudents = students.filter((st) => {
    const term = search.toLowerCase();
    const name = (st.student_name || "").toLowerCase();
    const email = (st.email || "").toLowerCase();
    const college = (st.college_name || "").toLowerCase();
    return name.includes(term) || email.includes(term) || college.includes(term);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl border-t-8 border-orange-500 bg-white p-6 sm:p-8 shadow-2xl my-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                {batch.batch_timing} BATCH
              </span>
              <span className="text-xs text-slate-500 font-semibold">{batch.course?.title}</span>
            </div>
            <h3 className="text-2xl font-black text-slate-900 mt-1">Student Roster: {batch.batch_name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total Enrolled: {students.length} Students (Pooled across colleges &amp; individual applicants)
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2.5 text-slate-600 hover:bg-red-500 hover:text-white transition"
          >
            <FaTimes />
          </button>
        </div>

        <div className="my-4 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Search students or colleges..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
            />
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
            Showing {filteredStudents.length} of {students.length}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <FaSpinner className="animate-spin text-orange-500 text-2xl" />
          </div>
        ) : filteredStudents.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs font-bold uppercase text-white sticky top-0">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">College / Origin</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4">Allocated Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => (
                  <tr key={st.enrollment_id} className="hover:bg-orange-50 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{st.student_name || "Student"}</div>
                      <div className="text-xs text-slate-500">{st.email}</div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {st.college_name || "Direct Student"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 text-xs font-medium">
                      {st.batch_timing || batch.batch_timing}
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-500">
                      {st.allocated_at ? new Date(st.allocated_at).toLocaleDateString() : "N/A"}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {transferringId === st.enrollment_id ? (
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={targetBatchId}
                            onChange={(e) => setTargetBatchId(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                          >
                            <option value="">Select target batch</option>
                            {otherBatches.map((ob) => (
                              <option key={ob.id} value={ob.id}>
                                {ob.batch_name} ({ob.batch_timing})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleTransfer(st.enrollment_id)}
                            disabled={actionLoading}
                            className="rounded-full bg-orange-500 px-2.5 py-1 text-xs font-bold text-slate-900 hover:bg-orange-400"
                          >
                            Move
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransferringId(null)}
                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {otherBatches.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setTransferringId(st.enrollment_id);
                                setTargetBatchId("");
                              }}
                              className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition"
                              title="Transfer to another batch of this course"
                            >
                              Transfer
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUnallocate(st.enrollment_id, st.student_name)}
                            disabled={actionLoading}
                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 transition"
                            title="Remove student from this batch"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No students currently enrolled in this batch.
          </div>
        )}

        <div className="flex justify-end pt-5 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-900 hover:bg-slate-700 px-5 py-2.5 text-xs font-bold text-white transition"
          >
            Close Roster
          </button>
        </div>
      </div>
    </div>
  );
};

export const StudentBatchTrackerModal = ({ student, batches, courses, onClose, onRefresh }) => {
  const [allocating, setAllocating] = useState(false);
  const [newCourseId, setNewCourseId] = useState("");
  const [newBatchId, setNewBatchId] = useState("");

  if (!student) return null;

  const studentName =
    student.student_name ||
    [student.first_name, student.last_name].filter(Boolean).join(" ") ||
    student.email?.split("@")[0] ||
    "Student";

  const coursesList = student.student_courses && student.student_courses.length > 0
    ? student.student_courses
    : [
        {
          enrollment_id: student.enrollment_id,
          course_id: student.course_id,
          course_title: student.course_title,
          course_category: student.course_category,
          batch_id: student.batch_id,
          batch_name: student.batch_name,
          batch_timing: student.batch_timing,
          mentor_name: null,
          enrollment_status: student.enrollment_status,
          joined_at: student.joined_at,
        },
      ];

  const enrolledCourseIds = new Set(coursesList.map((c) => c.course_id));
  const availableNewCourses = courses.filter((c) => !enrolledCourseIds.has(c.id));
  const availableBatchesForNewCourse = batches.filter(
    (b) => b.course_id === Number(newCourseId) && b.status === "ACTIVE"
  );

  const handleModalUnallocate = async (batchId, enrollmentId, courseTitle) => {
    try {
      setAllocating(true);
      await unallocateStudent(batchId, enrollmentId);
      toast.success(`Removed ${studentName} from ${courseTitle} batch`);
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleModalAssign = async (enrollmentId, batchId, courseTitle) => {
    if (!batchId) return toast.error("Please select a batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(batchId, [enrollmentId]);
      toast.success(`Assigned ${studentName} to ${courseTitle} batch`);
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleModalEnrollAndAssign = async () => {
    if (!newBatchId) return toast.error("Please select a target batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(Number(newBatchId), [student.enrollment_id]);
      toast.success(`Enrolled & allocated ${studentName} successfully!`);
      setNewCourseId("");
      setNewBatchId("");
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b-4 border-orange-500 bg-slate-900 px-6 py-5 text-white">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-xl font-bold backdrop-blur-md shadow-inner">
              <FaClipboardList className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">{studentName}</h3>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Student Schedule Tracker
                </span>
              </div>
              <p className="text-xs text-orange-100 flex items-center gap-2 mt-0.5">
                <span>{student.email}</span>
                <span>•</span>
                <span>{student.college_name || "Direct Student"}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/20 p-2 text-white transition"
          >
            <FaTimes className="text-base" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Summary Tracker Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-t-4 border-orange-500 bg-white p-4 text-center shadow-md">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enrolled Courses</div>
              <div className="mt-1 text-xl font-extrabold text-slate-800">{coursesList.length}</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-center shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Allocated Batches</div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700">
                {coursesList.filter((c) => Boolean(c.batch_id)).length}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-center shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Batches</div>
              <div className="mt-1 text-xl font-extrabold text-amber-700">
                {coursesList.filter((c) => !c.batch_id).length}
              </div>
            </div>
          </div>

          {/* Enrolled Courses Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <span>Current Courses &amp; Batch Assignments</span>
                <span className="text-[11px] font-normal lowercase text-slate-400">
                  (1 batch per course allowed)
                </span>
              </h4>
            </div>

            <div className="space-y-3">
              {coursesList.map((c) => {
                const cBatches = batches.filter((b) => b.course_id === c.course_id && b.status === "ACTIVE");
                const hasBatch = Boolean(c.batch_id);

                return (
                  <div
                    key={c.enrollment_id || c.course_id}
                    className={`rounded-xl border p-4 transition shadow-2xs ${
                      hasBatch
                        ? "border-emerald-200 bg-emerald-50/30"
                        : "border-amber-200 bg-amber-50/30"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{c.course_title}</span>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5 border border-slate-200">
                            {c.course_category || "TECH"}
                          </span>
                        </div>

                        {hasBatch ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-300 rounded-md px-2 py-0.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600"></span>
                              Batch: {c.batch_name}
                            </span>
                            <span className="font-semibold text-slate-600 bg-white border border-slate-200 rounded-md px-2 py-0.5">
                              Timing: {c.batch_timing || "Morning"}
                            </span>
                            {c.mentor_name && (
                              <span className="text-slate-600">
                                Mentor: <strong className="text-slate-800">{c.mentor_name}</strong>
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="mt-2 text-xs font-semibold text-amber-700 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                            No batch assigned for this course yet
                          </div>
                        )}
                      </div>

                      {/* Action buttons inside card */}
                      <div className="flex items-center gap-2 shrink-0">
                        {hasBatch ? (
                          <button
                            type="button"
                            onClick={() => handleModalUnallocate(c.batch_id, c.enrollment_id, c.course_title)}
                            disabled={allocating}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 px-3 py-1.5 text-xs font-bold transition shadow-2xs"
                          >
                            <FaUserTimes className="text-xs" />
                            <span>Unallocate Batch</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              id={`modal-assign-${c.enrollment_id}`}
                              defaultValue=""
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-[180px]"
                            >
                              <option value="">Select Batch</option>
                              {cBatches.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.batch_name} ({b.batch_timing})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const sel = document.getElementById(`modal-assign-${c.enrollment_id}`);
                                if (sel?.value) handleModalAssign(c.enrollment_id, sel.value, c.course_title);
                                else toast.error("Please choose a batch to assign");
                              }}
                              disabled={allocating}
                              className="rounded-full bg-orange-500 hover:bg-orange-400 px-3 py-1 text-xs font-bold text-slate-900 shadow-2xs transition"
                            >
                              Assign
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Enroll in Another Course Section */}
          {availableNewCourses.length > 0 && (
            <div className="rounded-2xl border-l-4 border-orange-500 bg-slate-50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Enroll &amp; Allocate to Another Course
              </h4>
              <p className="text-xs text-slate-500 mb-3">
                Students can be enrolled in multiple courses concurrently with 1 batch assigned to each course.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newCourseId}
                  onChange={(e) => {
                    setNewCourseId(e.target.value);
                    setNewBatchId("");
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                >
                  <option value="">-- Choose Additional Course --</option>
                  {availableNewCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                {newCourseId && (
                  <select
                    value={newBatchId}
                    onChange={(e) => setNewBatchId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  >
                    <option value="">-- Choose Target Batch --</option>
                    {availableBatchesForNewCourse.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batch_name} ({b.batch_timing})
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={handleModalEnrollAndAssign}
                  disabled={allocating || !newBatchId}
                  className="rounded-full bg-orange-500 hover:bg-orange-400 px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow-2xs transition disabled:opacity-40"
                >
                  {allocating ? "Assigning..." : "Enroll & Assign Batch"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
          >
            Close Tracker
          </button>
        </div>
      </div>
    </div>
  );
};

export const StudentAllocationPanel = ({ batches, courses, colleges, onRefresh }) => {
  const [unallocated, setUnallocated] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    course_id: "",
    batch_timing: "",
    college_id: "",
    search: "",
  });
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [targetBatchId, setTargetBatchId] = useState("");
  const [allocating, setAllocating] = useState(false);
  const [autoAllocating, setAutoAllocating] = useState(false);
  const [trackingStudent, setTrackingStudent] = useState(null);

  const loadUnallocated = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.course_id) params.course_id = filters.course_id;
      if (filters.batch_timing) params.batch_timing = filters.batch_timing;
      if (filters.college_id) params.college_id = filters.college_id;
      if (filters.search) params.search = filters.search;
      params.limit = 100;

      const data = await getUnallocatedStudents(params);
      setUnallocated(data || []);
      setSelectedIds(new Set());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (filters.course_id) params.course_id = filters.course_id;
    if (filters.batch_timing) params.batch_timing = filters.batch_timing;
    if (filters.college_id) params.college_id = filters.college_id;
    if (filters.search) params.search = filters.search;
    params.limit = 100;

    getUnallocatedStudents(params)
      .then((data) => {
        if (active) {
          setUnallocated(data || []);
          setSelectedIds(new Set());
        }
      })
      .catch((err) => { if (active) toast.error(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  const selectedTargetBatch = batches.find((b) => String(b.id) === String(targetBatchId));

  const targetBatchAvailableSeats = selectedTargetBatch
    ? selectedTargetBatch.available_seats ??
      Math.max(
        0,
        50 - (selectedTargetBatch.student_count ?? selectedTargetBatch.enrollment_count ?? 0)
      )
    : null;

  const activeCourseId = filters.course_id
    ? Number(filters.course_id)
    : selectedTargetBatch
    ? selectedTargetBatch.course_id
    : null;

  const sortedStudents = useMemo(() => {
    if (!activeCourseId) {
      return [...unallocated].sort((a, b) => {
        if (!a.batch_id && b.batch_id) return -1;
        if (a.batch_id && !b.batch_id) return 1;
        return 0;
      });
    }

    return [...unallocated].sort((a, b) => {
      const aAlreadyIn = a.course_id === activeCourseId && Boolean(a.batch_id);
      const bAlreadyIn = b.course_id === activeCourseId && Boolean(b.batch_id);
      // Students NOT in this course or without a batch in this course are pushed ABOVE
      if (!aAlreadyIn && bAlreadyIn) return -1;
      if (aAlreadyIn && !bAlreadyIn) return 1;
      return 0;
    });
  }, [unallocated, activeCourseId]);

  const selectableStudents = useMemo(() => {
    if (!activeCourseId) {
      return sortedStudents.filter((s) => !s.batch_id);
    }
    return sortedStudents.filter((s) => !(s.course_id === activeCourseId && s.batch_id));
  }, [sortedStudents, activeCourseId]);

  const handleAutoSelectAvailable = () => {
    if (!selectedTargetBatch) return;
    const maxToSelect = Math.min(targetBatchAvailableSeats ?? 50, selectableStudents.length);
    const topIds = selectableStudents.slice(0, maxToSelect).map((s) => s.enrollment_id);
    setSelectedIds(new Set(topIds));
    toast.info(`Auto-selected ${topIds.length} students (capped to ${targetBatchAvailableSeats} available seats).`);
  };

  const toggleSelectAll = () => {
    const maxSeats = targetBatchAvailableSeats !== null ? targetBatchAvailableSeats : selectableStudents.length;
    const targetLimit = Math.min(maxSeats, selectableStudents.length);

    if (selectedIds.size >= targetLimit && selectedIds.size > 0) {
      setSelectedIds(new Set());
    } else {
      const idsToSelect = selectableStudents.slice(0, targetLimit).map((s) => s.enrollment_id);
      setSelectedIds(new Set(idsToSelect));
      if (selectableStudents.length > maxSeats) {
        toast.info(`Auto-selected ${idsToSelect.length} students (${maxSeats} available seats in batch).`);
      }
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (targetBatchAvailableSeats !== null && next.size >= targetBatchAvailableSeats) {
          toast.warning(`Cannot select more than ${targetBatchAvailableSeats} students. Batch capacity limit reached!`);
          return prev;
        }
        next.add(id);
      }
      return next;
    });
  };

  const handleTargetBatchChange = (e) => {
    setTargetBatchId(e.target.value);
    setSelectedIds(new Set());
  };

  const handleManualAllocate = async () => {
    if (!targetBatchId) return toast.error("Please select a target batch");
    if (selectedIds.size === 0) return toast.error("Select at least one student to allocate");

    try {
      setAllocating(true);
      const res = await allocateStudentsToBatch(targetBatchId, Array.from(selectedIds));
      toast.success(res?.message || `Successfully allocated ${selectedIds.size} student(s)!`);
      setSelectedIds(new Set());
      setTargetBatchId("");
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleAutoAllocate = async () => {
    try {
      setAutoAllocating(true);
      const payload = {};
      if (filters.course_id) payload.course_id = filters.course_id;
      if (filters.batch_timing) payload.batch_timing = filters.batch_timing;

      const res = await autoAllocateStudents(payload);
      toast.success(res?.message || `Auto-allocated ${res?.allocated_count || 0} students across batches!`);
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAutoAllocating(false);
    }
  };

  const handleQuickAllocate = async (enrollmentId, batchId) => {
    if (!batchId) return toast.error("Please select a batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(batchId, [enrollmentId]);
      toast.success("Student allocated to batch");
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleUnallocate = async (batchId, enrollmentId, studentName) => {
    if (!batchId) return;
    try {
      setAllocating(true);
      await unallocateStudent(batchId, enrollmentId);
      toast.success(`Removed ${studentName || "student"} from batch`);
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const availableBatches = batches.filter((b) => {
    if (b.status !== "ACTIVE") return false;
    if (filters.course_id && b.course_id !== filters.course_id) return false;
    if (filters.batch_timing && b.batch_timing !== filters.batch_timing) return false;
    return true;
  });

  return (
    <Panel>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-slate-900 text-xl">
            <FaLayerGroup />
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">Cross-College Student Allocation</h3>
            <p className="text-slate-500 text-sm">
              Assign enrolled students across partner colleges and direct individual applicants into active course batches.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAutoAllocate}
          disabled={autoAllocating || unallocated.length === 0}
          className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 px-5 py-2.5 text-xs font-bold text-white shadow-md transition disabled:opacity-50 flex items-center gap-2"
        >
          {autoAllocating ? <FaSpinner className="animate-spin" /> : <FaSyncAlt />}
          Auto-Allocate All Eligible
        </button>
      </div>

      <div className="mb-6 rounded-xl border-l-4 border-slate-900 bg-slate-100 p-4 text-slate-800 flex items-start gap-3">
        <FaLayerGroup className="text-blue-600 text-lg mt-0.5 shrink-0" />
        <div>
          <h4 className="font-bold text-sm">Flexible Cross-College Student Pooling &amp; Multi-Course Enrollments</h4>
          <p className="text-xs text-blue-800 mt-0.5">
            Students can enroll in multiple courses concurrently, with one batch assigned per course. Each row below represents an active course enrollment. Students from partner colleges and independent direct applicants can be pooled together into any active batch of their enrolled course.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 p-5 rounded-2xl bg-orange-50">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Filter by Course
          </label>
          <select
            value={filters.course_id}
            onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Enrolled Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Preferred Timing
          </label>
          <select
            value={filters.batch_timing}
            onChange={(e) => setFilters({ ...filters, batch_timing: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Timings</option>
            <option value="MORNING">Morning</option>
            <option value="AFTERNOON">Afternoon</option>
            <option value="EVENING">Evening</option>
            <option value="NIGHT">Night</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Partner College / Origin
          </label>
          <select
            value={filters.college_id}
            onChange={(e) => setFilters({ ...filters, college_id: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Colleges &amp; Direct</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.college_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Search Student
          </label>
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Name, email, college..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-orange-200 bg-orange-50/40 mb-4">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm text-slate-800">
            {selectedIds.size} student{selectedIds.size === 1 ? "" : "s"} selected
          </span>
          {selectableStudents.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 underline"
            >
              {selectedIds.size === selectableStudents.length ? "Deselect All" : `Select All Eligible (${selectableStudents.length})`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={targetBatchId}
            onChange={handleTargetBatchChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-xs"
          >
            <option value="">-- Choose Target Batch --</option>
            {availableBatches.map((b) => {
              const seats =
                b.available_seats ??
                Math.max(0, 50 - (b.student_count ?? b.enrollment_count ?? 0));
              return (
                <option key={b.id} value={b.id} disabled={seats === 0}>
                  {b.batch_name} ({b.course?.title} - {b.batch_timing}) • {seats > 0 ? `${seats} seats available` : "FULL (0 seats)"}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={handleManualAllocate}
            disabled={allocating || selectedIds.size === 0 || !targetBatchId}
            className="rounded-full bg-orange-500 hover:bg-orange-400 px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition disabled:opacity-40 flex items-center gap-1.5"
          >
            {allocating && <FaSpinner className="animate-spin" />}
            Allocate Selected ({selectedIds.size})
          </button>
        </div>
      </div>

      {selectedTargetBatch && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/80 px-4 py-3 text-xs text-orange-950 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold uppercase tracking-wider text-orange-800 text-[11px]">Target Batch:</span>
            <span className="font-bold rounded-md bg-white px-2.5 py-0.5 border border-orange-200 text-orange-700 shadow-2xs">
              {selectedTargetBatch.batch_name}
            </span>
            <span className="text-orange-300">|</span>
            <span className="font-bold text-slate-700">Course:</span>
            <span className="font-semibold text-slate-800">{selectedTargetBatch.course?.title || selectedTargetBatch.course_title}</span>
            <span className="text-orange-300">|</span>
            <span className="font-bold text-slate-700">Timing:</span>
            <span className="font-semibold text-slate-800">{selectedTargetBatch.batch_timing}</span>
            <span className="text-orange-300">|</span>
            <span
              className={`inline-flex items-center gap-1.5 font-bold rounded-md px-2.5 py-0.5 border shadow-2xs ${
                targetBatchAvailableSeats > 0
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : "bg-red-100 text-red-800 border-red-300"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${targetBatchAvailableSeats > 0 ? "bg-emerald-600 animate-pulse" : "bg-red-600"}`}></span>
              <span>
                {targetBatchAvailableSeats > 0
                  ? `${targetBatchAvailableSeats} Seats Available (${50 - targetBatchAvailableSeats}/50 enrolled)`
                  : "Batch Full (0 Seats Available)"}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-orange-800">
              {selectedIds.size} of {Math.min(targetBatchAvailableSeats ?? 50, selectableStudents.length)} selected
            </span>
            {targetBatchAvailableSeats > 0 && selectableStudents.length > 0 && (
              <button
                type="button"
                onClick={handleAutoSelectAvailable}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition"
                title={`Auto-select up to ${Math.min(targetBatchAvailableSeats, selectableStudents.length)} available students`}
              >
                <FaUserCheck className="text-xs" />
                <span>Auto-Select {Math.min(targetBatchAvailableSeats, selectableStudents.length)} Students</span>
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <FaSpinner className="animate-spin text-orange-500 text-2xl" />
        </div>
      ) : sortedStudents.length ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-xs font-bold uppercase text-white">
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      selectableStudents.length > 0 &&
                      selectedIds.size === Math.min(targetBatchAvailableSeats ?? selectableStudents.length, selectableStudents.length)
                    }
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400"
                  />
                </th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">College / Origin</th>
                <th className="py-3.5 px-4">Enrolled Course &amp; Batch</th>
                <th className="py-3.5 px-4">Timing</th>
                <th className="py-3.5 px-4">Enrolled Date</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedStudents.map((st) => {
                const isChecked = selectedIds.has(st.enrollment_id);
                const isAlreadyInActiveCourse = Boolean(
                  activeCourseId && st.course_id === activeCourseId && st.batch_id
                );

                const isCapacityFullForThisRow = Boolean(
                  targetBatchAvailableSeats !== null &&
                  selectedIds.size >= targetBatchAvailableSeats &&
                  !isChecked
                );

                const displayName =
                  st.student_name ||
                  [st.first_name, st.last_name].filter(Boolean).join(" ") ||
                  st.email?.split("@")[0] ||
                  "Student";

                return (
                  <tr
                    key={st.enrollment_id}
                    className={`transition ${
                      isAlreadyInActiveCourse
                        ? "opacity-60 bg-slate-100/70 hover:bg-slate-100"
                        : isChecked
                        ? "bg-orange-50/40 hover:bg-orange-50/60"
                        : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isAlreadyInActiveCourse || isCapacityFullForThisRow}
                        onChange={() => toggleSelectOne(st.enrollment_id)}
                        title={
                          isAlreadyInActiveCourse
                            ? `Already allocated to ${st.batch_name}. A student can only have 1 batch per course.`
                            : isCapacityFullForThisRow
                            ? `Batch capacity limit reached (${targetBatchAvailableSeats} seats available).`
                            : undefined
                        }
                        className={`h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400 ${
                          isAlreadyInActiveCourse || isCapacityFullForThisRow ? "opacity-30 cursor-not-allowed" : ""
                        }`}
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTrackingStudent(st)}
                          className="font-bold text-slate-900 hover:text-orange-600 transition text-left"
                          title="Click to track courses and batches for this student"
                        >
                          {displayName}
                        </button>
                      </div>
                      <div className="text-xs text-slate-500">{st.email}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border shadow-2xs ${
                          st.enrollment_type === "COLLEGE_COHORT" ||
                          st.college_name?.toLowerCase().includes("college") ||
                          st.college_name?.toLowerCase().includes("institute") ||
                          st.college_name?.toLowerCase().includes("academy")
                            ? "bg-slate-100 border-slate-200 text-slate-800"
                            : "bg-purple-50 border-purple-200 text-purple-700"
                        }`}
                      >
                        <FaBuilding className="text-[11px] shrink-0 opacity-60 text-slate-500" />
                        <span className="truncate max-w-[200px]" title={st.college_name || "Direct Student"}>
                          {st.college_name || "Direct Student"}
                        </span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 text-xs">{st.course_title || "Course"}</div>
                      {st.batch_name ? (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 shadow-2xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                          Batch: {st.batch_name}
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 shadow-2xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                            Unassigned Batch
                          </span>
                          {st.enrollment_status === "APPLIED" && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 rounded px-2 py-0.5 shadow-2xs" title="Joined via Partner Link">
                              <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
                              Applied (Partner)
                            </span>
                          )}
                        </div>
                      )}
                      {st.student_courses && st.student_courses.length > 1 && (
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() => setTrackingStudent(st)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded px-2 py-0.5 transition shadow-2xs"
                            title="Click to track all courses and batch assignments for this student"
                          >
                            <FaGraduationCap className="text-[10px] text-orange-600" />
                            <span>{st.student_courses.length} Courses Enrolled (Track)</span>
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {st.batch_timing || "MORNING BATCH"}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {st.joined_at ? new Date(st.joined_at).toLocaleDateString() : "N/A"}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTrackingStudent(st)}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 px-2.5 py-1 text-xs font-bold transition shadow-2xs"
                          title="Open Student Schedule Tracker"
                        >
                          <FaClipboardList className="text-xs text-orange-500" />
                          <span>Track</span>
                        </button>

                        {st.batch_id ? (
                          <button
                            type="button"
                            onClick={() => handleUnallocate(st.batch_id, st.enrollment_id, displayName)}
                            disabled={allocating}
                            title={`Remove ${displayName} from ${st.batch_name}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 px-2.5 py-1 text-xs font-bold transition shadow-2xs"
                          >
                            <FaUserTimes className="text-xs" />
                            <span>Unallocate</span>
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              id={`quick-alloc-${st.enrollment_id}`}
                              defaultValue=""
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-[150px]"
                            >
                              <option value="">Select Batch</option>
                              {courses.map((c) => {
                                const cBatches = batches.filter((b) => b.course_id === c.id && b.status === "ACTIVE");
                                if (cBatches.length === 0) return null;
                                return (
                                  <optgroup key={c.id} label={c.title}>
                                    {cBatches.map((mb) => (
                                      <option key={mb.id} value={mb.id}>
                                        {mb.batch_name} ({mb.batch_timing})
                                      </option>
                                    ))}
                                  </optgroup>
                                );
                              })}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const sel = document.getElementById(`quick-alloc-${st.enrollment_id}`);
                                if (sel?.value) handleQuickAllocate(st.enrollment_id, sel.value);
                                else toast.error("Please select a batch from the dropdown");
                              }}
                              disabled={allocating}
                              className="rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-700 transition"
                            >
                              Assign
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-8 text-center text-sm text-emerald-800 font-semibold">
          No students match the current filters.
        </div>
      )}

      {trackingStudent && (
        <StudentBatchTrackerModal
          student={trackingStudent}
          batches={batches}
          courses={courses}
          onClose={() => setTrackingStudent(null)}
          onRefresh={loadUnallocated}
        />
      )}
    </Panel>
  );
};
