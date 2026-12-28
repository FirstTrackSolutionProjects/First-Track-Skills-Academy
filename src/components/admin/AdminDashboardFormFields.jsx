import { FaPaperPlane, FaSpinner } from "react-icons/fa";
export const FormHeader = ({ icon, title, text }) => (
  <div className="mb-6 flex items-center gap-4">
    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
      {icon}
    </div>
    <div>
      <h3 className="text-2xl font-bold">{title}</h3>
      <p className="text-slate-500">{text}</p>
    </div>
  </div>
);

export const FormField = ({ label, name, value, error, onChange, ...props }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = props.type === "password";
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <span className="relative block">
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          className={`h-11 w-full rounded-lg border bg-white px-4 pr-11 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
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
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <select
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      className={`h-11 rounded-lg border bg-white px-4 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
      {...props}
    >
      {children}
    </select>
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

export const TextAreaField = ({ label, name, value, error, onChange }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <textarea
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      rows={4}
      className={`rounded-lg border bg-white px-4 py-3 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
    />
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

export const SubmitButton = ({ loading, text }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-blue-600 px-5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60 md:w-fit"
  >
    {loading ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
    {loading ? "Submitting..." : text}
  </button>
);

