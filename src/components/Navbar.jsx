import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { HiMenuAlt3, HiX } from "react-icons/hi";
import {
  FaArrowRight,
  FaHome,
  FaBookOpen,
  FaGraduationCap,
  FaInfoCircle,
  FaBriefcase,
  FaFileAlt,
  FaEnvelope,
  FaSignOutAlt,
  FaUserGraduate,
  FaBuilding,
  FaSignInAlt,
  FaChartBar,
  FaChevronDown,
} from "react-icons/fa";
import useStore from "../store/useStore";
import { logoutUser } from "../service/authService";

// Shared button styles
const primaryBtn =
  "items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold whitespace-nowrap shadow-md shadow-orange-500/35 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-500/45";
const itemClass =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-orange-50 hover:text-orange-600";

const AccountMenu = ({ auth, dashboardPath }) => {
  const [show, setShow] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  const user = auth?.user;
  const name = user?.name || user?.fullName || user?.email || "My Account";
  const roleName = user?.role ? user.role.toLowerCase() : "";

  // Close on route change
  useEffect(() => setShow(false), [pathname]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!show) return;
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setShow(false);
    };
    const onKey = (e) => e.key === "Escape" && setShow(false);
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [show]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setShow((v) => !v)}
        aria-expanded={show}
        aria-label="Account menu"
        className={`flex items-center gap-2 rounded-full border p-1 sm:pr-3 transition ${
          show
            ? "border-orange-400 bg-orange-50 ring-4 ring-orange-100"
            : "border-slate-200 bg-white hover:border-orange-300 hover:shadow-md"
        }`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-sm font-black uppercase text-white">
          {auth ? name.charAt(0) : <FaUserGraduate />}
        </span>
        <span className="hidden sm:block max-w-[110px] truncate text-sm font-bold text-slate-800">
          {auth ? name.split(" ")[0] : "Account"}
        </span>
        <FaChevronDown
          className={`hidden sm:block text-[10px] text-slate-400 transition-transform ${show ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`absolute right-0 top-full mt-4 w-64 origin-top-right rounded-2xl border border-orange-100 bg-white p-2 shadow-2xl shadow-orange-900/15 transition-all duration-200 ${
          show ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0"
        }`}
      >
        {auth ? (
          <>
            <div className="mb-1 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 px-3 py-3">
              <p className="truncate text-sm font-extrabold text-slate-900">{name}</p>
              {roleName && (
                <p className="text-xs font-semibold capitalize text-orange-600">{roleName}</p>
              )}
            </div>
            <NavLink to={dashboardPath} onClick={() => setShow(false)} className={itemClass}>
              <FaChartBar className="text-orange-500" /> Dashboard
            </NavLink>
            <div className="my-1 border-t border-slate-100" />
            <button
              onClick={() => {
                setShow(false);
                logoutUser();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <FaSignOutAlt /> Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={() => setShow(false)} className={itemClass}>
              <FaSignInAlt className="text-orange-500" /> Login
            </NavLink>
            <NavLink to="/student-onboarding" onClick={() => setShow(false)} className={itemClass}>
              <FaUserGraduate className="text-orange-500" /> Register as Student
            </NavLink>
            <NavLink to="/college-onboarding" onClick={() => setShow(false)} className={itemClass}>
              <FaBuilding className="text-orange-500" /> Register as College
            </NavLink>
          </>
        )}
      </div>
    </div>
  );
};

const Navbar = () => {
  const { auth } = useStore();
  const [open, setOpen] = useState(false);
  const [scroll, setScroll] = useState(false);
  const [progress, setProgress] = useState(0);

  const role = auth?.user?.role;
  const dashboardPath =
    role === "SUPERADMIN" || role === "ADMIN"
      ? "/admin-dashboard"
      : role === "COLLEGE"
      ? "/college-dashboard"
      : "/dashboard";

  // Track window scroll
  useEffect(() => {
    const handleScroll = () => {
      setScroll(window.scrollY > 30);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(window.scrollY / max, 1) * 100 : 0);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock background scroll when drawer is open & handle Escape key
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "auto";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [open]);

  // Automatically close mobile menu on screen resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Navigation Items
  const menu = [
    { name: "Home", path: "/", icon: <FaHome /> },
    { name: "Courses", path: "/courses", icon: <FaBookOpen /> },
    { name: "Enroll", path: "/enroll", icon: <FaGraduationCap /> },
    { name: "About", path: "/about", icon: <FaInfoCircle /> },
    { name: "Career", path: "/career", icon: <FaBriefcase /> },
    { name: "Program Details", path: "/program-details", icon: <FaFileAlt /> },
    { name: "Contact", path: "/contact", icon: <FaEnvelope /> },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-50 px-2 sm:px-4 transition-all duration-300 ${
          scroll ? "pt-1.5" : "pt-2 sm:pt-3"
        }`}
      >
        <div
          className={`relative max-w-7xl mx-auto px-3 sm:px-5 flex items-center justify-between gap-3 rounded-2xl lg:rounded-full border backdrop-blur-xl transition-all duration-300 ${
            scroll
              ? "bg-white/95 border-orange-200/80 py-1.5 sm:py-2 shadow-xl shadow-orange-900/10"
              : "bg-white/85 border-white py-2 sm:py-2.5 shadow-lg shadow-orange-900/5"
          }`}
        >
          {/* Scroll progress */}
          <span className="pointer-events-none absolute inset-x-8 bottom-0 h-[2px] overflow-hidden rounded-full">
            <span
              className="block h-full bg-gradient-to-r from-amber-400 to-orange-600"
              style={{ width: `${progress}%` }}
            />
          </span>

          {/* Brand */}
          <NavLink
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 sm:gap-3 group shrink-0"
          >
            <span className="rounded-full p-[2px] bg-gradient-to-tr from-orange-600 via-amber-400 to-orange-500 shadow-md shadow-orange-500/30 transition duration-300 group-hover:rotate-6 group-hover:scale-105 shrink-0">
              <img
                src="/images/companylogo.jpg"
                alt="First Track"
                className="block w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white object-cover"
              />
            </span>

            <div className="leading-tight">
              <div className="text-sm sm:text-base lg:text-lg font-black text-gray-900 tracking-tight flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
                <span className="leading-none sm:leading-tight">First Track</span>
                <span className="text-orange-500 text-xs sm:text-base lg:text-lg font-extrabold leading-none sm:leading-tight">
                  Skills Academy
                </span>
              </div>
              <p className="text-[10px] sm:text-xs font-semibold text-gray-500 hidden md:block mt-0.5">
                Learn • Grow • Succeed
              </p>
            </div>
          </NavLink>

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {menu.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative whitespace-nowrap rounded-full px-2.5 xl:px-3.5 py-2 text-xs xl:text-sm font-semibold transition-colors after:absolute after:inset-x-3.5 after:bottom-1 after:h-[2px] after:origin-left after:rounded-full after:bg-orange-500 after:transition-transform ${
                    isActive
                      ? "bg-orange-50 text-orange-600 after:scale-x-100"
                      : "text-slate-600 after:scale-x-0 hover:text-slate-900 hover:after:scale-x-100"
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Account dropdown + hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <AccountMenu auth={auth} dashboardPath={dashboardPath} />

            <button
              onClick={() => setOpen(!open)}
              aria-label={open ? "Close Navigation Menu" : "Open Navigation Menu"}
              aria-expanded={open}
              className="lg:hidden flex items-center justify-center h-10 w-10 rounded-full border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 transition text-xl shrink-0"
            >
              {open ? <HiX /> : <HiMenuAlt3 />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & tablet slide-over drawer */}
      <div
        className={`fixed inset-0 z-[999] transition-all duration-300 ${
          open ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"
        }`}
      >
        <div
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />

        <div
          className={`absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col rounded-l-3xl overflow-hidden bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Drawer header */}
          <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-5">
            <div className="flex items-center gap-3">
              <img
                src="/images/companylogo.jpg"
                alt="First Track"
                className="w-11 h-11 rounded-full border-2 border-white object-cover"
              />
              <div className="leading-tight">
                <h2 className="font-extrabold text-white text-sm">First Track</h2>
                <p className="text-orange-100 text-xs font-bold">Skills Academy</p>
              </div>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition text-xl"
              aria-label="Close navigation menu"
            >
              <HiX />
            </button>
          </div>

          {/* Drawer links */}
          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4 sm:p-5">
            {menu.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold shadow-md shadow-orange-500/30"
                      : "text-slate-700 hover:bg-orange-50 hover:text-orange-600"
                  }`
                }
              >
                <span className="text-base shrink-0 opacity-80">{item.icon}</span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>

          {/* Drawer bottom actions */}
          <div className="shrink-0 border-t border-orange-100 bg-slate-50/70 p-4 sm:p-5 space-y-3">
            {auth ? (
              <div className="space-y-2.5">
                <NavLink
                  to={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white py-3 text-sm font-bold shadow-sm transition"
                >
                  <FaChartBar />
                  <span>Go to Dashboard</span>
                </NavLink>

                <button
                  onClick={() => {
                    logoutUser();
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 py-2.5 text-xs font-bold transition"
                >
                  <FaSignOutAlt />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <NavLink
                  to="/student-onboarding"
                  onClick={() => setOpen(false)}
                  className={`w-full flex justify-center py-3 text-sm ${primaryBtn}`}
                >
                  <FaUserGraduate />
                  <span>Register as Student</span>
                  <FaArrowRight size={11} />
                </NavLink>

                <div className="grid grid-cols-2 gap-2">
                  <NavLink
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                  >
                    <FaSignInAlt className="text-[11px]" />
                    <span>Login</span>
                  </NavLink>
                  <NavLink
                    to="/college-onboarding"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-full border border-orange-200 bg-white py-2.5 text-xs font-bold text-orange-600 transition hover:bg-orange-50"
                  >
                    <FaBuilding className="text-[11px]" />
                    <span>College</span>
                  </NavLink>
                </div>
              </div>
            )}

            <div className="pt-2 text-center text-[11px] font-medium text-slate-400">
              First Track Skills Academy • {new Date().getFullYear()}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;