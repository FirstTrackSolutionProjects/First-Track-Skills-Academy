import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaSpinner, FaSignInAlt, FaEnvelope, FaLock, FaEye, FaEyeSlash,
  FaBookOpen, FaCalendarCheck, FaReceipt,
} from "react-icons/fa";
import { login } from "../service/authService";
import { storeActions } from "../store/useStore";
import { loginSchema } from "../validator/loginSchema";
import { mapZodIssuesToFieldErrors } from "../validator/validation";

const highlights = [
  [FaBookOpen, "Your courses and classes"],
  [FaCalendarCheck, "Attendance at a glance"],
  [FaReceipt, "Payments and invoices"],
];

const Field = ({ label, icon: Icon, error, children, ...props }) => (
  <div>
    <label htmlFor={props.name} className="text-sm font-bold text-slate-700">{label}</label>
    <div className="relative mt-2">
      <Icon aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        id={props.name}
        required
        aria-invalid={Boolean(error)}
        className={`w-full rounded-2xl border-2 bg-slate-50 py-4 pl-12 pr-12 text-slate-900 outline-none transition focus:bg-white focus:ring-4 ${
          error ? "border-red-400 focus:ring-red-100" : "border-slate-100 focus:border-orange-500 focus:ring-orange-100"
        }`}
        {...props}
      />
      {children}
    </div>
    {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
  </div>
);

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const requestedPath = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ""}`
    : "";
  const registerPath = requestedPath
    ? `/student-onboarding?returnTo=${encodeURIComponent(requestedPath)}`
    : "/student-onboarding";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const parsed = loginSchema.safeParse(form);

    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setLoading(true);
      const data = await login(parsed.data);
      storeActions.setAuth({
        user: data.user,
        token: data.tokens.access_token,
        refreshToken: data.tokens.refresh_token,
      });
      toast.success("Logged in successfully");
      const userRole = data.user?.role;
      if (userRole === "SUPERADMIN" || userRole === "ADMIN") {
        navigate("/admin-dashboard");
      } else if (userRole === "COLLEGE") {
        navigate("/college-dashboard");
      } else if (location.state?.from?.pathname) {
        navigate(`${location.state.from.pathname}${location.state.from.search || ""}`);
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF8F0] px-4 pb-12 pt-32">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl lg:grid-cols-2">
        {/* Brand panel */}
        <aside className="relative hidden overflow-hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-center">
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[28px] border-orange-500/80" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-28 h-72 w-72 rounded-full border-[28px] border-orange-500/30" />
          <div className="relative">
            <img src="/images/companylogo.jpg" alt="First Track" className="h-20 w-20 rounded-full border-2 border-orange-500 object-cover" />
            <h2 className="mt-8 text-4xl font-black leading-tight">
              First Track <span className="text-orange-500">Skills Academy</span>
            </h2>
            <p className="mt-3 text-slate-300">Learn • Grow • Succeed</p>
            <ul className="mt-10 space-y-4">
              {highlights.map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-4 font-semibold">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-orange-400"><Icon /></span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Login form */}
        <div className="p-7 sm:p-12">
          <img src="/images/companylogo.jpg" alt="" className="mb-5 h-14 w-14 rounded-full border-2 border-orange-500 object-cover lg:hidden" />
          <h1 className="text-3xl font-black text-slate-900 sm:text-4xl">Welcome back</h1>
          <p className="mt-2 text-slate-500">Log in to your Skills Academy account.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <Field label="Email" icon={FaEnvelope} error={fieldErrors.email} type="email" name="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} />
            <Field label="Password" icon={FaLock} error={fieldErrors.password} type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={handleChange}>
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-orange-600"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </Field>

            <div className="text-right">
              <Link to="/forgot-password" className="text-sm font-bold text-orange-600 hover:underline">Forgot Password?</Link>
            </div>

            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-3 rounded-full bg-orange-500 py-4 text-lg font-black text-slate-900 shadow-lg transition hover:bg-orange-400 disabled:opacity-60">
              {loading ? "Logging in..." : "Login"}
              {loading ? <FaSpinner className="animate-spin" /> : <FaSignInAlt />}
            </button>
          </form>
          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <p className="text-sm text-slate-600">New to First Track Skills Academy?</p>
            <Link
              to={registerPath}
              className="mt-3 inline-flex w-full items-center justify-center rounded-full border-2 border-orange-500 px-6 py-3 font-bold text-orange-700 transition hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
            >
              Register as a Student
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
