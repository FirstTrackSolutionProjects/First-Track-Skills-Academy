import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBars, FaBookOpen, FaBuilding, FaCheck, FaChevronDown, FaClipboardList, FaCreditCard, FaExchangeAlt,
  FaExclamationTriangle, FaHome, FaHistory, FaLayerGroup, FaPlus, FaSearch, FaSignOutAlt, FaTimes, FaUserGraduate,
  FaUserShield, FaUsers, FaCalendarCheck, FaArrowLeft, FaCertificate,
} from "react-icons/fa";

const item = (name, Icon, items) => ({ name, icon: <Icon />, items });
const section = (title, Icon, items) => ({ title, icon: <Icon />, items });

const menuSections = (role) => {
  const overview = section("Overview", FaHome, [item("Dashboard", FaHome)]);
  const operations = section("Operations", FaExclamationTriangle, [item("Operations", FaExclamationTriangle)]);
  const mentors = section("Mentors", FaUsers, [item("Mentor Data", FaUsers), item("Mentor Availability", FaCalendarCheck), item("Add Mentor", FaPlus)]);
  const courses = section("Courses", FaBookOpen, [item("Course Data", FaBookOpen), item("Add Course", FaPlus), item("Batch Data", FaLayerGroup), item("Add Batch", FaLayerGroup)]);
  const studentItems = [item("Student Accounts", FaUserGraduate), item("Student Enrollments", FaUsers), item("Student Leave Requests", FaCalendarCheck), item("Student Allocation", FaLayerGroup)];
  if (role === "SUPERADMIN") studentItems.push(item("Certificates", FaCertificate));
  const students = section("Students", FaUserGraduate, studentItems);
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

// Saare clickable pages ki flat list, search ke liye
const flatten = (entries, parent) =>
  entries.flatMap((e) => (e.items ? flatten(e.items, e.name) : [{ ...e, parent }]));

const containsActive = (entries, active) =>
  entries.some((e) => (e.items ? containsActive(e.items, active) : e.name === active));

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400";
const linkClass = `rounded-md py-1.5 text-center font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`;

export const AdminDashboardSidebar = ({ role, isSuperadmin, mobileMenuOpen, setMobileMenuOpen, activeMenu, openSections, setOpenSections, onMenuClick, onLogout }) => {
  const [query, setQuery] = useState("");
  const close = () => setMobileMenuOpen(false);
  const toggle = (title) => setOpenSections((prev) => ({
    ...(title === "College Verification" ? prev : {}),
    [title]: !prev[title],
  }));

  const sections = menuSections(role);
  const term = query.trim().toLowerCase();
  const results = term
    ? sections.flatMap((s) => flatten(s.items, s.title)).filter((e) => `${e.parent} ${e.name}`.toLowerCase().includes(term))
    : [];
  const pick = (name) => {
    setQuery("");
    onMenuClick(name);
  };

  return (
    <>
      {mobileMenuOpen && <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden" onClick={close} />}
      <aside className={`fixed left-0 top-0 z-50 flex h-dvh w-[264px] flex-col border-r border-white/10 bg-[#0d1428] shadow-2xl transition-transform duration-300 motion-reduce:transition-none lg:z-30 lg:w-[230px] lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="relative shrink-0 overflow-hidden px-3 pb-3 pt-4">
          {/* Running track ki lanes: "First Track" ka signature */}
          <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16">
            <div className="h-36 w-36 rounded-full border-2 border-orange-500/30 p-2">
              <div className="h-full w-full rounded-full border-2 border-orange-500/20 p-2">
                <div className="h-full w-full rounded-full border-2 border-orange-500/10" />
              </div>
            </div>
          </div>

          <div className="relative mb-4 flex items-center justify-between">
            <Link to="/" onClick={close} className={`flex items-center gap-2.5 rounded-lg ${focusRing}`} title="Go to Website Homepage">
              <img src="/images/companylogo.jpg" alt="First Track" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-orange-500 ring-offset-2 ring-offset-[#0d1428]" />
              <div>
                <h1 className="text-sm font-black leading-tight text-white">First Track <span className="block text-orange-500">Skills Academy</span></h1>
                <p className="text-[11px] text-slate-400">{isSuperadmin ? "Superadmin Panel" : "Admin Panel"}</p>
              </div>
            </Link>
            <button type="button" onClick={close} className="p-2 text-slate-400 hover:text-white lg:hidden" aria-label="Close menu"><FaTimes /></button>
          </div>

          <div className="relative grid grid-cols-3 gap-1 rounded-lg bg-black/30 p-1 text-xs">
            <Link to="/" onClick={close} className={linkClass}>Home</Link>
            <Link to="/courses" onClick={close} className={linkClass}>Courses</Link>
            <Link to="/career" onClick={close} className={linkClass}>Career</Link>
          </div>

          <label className="relative mt-2 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 focus-within:border-orange-500">
            <FaSearch className="text-xs text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) pick(results[0].name);
                if (e.key === "Escape") setQuery("");
              }}
              placeholder="Search menu"
              aria-label="Search menu"
              className="h-9 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto border-t border-white/10 px-2.5 py-3 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]">
          {term ? (
            results.length ? (
              results.map((e) => (
                <button type="button" key={`${e.parent}-${e.name}`} onClick={() => pick(e.name)} className={menuButton(activeMenu === e.name)}>
                  <IconTile active={activeMenu === e.name}>{e.icon}</IconTile>
                  <span>
                    <span className="block">{e.name}</span>
                    <span className="block text-[11px] font-normal opacity-60">{e.parent}</span>
                  </span>
                </button>
              ))
            ) : (
              <p className="px-3 py-4 text-sm text-slate-400">No page matches “{query}”. Try a shorter word.</p>
            )
          ) : (
            sections.map((group) => (
              <SidebarSection key={group.title} section={group} activeMenu={activeMenu} openSections={openSections} onToggle={toggle} onMenuClick={onMenuClick} />
            ))
          )}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-2.5">
          <button type="button" onClick={() => { close(); onLogout(); }} className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-400/20 bg-red-500/10 text-sm font-bold text-red-300 transition-colors hover:bg-red-500 hover:text-white ${focusRing}`}><FaSignOutAlt /> Logout</button>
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
  `group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm font-medium transition-colors ${focusRing} ${active ? "bg-gradient-to-r from-orange-500 to-orange-400 font-bold text-slate-950 shadow-lg shadow-orange-500/25" : "text-slate-300 hover:bg-white/[0.07] hover:text-white"}`;

const IconTile = ({ active, highlight, children }) => (
  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] transition-colors ${active ? "bg-slate-950 text-orange-400" : highlight ? "bg-orange-500/20 text-orange-400" : "bg-white/5 text-slate-400 group-hover:text-orange-400"}`}>
    {children}
  </span>
);

const SidebarSection = ({ section, activeMenu, openSections, onToggle, onMenuClick }) => {
  const renderItem = (entry) => {
    const active = activeMenu === entry.name;
    return (
      <button type="button" key={entry.name} onClick={() => onMenuClick(entry.name)} aria-current={active ? "page" : undefined} className={menuButton(active)}>
        <IconTile active={active}>{entry.icon}</IconTile>
        {entry.name}
      </button>
    );
  };

  const group = (key, icon, entries, children) => {
    const open = Boolean(openSections[key]);
    const highlight = containsActive(entries, activeMenu);
    return (
      <div key={key}>
        <button type="button" onClick={() => onToggle(key)} aria-expanded={open} className={`${menuButton(false)} ${highlight ? "!text-white" : ""}`}>
          <IconTile highlight={highlight}>{icon}</IconTile>
          <span className="flex-1">{key}</span>
          <FaChevronDown className={`text-[10px] text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
        <div className={`grid transition-all duration-200 motion-reduce:transition-none ${open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <div className="ml-[21px] mt-1 space-y-0.5 border-l-2 border-orange-500/30 pl-2">{children}</div>
          </div>
        </div>
      </div>
    );
  };

  if (section.items.length === 1 && !section.items[0].items) return renderItem(section.items[0]);

  return group(section.title, section.icon, section.items, section.items.map((entry) =>
    entry.items ? group(entry.name, entry.icon, entry.items, entry.items.map(renderItem)) : renderItem(entry)
  ));
};
