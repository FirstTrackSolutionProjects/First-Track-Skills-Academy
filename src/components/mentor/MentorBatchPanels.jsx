import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaLayerGroup, FaClock, FaSpinner } from "react-icons/fa";
import { getBatchStudents } from "../../service/batchService";
import { InfoBox, Panel } from "./MentorUI";
const formatBatchTiming = (timing) =>
  timing === "MORNING" ? "MORNING (09:00–11:00)" : timing ? `${timing} BATCH` : "Timing not set";

const formatBatchDate = (date) => {
  if (!date) return "No start date";
  const parsedDate = new Date(`${String(date).slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? String(date) : parsedDate.toLocaleDateString();
};

const getAssignedMentorName = (batch) =>
  batch.role_type === "SUBSTITUTE" || batch.is_user_substitute
    ? batch.active_substitute?.substitute_name || batch.mentor_name || "Not assigned"
    : batch.mentor_name || "Not assigned";

export const BatchPanel = ({ batches, onOpenBatch }) => (
  <Panel icon={<FaLayerGroup />} title="My Assigned Batches">
    {batches.length ? (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {batches.map((batch) => (
          <button
            key={`${batch.id}-${batch.role_type || "batch"}`}
            onClick={() => onOpenBatch(batch)}
            className={`rounded-xl border p-5 text-left shadow-sm transition hover:shadow-md ${
              batch.role_type === "SUBSTITUTE"
                ? "border-amber-200 bg-amber-50/20 hover:border-amber-400 hover:bg-amber-50/40"
                : "border-slate-200 bg-white hover:border-orange-400 hover:bg-orange-50/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {batch.course?.category || "COURSE"}
              </span>
              {batch.role_type === "SUBSTITUTE" ? (
                <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 animate-pulse" />
                  SUBSTITUTE COVERAGE
                </span>
              ) : (
                <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                  PRIMARY INSTRUCTOR
                </span>
              )}
            </div>

            <h3 className="mt-3 text-xl font-bold text-slate-900">{batch.batch_name}</h3>
            <p className="mt-1 text-sm font-semibold text-slate-700">{batch.course?.title || batch.course_title || "Course"}</p>
            <p className="mt-1 text-xs text-slate-500">Assigned Mentor: {getAssignedMentorName(batch)}</p>

            {batch.role_type === "SUBSTITUTE" && batch.substitute_info && (
              <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                <p className="font-semibold">
                  Coverage: {batch.substitute_info.start_date?.slice(0, 10)} &rarr; {batch.substitute_info.end_date?.slice(0, 10)}
                </p>
                {batch.substitute_info.reason && (
                  <p className="mt-1 text-amber-700">Reason: {batch.substitute_info.reason}</p>
                )}
              </div>
            )}

            <div className="mt-4 grid gap-1 text-xs text-slate-500">
              <p><span className="font-semibold text-slate-700">Timing:</span> {formatBatchTiming(batch.batch_timing)}</p>
              <p><span className="font-semibold text-slate-700">Start Date:</span> {formatBatchDate(batch.start_date)}</p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-orange-600">
              View Class &amp; Student Roster &rarr;
            </span>
          </button>
        ))}
      </div>
    ) : (
      <p className="text-slate-600">No batches assigned yet.</p>
    )}
  </Panel>
);

export const BatchDetails = ({ batch, onBack }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!batch?.id) return undefined;
    let active = true;
    getBatchStudents(batch.id)
      .then((data) => { if (active) setStudents(data || []); })
      .catch((err) => { if (active) toast.error(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [batch?.id]);

  return (
    <Panel icon={<FaLayerGroup />} title={batch.batch_name}>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-slate-900">{batch.batch_name}</h3>
            {batch.role_type === "SUBSTITUTE" ? (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                SUBSTITUTE COVERAGE
              </span>
            ) : (
              <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                PRIMARY INSTRUCTOR
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-orange-600 mt-1">
            {batch.course?.title || batch.course_title || "Course unavailable"}
          </p>
        </div>
        <button
          onClick={onBack}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          &larr; Back to Batches
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <InfoBox label="Batch Timing" value={formatBatchTiming(batch.batch_timing)} />
        <InfoBox label="Start Date" value={batch.start_date ? formatBatchDate(batch.start_date) : "N/A"} />
        <InfoBox label="End Date" value={batch.end_date ? new Date(batch.end_date).toLocaleDateString() : "N/A"} />
        <InfoBox label="Status" value={batch.status} />
        <InfoBox label="Course Category" value={batch.course?.category || batch.course_category || "N/A"} />
        <InfoBox label="Assigned Mentor" value={getAssignedMentorName(batch)} />
        <InfoBox label="Enrolled Students" value={`${students.length} Students`} />
      </div>

      {batch.role_type === "SUBSTITUTE" && batch.substitute_info && (
        <div className="mb-8 rounded-xl bg-amber-50 border border-amber-200 p-4">
          <h4 className="font-bold text-amber-900 text-sm">Substitute Coverage Period</h4>
          <p className="text-xs text-amber-800 mt-1">
            Active from <span className="font-semibold">{batch.substitute_info.start_date?.slice(0, 10)}</span> to <span className="font-semibold">{batch.substitute_info.end_date?.slice(0, 10)}</span>
          </p>
          {batch.substitute_info.reason && (
            <p className="text-xs text-amber-700 mt-1">Coverage Reason: {batch.substitute_info.reason}</p>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-lg font-bold text-slate-900">Enrolled Student Roster</h4>
            <p className="text-xs text-slate-500">Students assigned to this batch across colleges</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {students.length} Students
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <FaSpinner className="animate-spin text-orange-500 text-2xl" />
          </div>
        ) : students.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">College / Origin</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4">Allocated Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.enrollment_id || st.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>{st.student_name || "Student"}</div>
                      <div className="text-xs text-slate-500 font-normal">{st.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {st.college_name || "Direct Student"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{st.batch_timing || batch.batch_timing}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {st.allocated_at ? new Date(st.allocated_at).toLocaleDateString() : (st.enrolled_at ? new Date(st.enrolled_at).toLocaleDateString() : "N/A")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No students currently enrolled in this batch.
          </div>
        )}
      </div>
    </Panel>
  );
};

export const BatchTimingsPanel = ({ batches }) => (
  <Panel icon={<FaClock />} title="Batch Timings">
    {batches.length ? (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {batches.map((batch) => (
          <InfoBox
            key={batch.id}
            label={batch.batch_name}
            value={`${formatBatchTiming(batch.batch_timing)} | ${formatBatchDate(batch.start_date)}`}
          />
        ))}
      </div>
    ) : (
      <p className="text-slate-600">No batch timings found.</p>
    )}
  </Panel>
);

