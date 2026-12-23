import React, { useRef, useState } from "react";
import {
  FaChalkboardTeacher,
  FaUserGraduate,
  FaHandshake,
  FaExternalLinkAlt,
} from "react-icons/fa";

const tracks = [
  {
    id: "instructor",
    icon: FaChalkboardTeacher,
    title: "Teach as an instructor",
    short: "Share your skills with learners",
    detail:
      "For working professionals and trainers who can explain real-world skills clearly and guide students through practice.",
    keep: ["Updated resume", "Subjects you can teach", "Teaching or industry experience"],
  },
  {
    id: "intern",
    icon: FaUserGraduate,
    title: "Join as an intern",
    short: "Learn by doing real work",
    detail:
      "For students and freshers who want hands-on experience and are ready to learn every day.",
    keep: ["Resume", "College and course details", "Projects or skills you have"],
  },
  {
    id: "partner",
    icon: FaHandshake,
    title: "Partner for training",
    short: "Upskill your team or college",
    detail:
      "For companies and colleges that want training programs for their employees or students.",
    keep: ["Organisation name", "Number of learners", "Skills you want covered"],
  },
];

// Yahan apni form API ka URL daalein
const SUBMIT_URL = "";
const OLD_FORM = "https://firsttracksolutiontechnologies.com/career";

const input =
  "mt-2 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100";

const Field = ({ label, className = "", ...props }) => (
  <label className={`block font-bold text-sm ${className}`}>
    {label}
    <input required className={input} {...props} />
  </label>
);

