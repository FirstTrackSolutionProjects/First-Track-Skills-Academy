import { useState } from "react";
import { toast } from "react-toastify";
import { FaClipboardList, FaTimes, FaUserTimes } from "react-icons/fa";
import { allocateStudentsToBatch, unallocateStudent } from "../../../service/batchService";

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
