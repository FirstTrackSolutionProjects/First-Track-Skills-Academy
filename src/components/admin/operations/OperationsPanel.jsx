import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaSpinner, FaSyncAlt } from "react-icons/fa";
import { getOperationsOverview, getAdminAuditLogs, getDeletedRecords, permanentlyDeleteRecord, retryFailedNotifications } from "../../../service/adminService";
import { updateUserStatus } from "../../../service/userService";
import { updateCourseStatus } from "../../../service/courseService";
import { updateBatchStatus } from "../../../service/batchService";
import { Panel } from "../shared/AdminDashboardWidgets";
export const OperationsPanel = ({ isSuperadmin = false }) => {
  const [overview, setOverview] = useState(null);
  const [logs, setLogs] = useState([]);
  const [deleted, setDeleted] = useState({ users: [], courses: [], batches: [] });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [tab, setTab] = useState("users");

  const fetchAll = () => Promise.all([getOperationsOverview(), getAdminAuditLogs({ page: 1, limit: 25 }), getDeletedRecords()]);
  const apply = ([ops, audit, records]) => {
    setOverview(ops);
    setLogs(audit.items || []);
    setDeleted(records || { users: [], courses: [], batches: [] });
  };
  const fail = (error, fallback) => toast.error(error.response?.data?.message || error.message || fallback);

  const load = async () => {
    setLoading(true);
    try { apply(await fetchAll()); }
    catch (error) { fail(error, "Could not load operations overview"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    fetchAll()
      .then((data) => { if (active) apply(data); })
      .catch((error) => { if (active) fail(error, "Could not load operations overview"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const retryEmails = async () => {
    setWorking(true);
    try { const result = await retryFailedNotifications(); toast.success(`Retried ${result.requeued || 0} failed notification(s)`); await load(); }
    catch (error) { fail(error, "Could not retry emails"); }
    finally { setWorking(false); }
  };

  const nameOf = (record) => record.first_name ? `${record.first_name} ${record.last_name || ""}`.trim() : record.title || record.batch_name || `ID ${record.id}`;

  const restore = async (type, record) => {
    const label = nameOf(record);
    if (!window.confirm(`Restore ${label}?`)) return;
    setWorking(true);
    try {
      if (type === "users") await updateUserStatus(record.id, { is_deleted: false, is_active: true });
      else if (type === "courses") await updateCourseStatus(record.id, { is_deleted: false, is_active: true });
      else await updateBatchStatus(record.id, { is_deleted: false, status: "ACTIVE" });
      toast.success(`${label} restored`);
      await load();
    } catch (error) { fail(error, "Could not restore record"); }
    finally { setWorking(false); }
  };

  const permanentlyDelete = async (type, record) => {
    const label = nameOf(record);
    if (!window.confirm(`Permanently delete ${label}? This cannot be undone. Any related data allowed by the database may also be removed.`)) return;
    setWorking(true);
    try {
      await permanentlyDeleteRecord(type, record.id);
      toast.success(`${label} permanently deleted`);
      await load();
    } catch (error) { fail(error, "Could not permanently delete record"); }
    finally { setWorking(false); }
  };

  if (loading && !overview) return <Panel><div className="flex items-center gap-2 text-slate-500"><FaSpinner className="animate-spin" />Loading operations health…</div></Panel>;

  const metrics = overview?.metrics || {};
  const queueKeys = ["pending_payments", "failed_payments", "pending_emails", "failed_emails"];
  const others = Object.entries(metrics).filter(([key]) => !queueKeys.includes(key));
  const card = "rounded-2xl border border-slate-200 bg-white";
  const records = deleted[tab] || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl bg-slate-900 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-white">Operations health</h3>
              <p className="mt-1 text-sm text-slate-400">Payment and email delivery queues</p>
            </div>
            <button type="button" onClick={load} disabled={loading} className="flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-50">
              <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          <div className="mt-4 divide-y divide-white/10">
            {["payments", "emails"].map((queue) => {
              const pending = metrics[`pending_${queue}`] || 0;
              const failed = metrics[`failed_${queue}`] || 0;
              return (
                <div key={queue} className="flex items-center gap-4 py-5">
                  <span className={`h-2.5 w-2.5 rounded-full ${failed ? "bg-rose-500" : pending ? "bg-amber-400" : "bg-emerald-400"}`} />
                  <p className="flex-1 font-semibold capitalize text-white">{queue}</p>
                  {[["Pending", pending], ["Failed", failed]].map(([label, value]) => (
                    <div key={label} className="w-16 text-right">
                      <p className={`text-3xl font-semibold tabular-nums ${value ? "text-orange-400" : "text-slate-500"}`}>{value}</p>
                      <p className="text-xs text-slate-400">{label}</p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <button type="button" disabled={working || !(metrics.failed_emails || metrics.pending_emails)} onClick={retryEmails} className="mt-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500">
            Process / retry email queue
          </button>
        </div>

        <dl className={`${card} flex flex-col justify-center divide-y divide-slate-100 px-6`}>
          {others.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between py-6">
              <dt className="text-sm font-medium capitalize text-slate-500">{key.replaceAll("_", " ")}</dt>
              <dd className="text-3xl font-semibold tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="space-y-2">
        {overview?.alerts?.length ? overview.alerts.map((alert) => (
          <p key={alert.code} className={`rounded-xl border px-4 py-3 text-sm ${alert.severity === "high" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{alert.message}</p>
        )) : <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">No operational alerts right now.</p>}
      </div>

      <section className={`${card} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Recently removed</h3>
            <p className="text-sm text-slate-500">Restoring asks for confirmation first.</p>
          </div>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {["users", "courses", "batches"].map((key) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
                {key} {deleted[key]?.length || 0}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-4 max-h-96 divide-y divide-slate-100 overflow-y-auto">
          {!records.length && <li className="py-10 text-center text-sm text-slate-500">No removed {tab}.</li>}
          {records.map((record) => (
            <li key={record.id} className="flex items-center gap-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold uppercase text-slate-600">{nameOf(record)[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{nameOf(record)}</p>
                <p className="truncate text-sm text-slate-500">{record.email || record.role || record.category || `ID ${record.id}`}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" disabled={working} onClick={() => restore(tab, record)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50">Restore</button>
                {isSuperadmin && <button type="button" disabled={working} onClick={() => permanentlyDelete(tab, record)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-700 hover:border-rose-500 hover:bg-rose-50 disabled:opacity-50">Permanent delete</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} overflow-hidden`}>
        <h3 className="px-6 py-5 text-lg font-semibold text-slate-900">Admin audit trail</h3>
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr>{["When", "Actor", "Action", "Result", "IP"].map((head) => <th key={head} className="px-6 py-3 font-medium">{head}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!logs.length && <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-500">No admin changes have been recorded yet.</td></tr>}
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">{new Date(log.created_at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 font-medium text-slate-900">{log.actor_role} #{log.actor_user_id}</td>
                  <td className="px-6 py-3.5 text-slate-700">{log.action}</td>
                  <td className="px-6 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${log.response_status < 400 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{log.response_status}</span>
                  </td>
                  <td className="px-6 py-3.5 text-slate-500">{log.ip_address || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};


