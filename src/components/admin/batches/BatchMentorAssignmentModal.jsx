import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaHistory, FaSpinner, FaTimes, FaUserCheck, FaUserTie } from "react-icons/fa";
import { getBatchSubstitutes, assignPrimaryMentor, assignSubstituteMentor, updateSubstituteStatus } from "../../../service/batchService";
import { StatusBadge } from "../shared/AdminDashboardWidgets";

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
