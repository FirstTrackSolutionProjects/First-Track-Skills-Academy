import { useState } from "react";
import { FaBan, FaCheckCircle, FaEdit, FaSearch, FaTrashAlt } from "react-icons/fa";
import { getMentorProfileImage, getMentorRosterPhotoFallback } from "../../../utils/mentorProfileImage";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;

const photoOf = (user) =>
  getMentorProfileImage(user) || user?.admin_profile?.profile_image || "";
const emailOf = (user) => (!user?.email || user.email.startsWith("mentor-roster-") ? "" : user.email);
const headlineOf = (user) =>
  user?.mentor_profile?.designation || user?.designation || [user?.mentor_profile?.subjects].flat().filter(Boolean).join(", ") || user?.admin_profile?.department || user?.department || "";

const Avatar = ({ user }) => {
  const [failed, setFailed] = useState(false);
  const photo = photoOf(user);
  const fallbackPhoto = getMentorRosterPhotoFallback(user);
  const initials = (fullName(user) || user?.email || "?").split(" ").filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  return photo && !failed ? (
    <img src={photo} alt="" onError={(event) => {
      if (fallbackPhoto && event.currentTarget.getAttribute("src") !== fallbackPhoto) {
        event.currentTarget.src = fallbackPhoto;
      } else {
        setFailed(true);
      }
    }} className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
  ) : (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-orange-400">{initials}</span>
  );
};

export const PeopleDirectory = ({ title, subtitle, users, onOpen, onEdit, onToggleStatus, onRemove, emptyText, action, note }) => {
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const activeCount = users.filter(isActiveMentor).length;
  const query = term.trim().toLowerCase();
  const visible = users.filter((user) =>
    (filter === "all" || isActiveMentor(user) === (filter === "active")) &&
    `${fullName(user)} ${emailOf(user)} ${headlineOf(user)}`.toLowerCase().includes(query));
  const tabs = [["all", "All", users.length], ["active", "Active", activeCount], ["inactive", "Inactive", users.length - activeCount]];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          {note && <p className="mt-1 text-sm text-slate-500">{note}</p>}
        </div>
        {action}
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 pt-3">
          <div className="flex gap-6">
            {tabs.map(([key, label, count]) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`-mb-px border-b-2 pb-3 pt-1 text-sm font-medium focus-visible:ring-2 focus-visible:ring-orange-500 ${filter === key ? "border-orange-500 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
                {label} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs tabular-nums text-slate-600">{count}</span>
              </button>
            ))}
          </div>
          <div className="relative mb-3 w-full sm:w-72">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
            <input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search name or email" aria-label={`Search ${title}`} className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
          </div>
        </div>

        {visible.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  {["Name", "Role", "Email", "Status"].map((head) => <th key={head} className="px-5 py-3 font-medium">{head}</th>)}
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((user) => {
                  const active = isActiveMentor(user);
                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={user} />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{fullName(user) || "Unnamed"}</p>
                            {headlineOf(user) && <p className="text-xs text-slate-500">{headlineOf(user)}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 capitalize text-slate-700">{String(user.role || "").toLowerCase()}</td>
                      <td className={`px-5 py-3 ${emailOf(user) ? "text-slate-700" : "italic text-slate-400"}`}>{emailOf(user) || "Not added"}</td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-2 text-slate-700">
                          <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-500" : "bg-slate-300"}`} />
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => onOpen(user)} className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:border-slate-900 hover:bg-slate-900 hover:text-white focus-visible:ring-2 focus-visible:ring-orange-500">
                            View profile
                          </button>
                          {onEdit && (
                            <button type="button" onClick={() => onEdit(user)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 font-semibold text-orange-800 hover:bg-orange-100 focus-visible:ring-2 focus-visible:ring-orange-500">
                              <FaEdit /> Edit
                            </button>
                          )}
                          {onToggleStatus && (
                            <button type="button" onClick={() => onToggleStatus(user)} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 font-semibold focus-visible:ring-2 focus-visible:ring-orange-500 ${active ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100" : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"}`}>
                              {active ? <FaBan /> : <FaCheckCircle />}{active ? "Disable" : "Enable"}
                            </button>
                          )}
                          {onRemove && (
                            <button type="button" onClick={() => onRemove(user)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 focus-visible:ring-2 focus-visible:ring-rose-500">
                              <FaTrashAlt /> Remove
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
          <p className="p-12 text-center text-sm text-slate-500">
            {users.length ? "No one matches this search or filter." : emptyText}
          </p>
        )}

        <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">Showing {visible.length} of {users.length}</p>
      </section>
    </div>
  );
};

