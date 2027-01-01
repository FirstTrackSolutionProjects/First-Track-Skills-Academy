import { useEffect, useRef, useState } from "react";

const COLORS = ["#fb923c", "#fde68a", "#f472b6", "#60a5fa", "#34d399", "#a78bfa"];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
const SHOW_MS = 12000;

const CSS = `
@property --fts-a { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
.fts-card.fts-card {
  will-change: transform; isolation: isolate; overflow: hidden;
  border: 2px solid transparent;
  background:
    radial-gradient(circle at 15% 10%, rgba(244,114,182,.28), transparent 45%) padding-box,
    radial-gradient(circle at 90% 90%, rgba(96,165,250,.3), transparent 45%) padding-box,
    linear-gradient(145deg,#050816,#1e1b4b 55%,#4c1d95) padding-box,
    conic-gradient(from var(--fts-a),#fb923c,#fde68a,#f472b6,#a78bfa,#60a5fa,#fb923c) border-box;
  box-shadow: 0 24px 70px rgba(8,15,31,.6), 0 0 50px rgba(167,139,250,.45);
  animation: fts-in .9s cubic-bezier(.2,1.3,.4,1) both, fts-spin 4s linear infinite;
}
.fts-card.fts-card::before {
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image:
    radial-gradient(2px 2px at 20px 30px, #fff, transparent),
    radial-gradient(1.5px 1.5px at 90px 70px, #fde68a, transparent),
    radial-gradient(1px 1px at 140px 20px, #fff, transparent);
  background-size: 170px 110px;
  animation: fts-twinkle 2.4s ease-in-out infinite alternate;
}
.fts-card .fts-title {
  background: linear-gradient(100deg,#fff 15%,#fde68a 38%,#fb923c 50%,#f472b6 60%,#fff 78%);
  background-size: 250% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 14px rgba(251,191,36,.45));
  animation: fts-shine 3s linear infinite;
}
@keyframes fts-in { from { opacity: 0; transform: translateY(70px) scale(.8) rotate(-2deg); } }
@keyframes fts-spin { to { --fts-a: 360deg; } }
@keyframes fts-shine { from { background-position: 100% 0; } to { background-position: -150% 0; } }
@keyframes fts-twinkle { from { opacity: .25; } to { opacity: .9; } }
.fts-lantern { position: fixed; bottom: -70px; z-index: 1198; width: 30px; height: 40px; pointer-events: none;
  border-radius: 45% 45% 30% 30%; background: radial-gradient(circle at 50% 80%,#fff7c2,#fbbf24 45%,#ea580c);
  box-shadow: 0 0 24px 6px rgba(251,146,60,.55); opacity: 0; animation: fts-rise 11s ease-in forwards; }
@keyframes fts-rise { 10% { opacity: .95; } 50% { translate: 30px -55vh; } 85% { opacity: .8; } to { translate: -15px -115vh; opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .fts-lantern { display: none; }
  .fts-card.fts-card, .fts-card.fts-card::before, .fts-card .fts-title { animation: none; }
}
`;

export function FestiveStyles() {
  return <style>{CSS}</style>;
}

export function Countdown() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // 1 January: countdown ki jagah welcome message
  if (now.getMonth() === 0 && now.getDate() === 1) {
    return (
      <div className="mt-3 rounded-2xl border border-amber-200/30 bg-white/10 px-4 py-3 text-center">
        <div className="text-3xl font-black tracking-wide text-amber-200">🎉 Welcome {now.getFullYear()} 🎉</div>
        <div className="mt-1 text-xs text-slate-300">365 new days, endless new possibilities</div>
      </div>
    );
  }

  const left = Math.max(0, Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000));
  const units = [
    ["Days", Math.floor(left / 86400)],
    ["Hours", Math.floor(left / 3600) % 24],
    ["Minutes", Math.floor(left / 60) % 60],
    ["Seconds", left % 60],
  ];
  return (
    <div className="mt-3 grid grid-cols-4 gap-2 text-center">
      {units.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-white/15 bg-gradient-to-b from-white/15 to-white/5 py-2">
          <div className="text-2xl font-black tabular-nums text-amber-200">{String(value).padStart(2, "0")}</div>
          <div className="text-[10px] uppercase tracking-widest text-slate-300">{label}</div>
        </div>
      ))}
    </div>
  );
}