const ApplicationForm = ({ role, roles, onRoleChange }) => {
  const [status, setStatus] = useState("idle");
  const [file, setFile] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!SUBMIT_URL) return setStatus("error");
    setStatus("sending");
    try {
      const res = await fetch(SUBMIT_URL, { method: "POST", body: new FormData(form) });
      if (!res.ok) throw new Error("Request failed");
      form.reset();
      setFile("");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="grid overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-3">
      <aside className="bg-slate-900 p-8 sm:p-10 text-white">
        <h2 className="text-3xl font-black">Apply to First Track</h2>
        <p className="mt-4 text-slate-300">
          Fill in your details and attach your resume.
        </p>
        <div aria-hidden="true" className="mt-10 space-y-3">
          <div className="h-3 w-full rounded-full bg-orange-500" />
          <div className="h-3 w-4/5 rounded-full bg-orange-500/70" />
          <div className="h-3 w-3/5 rounded-full bg-orange-500/40" />
        </div>
      </aside>

      <form onSubmit={handleSubmit} className="grid gap-5 p-6 sm:grid-cols-2 sm:p-10 lg:col-span-2">
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-bold">Applying for</legend>
          <div className="flex flex-wrap gap-3">
            {roles.map((r) => (
              <label key={r.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value={r.id}
                  checked={role === r.id}
                  onChange={() => onRoleChange(r)}
                  className="peer sr-only"
                />
                <span className="block rounded-full border-2 border-slate-200 px-5 py-2 text-sm font-bold peer-checked:border-orange-500 peer-checked:bg-orange-500 peer-focus-visible:ring-4 peer-focus-visible:ring-orange-200">
                  {r.title}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="First name" name="firstName" autoComplete="given-name" />
        <Field label="Last name" name="lastName" autoComplete="family-name" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" pattern="[0-9+ ]{10,15}" />

        <label className="block text-sm font-bold sm:col-span-2">
          About you
          <textarea name="message" rows="4" className={input} />
        </label>

        <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50 p-6 text-center font-bold sm:col-span-2 focus-within:ring-4 focus-within:ring-orange-200">
          {file || "Choose your resume (PDF or Word)"}
          <input
            type="file"
            name="resume"
            accept=".pdf,.doc,.docx"
            required
            onChange={(e) => setFile(e.target.files[0]?.name || "")}
            className="sr-only"
          />
        </label>

        <button
          disabled={status === "sending"}
          className="rounded-full bg-orange-500 py-4 font-black text-slate-900 shadow-lg transition hover:bg-orange-400 disabled:opacity-60 sm:col-span-2"
        >
          {status === "sending" ? "Sending application…" : "Send application"}
        </button>

        <p role="status" className="text-center font-bold sm:col-span-2">
          {status === "sent" && "Application sent."}
          {status === "error" && (
            <>
              Application was not sent.{" "}
              <a href={OLD_FORM} target="_blank" rel="noopener noreferrer" className="text-orange-700 underline">
                Apply using this form instead
              </a>
            </>
          )}
        </p>
      </form>
    </div>
  );
};

// Har link ko ek baar click karke URL verify karein
const SITE = "https://firsttracksolutiontechnologies.com";
const linkGroups = [
  { title: "Company", links: [["Home", "/"], ["About", "/about"], ["Contact us", "/contact"]] },
  { title: "What we do", links: [["Services", "/services"], ["Consulting", "/consulting"], ["Fintech", "/fintech"]] },
  { title: "Work with us", links: [["Partner", "/partner"], ["Career", "/career"], ["Employee login", "/login"]] },
];

const Career = () => {
  const [active, setActive] = useState(tracks[0]);
  const formRef = useRef(null);

  const openForm = () => formRef.current?.scrollIntoView({ behavior: "smooth" });

  const Icon = active.icon;

  return (
    <div className="pt-24 min-h-screen bg-[#FFF8F0] text-slate-900">
      {/* Hero with running-track lanes */}
      <header className="relative overflow-hidden bg-slate-900 text-white">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 400"
          className="absolute -right-24 top-0 h-full w-auto text-orange-500"
          fill="none"
          stroke="currentColor"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={40 + i * 34}
              y={30 + i * 34}
              width={640 - i * 68}
              height={340 - i * 68}
              rx={170 - i * 34}
              strokeWidth="14"
              opacity={1 - i * 0.18}
            />
          ))}
        </svg>
        <div className="relative max-w-6xl mx-auto px-6 py-20 sm:py-28">
          <div className="max-w-xl bg-slate-900/80 rounded-2xl">
            <h1 className="text-4xl sm:text-6xl font-black leading-tight">
              Pick your track. Start running.
            </h1>
            <p className="mt-5 text-lg text-slate-300">
              Teach, intern or partner with First Track Skills Academy.
            </p>
            <button
              onClick={openForm}
              className="mt-8 rounded-full bg-orange-500 px-8 py-4 font-bold hover:bg-orange-600 focus-visible:ring-4 focus-visible:ring-orange-300"
            >
              Apply now
            </button>
          </div>
        </div>
      </header>

      {/* Track selector */}
      <section className="max-w-6xl mx-auto px-6 py-16 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2 flex flex-col gap-3">
          {tracks.map((t) => {
            const selected = t.id === active.id;
            return (
              <button
                key={t.id}
                onClick={() => setActive(t)}
                aria-pressed={selected}
                className={`text-left border-l-8 rounded-r-2xl px-6 py-5 transition focus-visible:ring-4 focus-visible:ring-orange-300 ${
                  selected
                    ? "border-orange-500 bg-white shadow-lg"
                    : "border-orange-200 hover:bg-white/70"
                }`}
              >
                <span className="block text-lg font-extrabold">{t.title}</span>
                <span className="block text-sm text-slate-600">{t.short}</span>
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="lg:col-span-3 rounded-3xl bg-orange-500 p-8 sm:p-10 text-slate-900"
        >
          <Icon size={44} aria-hidden="true" />
          <h2 className="mt-5 text-3xl font-black">{active.title}</h2>
          <p className="mt-3 text-lg">{active.detail}</p>
          <h3 className="mt-8 font-bold">Keep these ready</h3>
          <ul className="mt-3 space-y-2 list-disc pl-5">
            {active.keep.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <button
            onClick={openForm}
            className="mt-8 rounded-full bg-slate-900 px-7 py-3 font-bold text-white hover:bg-slate-700 focus-visible:ring-4 focus-visible:ring-white"
          >
            Fill application form
          </button>
        </div>
      </section>

      {/* Application form */}
      <section ref={formRef} className="scroll-mt-28 max-w-6xl mx-auto px-6 pb-20">
        <ApplicationForm role={active.id} roles={tracks} onRoleChange={setActive} />
      </section>
      {/* Parent company panel */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="rounded-3xl border-t-8 border-orange-500 bg-slate-900 p-8 sm:p-12 text-white">
          <div className="flex flex-col gap-6 border-b border-white/15 pb-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black">First Track Solution Technologies</h2>
              <p className="mt-2 text-slate-300">
                These links open the company website in a new tab.
              </p>
            </div>
            <a
              href={SITE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-orange-500 px-7 py-4 font-bold text-slate-900 transition hover:bg-orange-400 focus-visible:ring-4 focus-visible:ring-white"
            >
              Visit company website <FaExternalLinkAlt size={13} aria-hidden="true" />
            </a>
          </div>

          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            {linkGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h3 className="font-bold text-orange-400">{group.title}</h3>
                <ul className="mt-3">
                  {group.links.map(([label, path]) => (
                    <li key={label}>
                      <a
                        href={SITE + path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between border-b border-white/10 py-3 text-slate-200 transition hover:border-orange-500 hover:text-white focus-visible:ring-2 focus-visible:ring-orange-400"
                      >
                        {label}
                        <FaExternalLinkAlt
                          size={11}
                          aria-hidden="true"
                          className="text-slate-500 group-hover:text-orange-400"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Career;