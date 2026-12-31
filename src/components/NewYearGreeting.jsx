import { useEffect, useState } from "react";

// Dates follow the published 2027 India holiday calendar. Dates tied to moon
// sighting may be adjusted locally by a day.
const FESTIVAL_CALENDAR = [
  ["12-31", "New Year's Eve", "Wishing you a joyful year-end and a bright beginning to the year ahead."],
  ["01-01", "Happy New Year 2027!", "Wishing you a year of new skills, meaningful progress, and wonderful achievements."],
  ["01-14", "Happy Makar Sankranti and Magha Bihu!", "May this harvest festival bring warmth, good health, and new beginnings."],
  ["01-15", "Happy Pongal and Guru Gobind Singh Jayanti!", "Wishing you a joyful harvest season filled with gratitude and prosperity."],
  ["01-26", "Happy Republic Day!", "Wishing everyone a proud and inspiring Republic Day."],
  ["02-11", "Happy Basant Panchami!", "May the season bring wisdom, creativity, and fresh inspiration."],
  ["03-05", "Jamat-ul-Vida Mubarak", "Wishing you a peaceful and blessed Jamat-ul-Vida."],
  ["03-06", "Maha Shivratri ki hardik shubhkamnayein!", "May this sacred night bring peace, strength, and happiness."],
  ["03-10", "Eid Mubarak!", "May this special day bring peace, kindness, and happiness to you and your family."],
  ["03-22", "Holika Dahan ki shubhkamnayein!", "May the bonfire of Holika Dahan inspire hope and the triumph of good."],
  ["03-23", "Happy Holi!", "May your day be filled with bright colours, laughter, and joyful memories."],
  ["03-26", "Good Friday", "Wishing you a peaceful and reflective Good Friday."],
  ["03-28", "Happy Easter!", "Wishing you a joyful Easter filled with hope and new beginnings."],
  ["04-07", "Chaitra Navratri ki shubhkamnayein!", "Wishing you a blessed new year and a joyful Gudi Padwa, Ugadi, and Cheti Chand."],
  ["04-14", "Happy Vaisakhi, Vishu, and Tamil New Year!", "May the new season bring abundance, good health, and happiness."],
  ["04-15", "Ram Navami ki shubhkamnayein!", "May Lord Ram's ideals inspire courage, compassion, and goodness."],
  ["04-19", "Mahavir Jayanti ki shubhkamnayein!", "May the teachings of peace, truth, and compassion guide us all."],
  ["05-17", "Eid al-Adha Mubarak!", "Wishing you and your loved ones a day of peace, generosity, and togetherness."],
  ["05-20", "Buddha Purnima ki shubhkamnayein!", "May the path of wisdom and compassion bring peace to your day."],
  ["06-16", "Muharram Mubarak", "Wishing you a peaceful and meaningful observance of Muharram."],
  ["07-05", "Happy Rath Yatra!", "May this auspicious occasion bring devotion, joy, and togetherness."],
  ["08-15", "Happy Independence Day, Navroz, and Milad-un-Nabi!", "Wishing you freedom, peace, prosperity, and a hopeful new year."],
  ["08-17", "Happy Raksha Bandhan!", "Celebrating the love, care, and special bond between siblings."],
  ["08-25", "Janmashtami ki shubhkamnayein!", "May this joyful celebration bring love, wisdom, and happiness."],
  ["09-04", "Ganesh Chaturthi ki shubhkamnayein!", "May Lord Ganesha bless you with wisdom and success in every new beginning."],
  ["09-12", "Onam Ashamsakal!", "Wishing you a joyful Onam filled with togetherness and prosperity."],
  ["10-02", "Gandhi Jayanti", "Let us honour the values of truth, peace, and service."],
  ["10-09", "Dussehra ki shubhkamnayein!", "May goodness and courage triumph in every new chapter."],
  ["10-18", "Karwa Chauth ki shubhkamnayein!", "Wishing you a happy day filled with love and togetherness."],
  ["10-27", "Dhanteras ki shubhkamnayein!", "May health, happiness, and prosperity shine in your home."],
  ["10-28", "Naraka Chaturdashi ki shubhkamnayein!", "Wishing you a bright and joyful festive season."],
  ["10-29", "Happy Diwali!", "May the festival of lights bring happiness, hope, and prosperity to you and your family."],
  ["10-30", "Govardhan Puja ki shubhkamnayein!", "Wishing you gratitude, abundance, and happiness this festive season."],
  ["10-31", "Happy Bhai Dooj!", "Celebrating the affection and lifelong bond between siblings."],
  ["11-04", "Chhath Puja ki shubhkamnayein!", "May this sacred festival bring health, peace, and prosperity."],
  ["11-14", "Guru Nanak Jayanti ki lakh lakh vadhaiyan!", "May the teachings of kindness, equality, and service inspire us all."],
  ["12-25", "Merry Christmas!", "Wishing you a warm, joyful Christmas filled with peace and kindness."],
].map(([date, title, message]) => ({ date, title, message }));

function getTodaysGreeting(date = new Date()) {
  const dateKey = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return FESTIVAL_CALENDAR.find((greeting) => greeting.date === dateKey) || null;
}

function NewYearGreeting() {
  const [today, setToday] = useState(() => new Date());
  const greeting = getTodaysGreeting(today);
  const storageKey = greeting ? `fts-festival-greeting-2027-${greeting.date}` : null;
  const [dismissedKeys, setDismissedKeys] = useState(() => new Set());

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const isDismissed = (() => {
    if (!storageKey) return false;
    if (dismissedKeys.has(storageKey)) return true;
    try {
      return window.localStorage.getItem(storageKey) === "true";
    } catch {
      return false;
    }
  })();

  const dismissGreeting = () => {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, "true");
    } catch {
      // Keep the close button usable when browser storage is unavailable.
    }
    setDismissedKeys((current) => new Set(current).add(storageKey));
  };

  if (!greeting || isDismissed) return null;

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
      <div className="mb-2 mr-[38px] text-xs font-bold uppercase tracking-[0.045em] text-orange-300">{"\u2728"} A special day at First Track</div>
      <h2 className="mb-2 text-[23px] font-black leading-tight text-white">{greeting.title}</h2>
      <p className="m-0 text-sm leading-[1.55] text-slate-300">
        {greeting.message}
      </p>
      <div className="mt-[13px] text-xs font-bold text-orange-300">{"\u2014"} First Track Skills Academy</div>
    </aside>
  );
}

export default NewYearGreeting;
