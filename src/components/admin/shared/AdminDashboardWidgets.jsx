import { FaCheck, FaEye, FaSearch, FaTimes } from "react-icons/fa";
import { getMentorProfileImage, getMentorRosterPhotoFallback } from "../../../utils/mentorProfileImage";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const tint = {
  amber: "bg-amber-100 text-amber-800", green: "bg-emerald-100 text-emerald-800", rose: "bg-rose-100 text-rose-800",
  blue: "bg-blue-100 text-blue-800", purple: "bg-purple-100 text-purple-800", slate: "bg-slate-100 text-slate-700",
};
const statusColors = {
  PENDING: tint.amber, APPROVED: tint.green, REJECTED: tint.rose, ENROLLED: tint.blue, APPLIED: tint.purple,
  SUCCESS: tint.green, FAILED: tint.rose, IN_PROGRESS: tint.amber, COMPLETED: tint.green,
  CANCELLED: tint.rose, ACTIVE: tint.green, INACTIVE: tint.slate,
};
const tones = {
  orange: ["bg-orange-500", "text-slate-900"], blue: ["bg-slate-900", "text-white"], green: ["bg-emerald-500", "text-white"],
  amber: ["bg-amber-400", "text-slate-900"], rose: ["bg-rose-500", "text-white"],
};
const inputClass = "h-12 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 text-slate-900 outline-none focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100";

export const MiniMetric = ({ label, value, tone = "orange" }) => {
  const [bg, text] = tones[tone] || tones.orange;
  return (
    <div className={`rounded-3xl p-6 shadow-lg ${bg} ${text}`}>
      <p className="text-sm font-bold">{label}</p>
      <p className="mt-2 text-4xl font-black">{value ?? "—"}</p>
    </div>
  );
};

export const MetricCard = ({ label, value, icon, tone = "orange" }) => {
  const [bg, text] = tones[tone] || tones.orange;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white p-6 shadow-lg transition hover:-translate-y-1 hover:shadow-2xl">
      <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${bg}`} />
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-5xl font-black text-slate-900">{value ?? "—"}</p>
        </div>
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl ${bg} ${text}`}>{icon}</div>
      </div>
    </div>
  );
};

const ViewButton = ({ onClick }) => (
  <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500 hover:text-slate-900">
    <FaEye /> View
  </button>
);

