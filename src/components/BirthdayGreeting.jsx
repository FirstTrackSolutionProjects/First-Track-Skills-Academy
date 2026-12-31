import { useState } from "react";

const getBirthday = (user) => {
  const dateOfBirth = user?.student_profile?.dob || user?.mentor_profile?.dob || user?.dob;
  if (!dateOfBirth) return null;
  const match = String(dateOfBirth).slice(0, 10).match(/^\d{4}-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const today = new Date();
  if (Number(match[1]) !== today.getMonth() + 1 || Number(match[2]) !== today.getDate()) return null;
  return `${today.getFullYear()}-${match[1]}-${match[2]}`;
};

function BirthdayGreeting({ user }) {
  const birthday = getBirthday(user);
  const storageKey = birthday ? `fts-birthday-greeting-${user?.id || "user"}-${birthday}` : null;
  const [dismissedKey, setDismissedKey] = useState(() => {
    if (!storageKey) return null;
    try {
      return window.localStorage.getItem(storageKey) === "true" ? storageKey : null;
    } catch {
      return null;
    }
  });

  if (!birthday || dismissedKey === storageKey) return null;

  const firstName = user?.first_name || user?.name?.split(" ")[0] || "there";
  const role = user?.role === "MENTOR" ? "mentor" : "student";
  const dismiss = () => {
    try {
      window.localStorage.setItem(storageKey, "true");
    } catch {
      // Closing the greeting still works when storage is unavailable.
    }
    setDismissedKey(storageKey);
  };

  return (
    <section className="relative overflow-hidden rounded-2xl border border-orange-200 bg-gradient-to-r from-[#10182d] via-[#192644] to-[#26395a] px-5 py-5 text-white shadow-lg shadow-slate-900/10 sm:px-7" aria-label="Birthday wishes">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-52 w-52 rounded-full border-[18px] border-orange-500/15" />
      <button type="button" onClick={dismiss} aria-label="Dismiss birthday wishes" className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xl text-white hover:bg-orange-500 hover:text-slate-950">×</button>
      <div className="relative flex items-start gap-4 pr-8">
        <span aria-hidden="true" className="text-3xl">🎂</span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-orange-300">A special day at First Track</p>
          <h2 className="mt-1 text-xl font-black sm:text-2xl">Happy Birthday, {firstName}!</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-200">Wishing you a wonderful year filled with learning, success, and happiness. Thank you for being a valued part of our academy as a {role}.</p>
          <p className="mt-2 text-sm font-bold text-orange-300">— First Track Skills Academy</p>
        </div>
      </div>
    </section>
  );
}

export default BirthdayGreeting;
