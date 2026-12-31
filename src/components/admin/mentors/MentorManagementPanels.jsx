import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaSyncAlt } from "react-icons/fa";
import { getMentorUnavailability, addMentorUnavailability, removeMentorUnavailability } from "../../../service/mentorService";
import { PeopleDirectory } from "../shared/PeopleDirectory";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

export const MentorDataPanel = ({ mentors, onOpenMentor, onEditMentor, onToggleMentorStatus, onRemoveMentor, onSyncRoster }) => {
  const [syncing, setSyncing] = useState(false);
  const sync = async () => {
    setSyncing(true);
    try {
      await onSyncRoster();
      toast.success("Academy mentor profiles are ready. Review their status and assign active mentors to batches.");
    } catch (error) {
      toast.error(error.message || "Could not prepare the mentor roster");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <PeopleDirectory
      title="Mentors"
      subtitle="Profiles, contact details, expertise and account status."
      users={mentors}
      onOpen={onOpenMentor}
      onEdit={onEditMentor}
      onToggleStatus={onToggleMentorStatus}
      onRemove={onRemoveMentor}
      emptyText="No mentors yet. Sync the academy roster to add them."
      note="Newly synced profiles stay inactive until the owner enables them."
      action={
        <button type="button" onClick={sync} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
          <FaSyncAlt className={syncing ? "animate-spin" : ""} /> {syncing ? "Syncing…" : "Sync mentor roster"}
        </button>
      }
    />
  );
};

const mentorUserId = (mentor) => mentor?.user?.id || mentor?.user_id || mentor?.id;
const mentorDisplayName = (mentor) => fullName(mentor?.user || mentor) || mentor?.user?.email || mentor?.email || "Mentor";

export const MentorAvailabilityPanel = ({ mentors = [] }) => {
  const availableMentors = mentors.filter((mentor) => mentorUserId(mentor));
  const [mentorId, setMentorId] = useState("");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });
  const [loading, setLoading] = useState(false);
  const effectiveMentorId = mentorId || (availableMentors[0] ? String(mentorUserId(availableMentors[0])) : "");
  const selectedMentor = availableMentors.find((mentor) => String(mentorUserId(mentor)) === String(effectiveMentorId));

  const load = async () => {
    if (!effectiveMentorId) return;
    setLoading(true);
    try { setItems(await getMentorUnavailability(effectiveMentorId)); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load mentor leave dates"); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    if (!effectiveMentorId) return undefined;
    let active = true;
    getMentorUnavailability(effectiveMentorId)
      .then((data) => { if (active) setItems(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || "Could not load mentor leave dates"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [effectiveMentorId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.start_date || !form.end_date) return toast.error("Select a leave date range");
    setLoading(true);
    try {
      await addMentorUnavailability(effectiveMentorId, form);
      toast.success("Mentor leave dates saved. Conflicting live classes are blocked.");
      setForm({ start_date: "", end_date: "", reason: "" });
      await load();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not save mentor leave dates"); }
    finally { setLoading(false); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove leave dates ${item.start_date} to ${item.end_date}?`)) return;
    try { await removeMentorUnavailability(effectiveMentorId, item.id); toast.success("Leave record removed"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not remove leave record"); }
  };

  const dayCount = (from, to) => Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
  const niceDate = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const selectedDays = form.start_date && form.end_date && form.end_date >= form.start_date ? dayCount(form.start_date, form.end_date) : 0;
  const input = "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100";

  return (
    <div className="space-y-5">
      <header>
        <h3 className="text-xl font-bold text-slate-900">Mentor availability</h3>
        <p className="mt-1 text-sm text-slate-500">Record planned leave. Classes that overlap leave or another scheduled class are blocked.</p>
      </header>

      {!availableMentors.length ? (
        <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No mentor profiles are available yet.</p>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[18rem_1fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-3">
            <h4 className="px-2 py-2 text-sm font-extrabold text-slate-900">Choose a mentor</h4>
            <ul className="max-h-60 space-y-1 overflow-y-auto xl:max-h-[32rem]">
              {availableMentors.map((mentor) => {
                const id = String(mentorUserId(mentor));
                const selected = id === String(effectiveMentorId);
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={selected} disabled={loading} onClick={() => { setItems([]); setMentorId(id); }} className={`w-full rounded-xl px-3 py-3 text-left text-sm font-bold disabled:cursor-wait ${selected ? "bg-orange-500 text-slate-900" : "text-slate-700 hover:bg-slate-100"}`}>
                      {mentorDisplayName(mentor)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="space-y-5">
            <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <h4 className="text-lg font-extrabold text-slate-900">Add leave for {mentorDisplayName(selectedMentor)}</h4>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">First day
                  <input required type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className={input} />
                </label>
                <label className="text-sm font-semibold text-slate-700">Last day
                  <input required type="date" min={form.start_date || undefined} value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} className={input} />
                </label>
                <label className="text-sm font-semibold text-slate-700 md:col-span-2">Reason (optional)
                  <input maxLength={500} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="e.g. Family function, exam duty" className={input} />
                </label>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">{selectedDays ? `${selectedDays} ${selectedDays === 1 ? "day" : "days"} selected` : "Select both dates."}</p>
                <button disabled={loading} className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
                  {loading ? "Please wait…" : "Save leave"}
                </button>
              </div>
            </form>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <h4 className="text-lg font-extrabold text-slate-900">Recorded leave</h4>
              {loading && !items.length ? (
                <p className="mt-3 text-sm text-slate-500">Loading…</p>
              ) : items.length ? (
                <ul className="mt-2 divide-y divide-slate-100">
                  {items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-4 py-4">
                      <span className="w-20 rounded-xl bg-orange-50 py-2 text-center text-sm font-black text-orange-800">
                        {dayCount(item.start_date, item.end_date)} {dayCount(item.start_date, item.end_date) === 1 ? "day" : "days"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">{niceDate(item.start_date)} to {niceDate(item.end_date)}</p>
                        <p className="break-words text-sm text-slate-500">{item.reason || "No reason added"}</p>
                      </div>
                      <button type="button" onClick={() => remove(item)} className="rounded-xl px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50">Remove</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No leave recorded for {mentorDisplayName(selectedMentor)}.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

