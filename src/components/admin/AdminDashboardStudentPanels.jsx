// AdminDashboard wali file mein purane StudentAccountsPanel ko isse replace karein.
// Imports (useState, FaEye, FaSpinner, FaUserGraduate, EmptyState, Pagination,
// StatusBadge) aur fullName, Hero, Loading usi file mein pehle se hain.

export const StudentAccountsPanel = ({ studentsPage, loading, canManageOwnerFields = false, onPageChange, onOpenStudent }) => {
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();

  // admin, mentor aur college accounts ko list se hatao
  const students = (studentsPage.data || []).filter(
    (user) => !user.role || String(user.role).toUpperCase() === "STUDENT"
  );
  const visible = students.filter((s) =>
    [fullName(s), s.email, s.student_profile?.college, s.student_profile?.course_interest]
      .filter(Boolean).join(" ").toLowerCase().includes(term)
  );

  // header aur har row same columns use karte hain, isliye alignment nahi bigadta
  const columns = canManageOwnerFields
    ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_80px_100px_90px]"
    : "lg:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_100px_90px]";

  const Cell = ({ label, children }) => (
    <div className="flex min-w-0 justify-between gap-3 lg:block">
      <span className="text-slate-400 lg:hidden">{label}</span>
      <span className="block truncate text-slate-700">{children}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <Hero icon={FaUserGraduate} title="Student Accounts" text="Includes learners who have not enrolled in a course yet." count={students.length} countLabel="On this page" />

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search name, email, college or course"
        aria-label="Search students"
        className="h-11 w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
      />

      {loading ? (
        <Loading text="Loading student accounts..." />
      ) : !visible.length ? (
        <EmptyState text={search ? "No student accounts match your search." : "No registered student accounts found."} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm">
          <div className={`hidden gap-4 bg-slate-900 px-5 py-3 font-semibold text-white lg:grid ${columns}`}>
            <span>Student</span>
            <span>College</span>
            <span>Course interest</span>
            {canManageOwnerFields && <><span>Source</span><span>Discount</span></>}
            <span>Status</span>
            <span className="text-right">Action</span>
          </div>

          <ul className="divide-y divide-slate-100">
            {visible.map((s) => {
              const name = fullName(s) || "Unnamed Student";
              const profile = s.student_profile || {};
              return (
                <li key={s.id} className={`grid gap-3 px-5 py-4 hover:bg-orange-50 lg:items-center lg:gap-4 lg:py-3 ${columns}`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 font-black text-orange-400">
                      {name[0].toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900" title={name}>{name}</p>
                      <p className="truncate text-xs text-slate-500" title={s.email}>{s.email}</p>
                    </div>
                  </div>
                  <Cell label="College">{profile.college || "Not added"}</Cell>
                  <Cell label="Course interest">{profile.course_interest || "Not selected"}</Cell>
                  {canManageOwnerFields && <>
                    <Cell label="Source">{profile.lead_source || "Not assigned"}</Cell>
                    <Cell label="Discount">{Number(profile.discount_percentage) || 0}%</Cell>
                  </>}
                  <div><StatusBadge status={s.is_active === false ? "INACTIVE" : "ACTIVE"} /></div>
                  <button
                    type="button"
                    onClick={() => onOpenStudent(s)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-orange-500 hover:text-slate-900 lg:justify-self-end"
                  >
                    <FaEye /> View
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!loading && <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={onPageChange} />}
    </div>
  );
};