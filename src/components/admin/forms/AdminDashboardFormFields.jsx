import { useState } from "react";
import { FaEye, FaEyeSlash, FaPaperPlane, FaSpinner } from "react-icons/fa";

export const FormHeader = ({ icon, title, text }) => (
  <div className="mb-6 flex items-center gap-4">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
      {icon}
    </div>
    <div>
      <h3 className="text-2xl font-black">{title}</h3>
      <p className="text-slate-500">{text}</p>
    </div>
  </div>
);

export const FormField = ({ label, name, value, error, onChange, ...props }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = props.type === "password";
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <span className="relative block">
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          className={`h-12 w-full rounded-xl border-2 bg-slate-50 outline-none focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100 px-4 pr-11 ${error ? "border-red-400" : "border-slate-100"}`}
          {...props}
          type={isPassword && visible ? "text" : props.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            title={visible ? "Hide password" : "Show password"}
          >
            {visible ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
          </button>
        )}
      </span>
      {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
    </label>
  );
};

export const SelectField = ({ label, name, value, error, onChange, children, ...props }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-700">{label}</span>
    <select
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      className={`h-12 rounded-xl border-2 bg-slate-50 outline-none focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100 px-4 ${error ? "border-red-400" : "border-slate-100"}`}
      {...props}
    >
      {children}
    </select>
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

export const TextAreaField = ({ label, name, value, error, onChange }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-700">{label}</span>
    <textarea
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      rows={4}
      className={`rounded-xl border-2 bg-slate-50 outline-none focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100 px-4 py-3 ${error ? "border-red-400" : "border-slate-100"}`}
    />
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

export const SubmitButton = ({ loading, text }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-orange-500 px-8 font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60 md:w-fit"
  >
    {loading ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
    {loading ? "Submitting..." : text}
  </button>
);