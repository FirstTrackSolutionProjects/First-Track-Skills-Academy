import React, { useRef, useState } from "react";
import {
  FaUsers,
  FaLaptopCode,
  FaHandshake,
  FaExternalLinkAlt,
} from "react-icons/fa";
import getEnrollUploadUrls from "../services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "../services/putObjectService";

const tracks = [
  {
    id: "sales",
    icon: FaHandshake,
    title: "Sales and relationship",
    short: "Work with clients and customers",
    jobs: ["Sales Co-ordinator", "Relationship Officer", "Relationship Manager", "Tele Caller", "Client Relationship Manager [CRM]", "Corporate Relationship Manager [CRM]", "Digital Marketing Executive"],
  },
  {
    id: "hr",
    icon: FaUsers,
    title: "HR and admin",
    short: "Hire and support the team",
    jobs: ["Human Resource Executive (HRE)", "HR Executive", "HR Operation Manager", "HR Intern", "Admin Executive"],
  },
  {
    id: "tech",
    icon: FaLaptopCode,
    title: "Tech and design",
    short: "Build and design products",
    jobs: ["Frontend Developer", "Backend Developer", "Full Stack Developer", "React Native Developer", "UI/UX Developer", "Graphic Designer", "IT Intern", "UI Intern"],
  },
];

const API_URL = import.meta.env.VITE_APP_BACKEND_URL;
const OLD_FORM = "https://firsttracksolutiontechnologies.com/career";
const SITE = "https://firsttracksolutiontechnologies.com";

const input =
  "mt-2 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 font-normal text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100";

// ISO country codes se saare countries ke naam
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
  .split(" ")
  .map((code) => regionNames.of(code))
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b));

const Star = () => <span className="text-red-600"> *</span>;

const Field = ({ label, className = "", ...props }) => (
  <label className={`block text-sm font-bold ${className}`}>
    {label}
    <Star />
    <input required className={input} {...props} />
  </label>
);

const Select = ({ label, name, options }) => (
  <label className="block text-sm font-bold">
    {label}
    <Star />
    <select required name={name} className={input}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  </label>
);

