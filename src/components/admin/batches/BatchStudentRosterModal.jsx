import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaSearch, FaSpinner, FaTimes } from "react-icons/fa";
import { getBatchStudents, unallocateStudent, transferStudentBatch } from "../../../service/batchService";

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