const CollegeMark = ({ name, size }) => (
  <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-2xl bg-orange-500 font-black text-slate-900 ${size}`}>
    {(name || "C").split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")}
  </span>
);

export const CollegeList = ({ colleges, updatingId, onOpen, onStatus, emptyText }) =>
  colleges.length ? (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
      {colleges.map((college) => (
        <li key={college.id} className="flex flex-col gap-4 p-4 transition hover:bg-orange-50/50 lg:flex-row lg:items-center">
          <button type="button" onClick={() => onOpen(college)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
            <CollegeMark name={college.college_name} size="h-14 w-14 text-lg" />
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-slate-900">{college.college_name}</span>
                <StatusBadge status={college.status} />
              </span>
              <span className="block text-sm text-slate-600">{[college.city, college.state].filter(Boolean).join(", ") || "Location not added"}</span>
              <span className="block truncate text-sm text-slate-500">{college.user?.email || "No email found"}</span>
            </span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <ViewButton onClick={() => onOpen(college)} />
            <ActionButtons college={college} updatingId={updatingId} onStatus={onStatus} />
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState text={emptyText} />
  );

const collegeTabs = [
  ["All Colleges", "All", null, "Every registered college partner."],
  ["Pending", "Pending", "PENDING", "New requests waiting for your decision."],
  ["Approved", "Approved", "APPROVED", "Colleges that currently have access."],
  ["Rejected", "Rejected", "REJECTED", "Requests that were turned down."],
];
const emptyMessages = {
  PENDING: ["No requests waiting", "New college registrations will appear here."],
  APPROVED: ["No approved colleges yet", "Approve a pending request to see it here."],
  REJECTED: ["No rejected colleges", "Colleges you reject will appear here."],
};

export const CollegePage = ({ activeMenu, allColleges, colleges, search, onSearch, onTab, updatingId, onOpen, onStatus }) => {
  const menu = activeMenu === "College Verification" ? "Pending" : activeMenu;
  const [, , status, subtitle] = collegeTabs.find(([key]) => key === menu) || collegeTabs[0];
  const [emptyTitle, emptyHint] = search.trim()
    ? ["No match found", "Try a different name, city or email."]
    : emptyMessages[status] || ["No colleges yet", "Registered colleges will appear here."];

  return (
    <div className="space-y-5">
      <header className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
        <h3 className="text-3xl font-black">Colleges</h3>
        <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="College status" className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1">
          {collegeTabs.map(([key, label, value]) => (
            <button key={key} type="button" aria-current={menu === key ? "page" : undefined} onClick={() => onTab(key)} className={`rounded-xl px-4 py-2 text-sm font-bold ${menu === key ? "bg-orange-500 text-slate-900" : "text-slate-600 hover:bg-slate-100"}`}>
              {label} <span className="ml-1 tabular-nums opacity-70">{value ? allColleges.filter((college) => college.status === value).length : allColleges.length}</span>
            </button>
          ))}
        </nav>
        <SearchBox value={search} onChange={onSearch} placeholder="Search colleges" />
      </div>

      {colleges.length ? (
        <div className="rounded-2xl bg-white">
          <CollegeList colleges={colleges} updatingId={updatingId} onOpen={onOpen} onStatus={onStatus} />
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-extrabold text-slate-900">{emptyTitle}</p>
          <p className="mt-1 text-sm text-slate-500">{emptyHint}</p>
        </div>
      )}
    </div>
  );
};

export const ActionButtons = ({ college, updatingId, onStatus }) => (
  <div className="flex flex-wrap gap-3">
    {college.status !== "APPROVED" && (
      <button type="button" onClick={() => onStatus(college.id, "APPROVED")} disabled={updatingId === college.id} className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
        <FaCheck /> Approve
      </button>
    )}
    {college.status !== "REJECTED" && (
      <button type="button" onClick={() => onStatus(college.id, "REJECTED")} disabled={updatingId === college.id} className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
        <FaTimes /> Reject
      </button>
    )}
  </div>
);

const DetailLine = ({ label, value, href }) => (
  <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
    <dt className="text-sm text-slate-500">{label}</dt>
    <dd className={`break-words text-sm font-bold ${value ? "text-slate-900" : "text-slate-400"}`}>
      {value && href ? <a href={href} className="text-orange-700 hover:underline">{value}</a> : value || "Not added"}
    </dd>
  </div>
);

export const CollegeDetails = ({ college, updatingId, onBack, onStatus }) => (
  <div className="space-y-4">
    <button type="button" onClick={onBack} className="text-sm font-bold text-orange-700 hover:underline">← Back to colleges</button>

    <header className="flex flex-col gap-5 rounded-3xl bg-slate-900 p-6 text-white sm:p-8 md:flex-row md:items-center">
      <CollegeMark name={college.college_name} size="h-20 w-20 text-2xl" />
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-3xl font-black">{college.college_name}</h3>
        <p className="mt-1 text-slate-300">{[college.city, college.state].filter(Boolean).join(", ") || "Location not added"}</p>
        <div className="mt-3"><StatusBadge status={college.status} /></div>
      </div>
      <ActionButtons college={college} updatingId={updatingId} onStatus={onStatus} />
    </header>

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h4 className="text-lg font-extrabold text-slate-900">Contact</h4>
        <dl className="mt-2 divide-y divide-slate-100">
          <DetailLine label="Email" value={college.user?.email} href={`mailto:${college.user?.email}`} />
          <DetailLine label="Phone" value={college.phone} href={`tel:${college.phone}`} />
        </dl>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h4 className="text-lg font-extrabold text-slate-900">Location</h4>
        <dl className="mt-2 divide-y divide-slate-100">
          <DetailLine label="Address" value={college.address} />
          <DetailLine label="City" value={college.city} />
          <DetailLine label="State" value={college.state} />
        </dl>
      </section>
    </div>
  </div>
);

// Saari tables ka ek hi design
const DataTable = ({ columns, rows, rowKey, onOpen, emptyText }) =>
  rows.length ? (
    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-900 text-white">
          <tr>
            {columns.map(([title]) => <th key={title} className="whitespace-nowrap px-4 py-4 font-bold">{title}</th>)}
            <th className="px-4 py-4 text-right font-bold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={rowKey(row)} onClick={() => onOpen?.(row)} className="cursor-pointer transition hover:bg-orange-50">
              {columns.map(([title, render]) => <td key={title} className="px-4 py-4 text-slate-700">{render(row)}</td>)}
              <td className="px-4 py-4 text-right"><ViewButton onClick={() => onOpen?.(row)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text={emptyText} />
  );

const strong = (text) => <span className="font-bold text-slate-900">{text}</span>;

const Avatar = ({ user }) => {
  const image = getMentorProfileImage(user);
  const fallbackImage = getMentorRosterPhotoFallback(user);
  return image ? (
    <img src={image} alt="" onError={(event) => {
      if (fallbackImage && event.currentTarget.getAttribute("src") !== fallbackImage) event.currentTarget.src = fallbackImage;
    }} className="h-11 w-11 rounded-full border-2 border-orange-500 object-cover" />
  ) : (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-black text-orange-400">
      {(fullName(user) || "U").split(/\s+/).map((part) => part[0]).join("").slice(0, 2)}
    </span>
  );
};

export const UserTable = ({ users, emptyText = "No admin users found.", onOpenUser }) => (
  <DataTable
    rows={users}
    rowKey={(user) => user.id}
    onOpen={onOpenUser}
    emptyText={emptyText}
    columns={[
      ["Name", (user) => (
        <span className="inline-flex items-center gap-3">
          <Avatar user={user} />
          <span>
            <span className="block font-bold text-slate-900">{fullName(user) || "Unnamed User"}</span>
            {user.mentor_profile?.designation && <span className="block text-xs text-slate-500">{user.mentor_profile.designation}</span>}
          </span>
        </span>
      )],
      ["Email", (user) => (user.role === "MENTOR" && user.email?.startsWith("mentor-roster-") ? "Email not added" : user.email)],
      ["Role", (user) => <StatusBadge status={user.role} />],
      ["Account status", (user) => <StatusBadge status={user.is_active === false ? "INACTIVE" : "ACTIVE"} />],
    ]}
  />
);

export const StudentMiniTable = ({ students, onOpenStudent }) => (
  <DataTable
    rows={students}
    rowKey={(s) => `${s.id}-${s.batch_timing}-${s.joined_at}`}
    onOpen={onOpenStudent}
    emptyText="No students enrolled in this course."
    columns={[
      ["Student", (s) => strong(fullName(s) || "Unnamed Student")],
      ["Email", (s) => s.email],
      ["Batch", (s) => s.batch_timing],
      ["Status", (s) => <StatusBadge status={s.enrollment_status} />],
    ]}
  />
);

export const StudentEnrollmentTable = ({ students, onOpenStudent }) => (
  <DataTable
    rows={students}
    rowKey={(s) => s.enrollment_id}
    onOpen={onOpenStudent}
    emptyText="No course enrollments match these filters. Registered student logins are under Student Accounts."
    columns={[
      ["Student", (s) => strong(s.student_name || "Unnamed Student")],
      ["Email", (s) => s.email],
      ["College", (s) => s.college_name],
      ["Course", (s) => s.course_title],
      ["Batch", (s) => s.batch_timing],
      ["Status", (s) => <StatusBadge status={s.enrollment_status} />],
      ["Joined", (s) => (s.joined_at ? new Date(s.joined_at).toLocaleDateString() : "N/A")],
    ]}
  />
);

export const Pagination = ({ page, totalPages, onPageChange }) => (
  <div className="mt-6 flex items-center justify-end gap-3">
    <button type="button" onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page <= 1} className="rounded-full border-2 border-slate-200 px-5 py-2 font-bold text-slate-700 hover:border-orange-500 disabled:opacity-40">Prev</button>
    <span className="text-sm font-bold text-slate-500">Page {page} of {Math.max(1, totalPages)}</span>
    <button type="button" onClick={() => onPageChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className="rounded-full bg-slate-900 px-5 py-2.5 font-bold text-white disabled:opacity-40">Next</button>
  </div>
);

export const TextInput = ({ label, value, onChange, placeholder }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-700">{label}</span>
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
  </label>
);

export const SelectInput = ({ label, value, onChange, children }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-700">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>{children}</select>
  </label>
);

export const SearchBox = ({ value, onChange, placeholder = "Search" }) => (
  <div className="relative w-full lg:w-80">
    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${inputClass} pl-11`} />
  </div>
);

export const StatusBadge = ({ status }) => (
  <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${statusColors[status] || tint.slate}`}>{status}</span>
);

export const InfoBox = ({ label, value }) => (
  <div className="rounded-2xl border-l-4 border-orange-500 bg-slate-50 p-5">
    <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
    <p className="mt-2 break-words text-lg font-bold text-slate-900">{value}</p>
  </div>
);

export const EmptyState = ({ text }) => (
  <div className="rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50 p-10 text-center font-bold text-slate-600">{text}</div>
);

export const Panel = ({ children }) => (
  <section className="rounded-3xl bg-white p-4 shadow-lg sm:p-6 lg:p-8">{children}</section>
);