export default function Fireworks() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      const r = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * r;
      canvas.height = window.innerHeight * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let parts = Array.from({ length: 130 }, () => ({
      type: "confetti",
      x: Math.random() * window.innerWidth, y: -Math.random() * window.innerHeight,
      vx: Math.random() - 0.5, vy: 1.5 + Math.random() * 2, g: 0.01,
      life: 460, color: pick(),
    }));
    let rockets = [];
    let frame, start, last = -1000;

    const launch = () => {
      const h = window.innerHeight;
      rockets.push({
        x: window.innerWidth * (0.1 + Math.random() * 0.8), y: h,
        target: h * (0.1 + Math.random() * 0.35), color: pick(),
        shape: ["circle", "ring", "heart"][Math.floor(Math.random() * 3)],
      });
    };

    const explode = ({ x, y, color, shape }) => {
      const count = 70;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        let vx, vy;
        if (shape === "heart") {
          vx = (16 * Math.sin(a) ** 3) / 4;
          vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 4;
        } else {
          const s = shape === "ring" ? 4.5 : 1.5 + Math.random() * 4.5;
          vx = Math.cos(a) * s;
          vy = Math.sin(a) * s;
        }
        parts.push({ type: "spark", x, y, vx, vy, g: 0.04, life: 80, color: i % 7 === 0 ? "#ffffff" : color });
      }
    };

    const draw = (t) => {
      start ??= t;
      const running = t - start < SHOW_MS;
      if (running && t - last > 500) { launch(); last = t; }
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.lineCap = "round";

      rockets = rockets.filter((r) => {
        r.y -= 11;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + 28); ctx.stroke();
        if (r.y > r.target) return true;
        explode(r);
        return false;
      });

      parts = parts.filter((p) => p.life-- > 0);
      for (const p of parts) {
        if (p.type === "spark") { p.vx *= 0.965; p.vy *= 0.965; }
        p.vy += p.g; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.type === "confetti") {
          ctx.fillRect(p.x, p.y, 7, 4 + 6 * Math.abs(Math.sin(p.life / 9)));
        } else {
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 5, p.y - p.vy * 5); ctx.stroke();
        }
      }
      if (running || parts.length || rockets.length) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1199] h-full w-full" />
      {[4, 12, 21, 33, 45, 57, 68, 79, 88, 95].map((left, i) => (
        <span key={left} aria-hidden="true" className="fts-lantern" style={{ left: `${left}%`, animationDelay: `${((i * 3) % 7) * 0.8}s` }} />
      ))}
    </>
  );
}

export function NewYearBanner({ name = "First Track Skills Academy" }) {
  const now = new Date();
  const isEve = now.getMonth() === 11 && now.getDate() === 31;
  const isNewYear = now.getMonth() === 0 && now.getDate() === 1;
  if (!isEve && !isNewYear) return null;
  const year = isEve ? now.getFullYear() + 1 : now.getFullYear();

  return (
    <>
      <FestiveStyles />
      <section className="fts-card mb-6 rounded-3xl px-6 py-5 text-white">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <span className="text-5xl" aria-hidden="true">🎆</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">
              {isEve ? "Tomorrow is New Year" : "New beginnings"}
            </p>
            <h2 className="fts-title mt-1 text-2xl font-black tracking-tight sm:text-4xl">
              {isEve ? "Advance " : ""}Happy New Year {year}
            </h2>
            <p className="mt-1 text-sm text-slate-200">New skills, new goals and new success. Warm wishes from {name} ✨</p>
          </div>
          {isEve ? <div className="w-full sm:w-72"><Countdown /></div> : <span className="text-5xl" aria-hidden="true">🥂</span>}
        </div>
      </section>
    </>
  );
}