const Choices = ({ legend, name, options }) => (
  <fieldset className="sm:col-span-4">
    <legend className="mb-3 text-sm font-bold">
      {legend}
      <Star />
    </legend>
    <div className="flex flex-wrap gap-3">
      {options.map((o) => (
        <label key={o} className="cursor-pointer">
          <input type="radio" name={name} value={o} required className="peer sr-only" />
          <span className="block rounded-full border-2 border-slate-200 px-4 py-2 text-sm font-bold peer-checked:border-orange-500 peer-checked:bg-orange-500 peer-focus-visible:ring-4 peer-focus-visible:ring-orange-200">
            {o}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

const CountrySelect = () => {
  const [value, setValue] = useState("India");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  const matches = countries.filter((c) => c.toLowerCase().includes(query.trim().toLowerCase()));

  const show = () => {
    setQuery("");
    setIndex(countries.indexOf(value));
    setOpen(true);
  };

  const pick = (country) => {
    setValue(country);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setIndex((i) => Math.max(0, Math.min(matches.length - 1, i + step)));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (matches[index]) pick(matches[index]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  // Highlighted country ko list mein dikhta rakhta hai
  const scrollToActive = (el) => el?.scrollIntoView({ block: "nearest" });

  return (
    <div className="relative text-sm font-bold">
      <label htmlFor="country">
        Country
        <Star />
      </label>
      <input
        id="country"
        role="combobox"
        aria-expanded={open}
        aria-controls="country-list"
        aria-activedescendant={open && matches[index] ? `country-${index}` : undefined}
        autoComplete="off"
        placeholder={open ? "Search country" : ""}
        value={open ? query : value}
        onClick={() => !open && show()}
        onChange={(e) => {
          setQuery(e.target.value);
          setIndex(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`${input} cursor-pointer pr-10`}
      />
      <span aria-hidden="true" className="pointer-events-none absolute right-4 bottom-4 text-slate-500">
        ▾
      </span>
      <input type="hidden" name="country" value={value} />

      {open && (
        <ul
          id="country-list"
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-2 max-h-64 overflow-y-auto rounded-2xl border-2 border-orange-200 bg-white p-2 shadow-2xl"
        >
          {matches.map((c, i) => (
            <li
              key={c}
              id={`country-${i}`}
              role="option"
              aria-selected={c === value}
              ref={i === index ? scrollToActive : null}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setIndex(i)}
              className={`cursor-pointer rounded-xl px-3 py-2 ${
                i === index ? "bg-orange-500 text-slate-900" : "font-normal"
              }`}
            >
              {c}
            </li>
          ))}
          {matches.length === 0 && <li className="px-3 py-2 font-normal text-slate-500">No country found</li>}
        </ul>
      )}
    </div>
  );
};

const ApplicationForm = () => {
  const [status, setStatus] = useState("idle");
  const [file, setFile] = useState("");
  const [formKey, setFormKey] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      if (!API_URL) throw new Error("Application service is not configured");
      const formData = new FormData(form);
      const cv = formData.get("cv");
      if (!(cv instanceof File) || !cv.size) throw new Error("Please attach your CV");
      if (cv.size > 10 * 1024 * 1024) throw new Error("CV must be 10 MB or smaller");

      const upload = await getEnrollUploadUrls([{
        inputName: "resume",
        filename: cv.name,
        filetype: cv.type || "application/octet-stream",
      }]);
      if (!upload.resume?.uploadUrl || !upload.resume?.fileKey) {
        throw new Error("Could not prepare the CV upload");
      }
      await putObjectService(upload.resume.uploadUrl, cv, cv.type || "application/octet-stream");

      const payload = Object.fromEntries(formData.entries());
      delete payload.cv;
      payload.cvKey = upload.resume.fileKey;
      const response = await fetch(`${API_URL}/contacts/career-applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Application could not be submitted");
      }

      form.reset();
      setFormKey((k) => k + 1);
      setFile("");
      setStatus("sent");
    } catch (error) {
      console.error("Career application submission failed:", error);
      setStatus("error");
    }
  };

  return (
    <div className="rounded-3xl bg-white shadow-2xl">
      <div className="rounded-t-3xl border-b-8 border-orange-500 bg-slate-900 p-8 sm:px-10 text-white">
        <h2 className="text-3xl font-black">Apply to First Track</h2>
        <p className="mt-2 text-slate-300">Fields marked * are required.</p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-5 p-6 sm:grid-cols-4 sm:p-10">
        <Field label="First name" name="firstName" autoComplete="given-name" className="sm:col-span-2" />
        <Field label="Last name" name="lastName" autoComplete="family-name" className="sm:col-span-2" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" pattern="[0-9+ ]{10,15}" />
        <Field label="Date of birth" name="dob" type="date" />
        <Select label="Gender" name="gender" options={["Male", "Female", "Other"]} />
        <Field label="Street address" name="address" autoComplete="street-address" className="sm:col-span-4" />
        <Field label="City" name="city" autoComplete="address-level2" />
        <Field label="State" name="state" autoComplete="address-level1" />
        <Field label="Postal code" name="postalCode" autoComplete="postal-code" />
        <CountrySelect key={formKey} />

        <label className="block text-sm font-bold sm:col-span-4">
          Description
          <textarea name="description" rows="4" placeholder="Your message here" className={input} />
        </label>

        <Choices
          legend="Highest qualification"
          name="qualification"
          options={["Post Graduation/Master's", "Graduation", "BTech"]}
        />
        <Choices legend="Job applied" name="job" options={tracks.flatMap((t) => t.jobs)} />

        <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50 p-6 text-center font-bold sm:col-span-4 focus-within:ring-4 focus-within:ring-orange-200">
          {file || "Upload CV (PDF or Word) *"}
          <input
            type="file"
            name="cv"
            accept=".pdf,.doc,.docx"
            required
            onChange={(e) => setFile(e.target.files[0]?.name || "")}
            className="sr-only"
          />
        </label>

        <button
          disabled={status === "sending"}
          className="rounded-full bg-orange-500 py-4 font-black text-slate-900 shadow-lg transition hover:bg-orange-400 disabled:opacity-60 sm:col-span-4"
        >
          {status === "sending" ? "Sending application…" : "Send application"}
        </button>

        <p role="status" className="text-center font-bold sm:col-span-4">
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
              Openings in sales, HR, admin, tech and design.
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
                    <h3 className="mt-8 font-bold">Open positions</h3>
          <ul className="mt-3 space-y-2 list-disc pl-5">
            {active.jobs.map((item) => (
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
        <ApplicationForm />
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
