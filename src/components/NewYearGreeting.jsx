import { useState } from "react";

const DISMISSED_KEY = "fts-new-year-greeting-2027-dismissed";
const GREETING_START = new Date(2026, 11, 31);
const GREETING_END = new Date(2027, 0, 8);

function isGreetingPeriod() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today >= GREETING_START && today < GREETING_END;
}

function NewYearGreeting() {
  const [isVisible, setIsVisible] = useState(() => {
    if (!isGreetingPeriod()) return false;

    try {
      return window.localStorage.getItem(DISMISSED_KEY) !== "true";
    } catch {
      return true;
    }
  });

  const dismissGreeting = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // Keep the close button usable when browser storage is unavailable.
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      className="fixed bottom-3 right-3 z-[1200] w-[min(370px,calc(100vw-32px))] overflow-hidden rounded-[20px] border border-orange-500/50 bg-gradient-to-br from-[#10182d] to-[#182442] px-5 py-[19px] text-white shadow-[0_16px_42px_rgba(8,15,31,0.3)] sm:bottom-6 sm:right-6 sm:px-6 sm:py-[22px]"
      aria-label="New Year greeting"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-11 -top-[54px] h-[150px] w-[150px] rounded-full border-2 border-orange-500/20" />
      <button
        className="absolute right-3 top-[11px] z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-0 bg-white/10 text-2xl leading-none text-slate-300 hover:bg-orange-500 hover:text-gray-900"
        type="button"
        onClick={dismissGreeting}
        aria-label="Dismiss New Year greeting"
      >
        {"\u00d7"}
      </button>
      <div className="mb-2 mr-[38px] text-xs font-bold uppercase tracking-[0.045em] text-orange-300">{"\u2728"} A fresh year, a fresh start</div>
      <h2 className="mb-2 text-[23px] font-black leading-tight text-white">Happy New Year 2027!</h2>
      <p className="m-0 text-sm leading-[1.55] text-slate-300">
        Wishing you a year of new skills, meaningful progress, and wonderful
        achievements.
      </p>
      <div className="mt-[13px] text-xs font-bold text-orange-300">{"\u2014"} First Track Skills Academy</div>
    </aside>
  );
}

export default NewYearGreeting;
