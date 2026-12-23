import React, { useRef, useState } from "react";
import {
  FaChalkboardTeacher,
  FaUserGraduate,
  FaHandshake,
  FaExternalLinkAlt,
} from "react-icons/fa";

const FORM_URL = "https://firsttracksolutiontechnologies.com/career";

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

const Career = () => {
  const [active, setActive] = useState(tracks[0]);
  const [showForm, setShowForm] = useState(false);
  const formRef = useRef(null);

  const openForm = () => {
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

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
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl font-black">Application form</h2>
            <p className="text-slate-600">
              Hosted by First Track Solution Technologies.
            </p>
          </div>
          <a
            href={FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-bold text-orange-700 underline underline-offset-4"
          >
            Open form in new tab <FaExternalLinkAlt size={12} />
          </a>
        </div>

        {showForm ? (
          <iframe
            src={FORM_URL}
            title="First Track application form"
            className="w-full h-[80vh] rounded-3xl border-4 border-slate-900 bg-white"
          />
        ) : (
          <button
            onClick={openForm}
            className="w-full rounded-3xl border-2 border-dashed border-orange-400 bg-white py-14 font-bold text-orange-700 hover:bg-orange-50"
          >
            Show application form here
          </button>
        )}
      </section>
    </div>
  );
};

export default Career;