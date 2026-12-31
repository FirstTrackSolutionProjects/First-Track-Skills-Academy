import { useState } from "react";
import "./NewYearGreeting.css";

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
    <aside className="new-year-greeting" aria-label="New Year greeting">
      <button
        className="new-year-greeting__close"
        type="button"
        onClick={dismissGreeting}
        aria-label="Dismiss New Year greeting"
      >
        ×
      </button>
      <div className="new-year-greeting__eyebrow">✨ A fresh year, a fresh start</div>
      <h2>Happy New Year 2027!</h2>
      <p>
        Wishing you a year of new skills, meaningful progress, and wonderful
        achievements.
      </p>
      <div className="new-year-greeting__signature">— First Track Skills Academy</div>
    </aside>
  );
}

export default NewYearGreeting;
