import { Link, useNavigate } from "react-router-dom";
import {
  FaBars, FaBookOpen, FaBuilding, FaCheck, FaChevronDown, FaClipboardList, FaCreditCard, FaExchangeAlt,
  FaExclamationTriangle, FaHome, FaHistory, FaLayerGroup, FaPlus, FaSignOutAlt, FaTimes, FaUserGraduate,
  FaUserShield, FaUsers, FaCalendarCheck, FaArrowLeft,
} from "react-icons/fa";

const item = (name, Icon, items) => ({ name, icon: <Icon />, items });
const section = (title, Icon, items) => ({ title, icon: <Icon />, items });

const menuSections = (role) => {
  const overview = section("Overview", FaHome, [item("Dashboard", FaHome)]);
  const operations = section("Operations", FaExclamationTriangle, [item("Operations", FaExclamationTriangle)]);
  const mentors = section("Mentors", FaUsers, [item("Mentor Data", FaUsers), item("Mentor Availability", FaCalendarCheck), item("Add Mentor", FaPlus)]);
  const courses = section("Courses", FaBookOpen, [item("Course Data", FaBookOpen), item("Add Course", FaPlus), item("Batch Data", FaLayerGroup), item("Add Batch", FaLayerGroup)]);
  const students = section("Students", FaUserGraduate, [item("Students", FaUsers), item("Student Accounts", FaUserGraduate), item("Student Leave Requests", FaCalendarCheck), item("Student Allocation", FaLayerGroup)]);
  const attendance = section("Attendance", FaCalendarCheck, [item("Mark Attendance", FaCalendarCheck), item("Attendance Sessions", FaHistory), item("Schedule Live Class", FaCalendarCheck)]);
  const payments = section("Payments", FaCreditCard, [item("Transactions", FaCreditCard), item("Referral Withdrawals", FaExchangeAlt)]);
  const account = section("Account", FaUserShield, [item("Profile", FaUserShield)]);

  if (role !== "SUPERADMIN") {
    const college = section("College", FaBuilding, [item("All Colleges", FaBuilding)]);
    return [overview, mentors, operations, courses, college, students, attendance, payments, account];
  }
  const admin = section("Admin", FaUserShield, [item("Admin Data", FaUserShield), item("Add Admin", FaPlus)]);
  const colleges = section("Colleges", FaBuilding, [
    item("College Names", FaBuilding),
    item("College Verification", FaClipboardList, [item("Pending", FaClipboardList), item("Approved", FaCheck), item("Rejected", FaTimes), item("All Colleges", FaBuilding)]),
  ]);
  return [overview, operations, admin, mentors, courses, colleges, students, attendance, payments, account];
};

const linkClass = "flex items-center justify-center rounded-lg bg-white/10 py-1.5 font-semibold text-slate-200 hover:bg-white/20";

export const AdminDashboardSidebar = ({ role, isSuperadmin, mobileMenuOpen, setMobileMenuOpen, activeMenu, openSections, setOpenSections, onMenuClick, onLogout }) => {
  const close = () => setMobileMenuOpen(false);
  const toggle = (title) => setOpenSections((prev) => ({
    ...(title === "College Verification" ? prev : {}),
    [title]: !prev[title],
  }));

  return (
    <>
      {mobileMenuOpen && <div className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden" onClick={close} />}
      <aside className={`fixed left-0 top-0 z-50 flex h-screen w-[260px] flex-col bg-slate-900 shadow-2xl transition-transform duration-300 lg:z-30 lg:w-[230px] lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="shrink-0 border-b border-white/10 p-3">
          <div className="mb-3 flex items-center justify-between">
            <Link to="/" onClick={close} className="flex items-center gap-2.5" title="Go to Website Homepage">
              <img src="/images/companylogo.jpg" alt="First Track" className="h-9 w-9 shrink-0 rounded-full border-2 border-orange-500 object-cover" />
              <div>
                <h1 className="text-sm font-black leading-tight text-white">First Track <span className="text-orange-500">Skills Academy</span></h1>
                <p className="text-[11px] text-slate-400">{isSuperadmin ? "Superadmin Panel" : "Admin Panel"}</p>
              </div>
            </Link>
            <button type="button" onClick={close} className="p-2 text-slate-400 hover:text-white lg:hidden" aria-label="Close menu"><FaTimes /></button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <Link to="/" onClick={close} className={linkClass}>Home</Link>
            <Link to="/courses" onClick={close} className={linkClass}>Courses</Link>
            <Link to="/career" onClick={close} className={linkClass}>Career</Link>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-3 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]">
          {menuSections(role).map((group) => (
            <SidebarSection key={group.title} section={group} activeMenu={activeMenu} openSections={openSections} onToggle={toggle} onMenuClick={onMenuClick} />
          ))}
        </nav>
        <div className="shrink-0 border-t border-white/10 p-2">
          <button type="button" onClick={() => { close(); onLogout(); }} className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-bold text-red-300 hover:bg-red-500 hover:text-white"><FaSignOutAlt /> Logout</button>
        </div>
      </aside>
    </>
  );
};

const BackButton = () => {
  const navigate = useNavigate();
  const goBack = () =>
    window.history.state?.idx > 0 ? navigate(-1) : navigate("/admin-dashboard/dashboard");

  return (
    <button type="button" onClick={goBack} aria-label="Go back" className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-700 hover:border-orange-500 hover:bg-orange-50">
      <FaArrowLeft /> <span className="hidden sm:inline">Back</span>
    </button>
  );
};

export const AdminDashboardHeader = ({ activeMenu, isSuperadmin, role, onOpenMenu, onLogout }) => (
  <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-md sm:px-5">
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onOpenMenu} aria-label="Open Navigation Menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-slate-900 lg:hidden"><FaBars /></button>
        {activeMenu !== "Dashboard" && <BackButton />}
        <div className="min-w-0">
          <h2 className="truncate text-xl font-black text-slate-900">{activeMenu}</h2>
          <p className="text-xs text-slate-500">{isSuperadmin ? "Superadmin Panel" : "Admin Panel"}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 sm:flex"><FaUserShield /> {role}</span>
        <button type="button" onClick={onLogout} aria-label="Logout" title="Logout" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"><FaSignOutAlt /></button>
      </div>
    </div>
  </header>
);

const menuButton = (active) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium ${active ? "bg-orange-500 font-bold text-slate-900" : "text-slate-300 hover:bg-white/10 hover:text-white"}`;

const SidebarSection = ({ section, activeMenu, openSections, onToggle, onMenuClick }) => {
  const renderItem = (entry) => (
    <button type="button" key={entry.name} onClick={() => onMenuClick(entry.name)} className={menuButton(activeMenu === entry.name)}>
      {entry.icon}{entry.name}
    </button>
  );
  const group = (key, icon, children) => (
    <div key={key}>
      <button type="button" onClick={() => onToggle(key)} aria-expanded={Boolean(openSections[key])} className={`${menuButton(false)} justify-between`}>
        <span className="flex items-center gap-3">{icon}{key}</span>
        <FaChevronDown className={`text-[10px] ${openSections[key] ? "rotate-180" : ""}`} />
      </button>
      {openSections[key] && <div className="ml-4 space-y-0.5 border-l border-white/10 pl-2">{children}</div>}
    </div>
  );

  if (section.items.length === 1 && !section.items[0].items) return renderItem(section.items[0]);

  return group(section.title, section.icon, section.items.map((entry) =>
    entry.items ? group(entry.name, entry.icon, entry.items.map(renderItem)) : renderItem(entry)
  ));
};