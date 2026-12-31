import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaBuilding, FaClipboardList, FaGraduationCap, FaLayerGroup, FaSearch, FaSpinner, FaSyncAlt, FaUserTimes } from "react-icons/fa";
import { allocateStudentsToBatch, unallocateStudent, autoAllocateStudents, getUnallocatedStudents } from "../../../service/batchService";
import { Panel } from "../shared/AdminDashboardWidgets";
import { StudentBatchTrackerModal } from "./StudentBatchTrackerModal";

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
    if (filters.course_id && String(b.course_id) !== String(filters.course_id)) return false;
    if (filters.batch_timing && b.batch_timing !== filters.batch_timing) return false;
    return true;
  });

  // ek student ki saari courses ek saath dikhane ke liye
  const studentKey = (s) => s.email || s.enrollment_id;
  const groups = new Map();
  sortedStudents.forEach((s) => groups.set(studentKey(s), [...(groups.get(studentKey(s)) || []), s]));
  const rows = [...groups.values()].flatMap((list) => list.map((st, index) => ({ st, isFirst: index === 0 })));

  const control = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-orange-500 focus:outline-none";
  const smallButton = "rounded-lg border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50";
  const allSelected =
    selectableStudents.length > 0 &&
    selectedIds.size === Math.min(targetBatchAvailableSeats ?? selectableStudents.length, selectableStudents.length);

  return (
    <Panel>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Student allocation</h3>
          <p className="text-sm text-slate-500">One batch per course. College and direct students can share a batch.</p>
        </div>
        <button
          type="button"
          onClick={handleAutoAllocate}
          disabled={autoAllocating || unallocated.length === 0}
          className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-orange-400 disabled:opacity-50"
        >
          {autoAllocating ? <FaSpinner className="animate-spin" /> : <FaSyncAlt />}
          Auto-allocate all eligible
        </button>
      </div>

      <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
          <input
            type="text"
            aria-label="Search student"
            placeholder="Search name, email or college"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className={`${control} pl-9`}
          />
        </div>
        <select aria-label="Course" value={filters.course_id} onChange={(e) => setFilters({ ...filters, course_id: e.target.value })} className={control}>
          <option value="">All courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select aria-label="Timing" value={filters.batch_timing} onChange={(e) => setFilters({ ...filters, batch_timing: e.target.value })} className={control}>
          <option value="">All timings</option>
          <option value="MORNING">Morning</option>
          <option value="AFTERNOON">Afternoon</option>
          <option value="EVENING">Evening</option>
          <option value="NIGHT">Night</option>
        </select>
        <select aria-label="College" value={filters.college_id} onChange={(e) => setFilters({ ...filters, college_id: e.target.value })} className={control}>
          <option value="">All colleges and direct</option>
          {colleges.map((c) => <option key={c.id} value={c.id}>{c.college_name}</option>)}
        </select>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
        <select aria-label="Target batch" value={targetBatchId} onChange={handleTargetBatchChange} className={`${control} sm:max-w-sm`}>
          <option value="">Choose target batch</option>
          {availableBatches.map((b) => {
            const seats = b.available_seats ?? Math.max(0, 50 - (b.student_count ?? b.enrollment_count ?? 0));
            return (
              <option key={b.id} value={b.id} disabled={seats === 0}>
                {b.batch_name} ({b.batch_timing}), {seats > 0 ? `${seats} seats` : "full"}
              </option>
            );
          })}
        </select>
        <span className="text-sm text-slate-600">
          {selectedIds.size} selected
          {selectedTargetBatch && `, ${targetBatchAvailableSeats} seats free`}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {selectedTargetBatch && targetBatchAvailableSeats > 0 && selectableStudents.length > 0 && (
            <button type="button" onClick={handleAutoSelectAvailable} className={`${smallButton} border-slate-300 bg-white text-slate-700`}>
              Auto-select {Math.min(targetBatchAvailableSeats, selectableStudents.length)}
            </button>
          )}
          <button
            type="button"
            onClick={handleManualAllocate}
            disabled={allocating || selectedIds.size === 0 || !targetBatchId}
            className={`${smallButton} flex items-center gap-2 border-slate-900 bg-slate-900 text-white`}
          >
            {allocating && <FaSpinner className="animate-spin" />}
            Allocate selected
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <FaSpinner className="animate-spin text-2xl text-orange-500" />
        </div>
      ) : rows.length ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input type="checkbox" aria-label="Select all eligible" checked={allSelected} onChange={toggleSelectAll} />
                </th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course and batch</th>
                <th className="px-4 py-3">Enrolled on</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ st, isFirst }) => {
                const isChecked = selectedIds.has(st.enrollment_id);
                const inActiveCourse = Boolean(activeCourseId && st.course_id === activeCourseId && st.batch_id);
                const isFull = targetBatchAvailableSeats !== null && selectedIds.size >= targetBatchAvailableSeats && !isChecked;
                const displayName =
                  st.student_name ||
                  [st.first_name, st.last_name].filter(Boolean).join(" ") ||
                  st.email?.split("@")[0] ||
                  "Student";

                return (
                  <tr
                    key={st.enrollment_id}
                    className={`${isFirst ? "border-t border-slate-200" : ""} ${inActiveCourse ? "opacity-50" : ""} ${isChecked ? "bg-orange-50" : "hover:bg-slate-50"}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${displayName}`}
                        checked={isChecked}
                        disabled={inActiveCourse || isFull}
                        onChange={() => toggleSelectOne(st.enrollment_id)}
                        title={inActiveCourse ? `Already in ${st.batch_name}` : isFull ? "Batch capacity reached" : undefined}
                      />
                    </td>

                    <td className="px-4 py-3">
                      {isFirst && (
                        <>
                          <button type="button" onClick={() => setTrackingStudent(st)} className="text-left font-bold text-slate-900 hover:text-orange-600">
                            {displayName}
                          </button>
                          <p className="text-xs text-slate-500">{st.email}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <FaBuilding className="text-slate-400" />
                            {st.college_name || "Direct student"}
                          </p>
                          {st.student_courses?.length > 1 && (
                            <button type="button" onClick={() => setTrackingStudent(st)} className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                              <FaGraduationCap />
                              {st.student_courses.length} courses
                            </button>
                          )}
                        </>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{st.course_title || "Course"}</p>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className={`h-1.5 w-1.5 rounded-full ${st.batch_name ? "bg-emerald-500" : "bg-amber-500"}`} />
                        {st.batch_name || (st.enrollment_status === "APPLIED" ? "No batch, applied via partner" : "No batch yet")}
                        {st.batch_timing && `, ${st.batch_timing.toLowerCase()}`}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {st.joined_at ? new Date(st.joined_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!st.batch_id && (
                          <select
                            aria-label="Select batch"
                            value=""
                            disabled={allocating}
                            onChange={(e) => handleQuickAllocate(st.enrollment_id, e.target.value)}
                            className="max-w-[150px] rounded-lg border border-orange-300 bg-white px-2 py-1.5 text-xs"
                          >
                            <option value="" disabled>Assign batch</option>
                            {batches
                              .filter((b) => b.status === "ACTIVE" && b.course_id === st.course_id)
                              .map((b) => <option key={b.id} value={b.id}>{b.batch_name} ({b.batch_timing})</option>)}
                          </select>
                        )}
                        <button type="button" onClick={() => setTrackingStudent(st)} className={`${smallButton} flex items-center gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-100`}>
                          <FaClipboardList /> Track
                        </button>
                        {st.batch_id && (
                          <button
                            type="button"
                            onClick={() => handleUnallocate(st.batch_id, st.enrollment_id, displayName)}
                            disabled={allocating}
                            title={`Remove ${displayName} from ${st.batch_name}`}
                            className={`${smallButton} flex items-center gap-1.5 border-transparent text-red-600 hover:bg-red-50`}
                          >
                            <FaUserTimes /> Unallocate
                          </button>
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
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
          <FaLayerGroup className="mx-auto mb-2 text-2xl text-slate-300" />
          No students match these filters.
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
