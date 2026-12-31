import { useEffect, useRef, useState } from "react";

const COLORS = ["#fb923c", "#fde68a", "#f472b6", "#60a5fa", "#34d399", "#a78bfa"];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

const CSS = `
@property --fts-a { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
.fts-card.fts-card {
  border: 2px solid transparent;
  background: linear-gradient(145deg,#0b1125,#1d2b55) padding-box,
    conic-gradient(from var(--fts-a),#fb923c,#fde68a,#f472b6,#60a5fa,#fb923c) border-box;
  box-shadow: 0 18px 50px rgba(8,15,31,.45), 0 0 34px rgba(251,146,60,.4);
  animation: fts-in .8s cubic-bezier(.2,1.3,.4,1) both, fts-spin 4s linear infinite;
}
.fts-card .fts-title {
  background: linear-gradient(100deg,#fff 20%,#fde68a 40%,#fb923c 50%,#fff 70%);
  background-size: 250% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: fts-shine 3s linear infinite;
}
@keyframes fts-in { from { opacity: 0; transform: translateY(60px) scale(.85); } }
@keyframes fts-spin { to { --fts-a: 360deg; } }
@keyframes fts-shine { from { background-position: 100% 0; } to { background-position: -150% 0; } }
.fts-lantern { position: fixed; bottom: -70px; z-index: 1198; width: 30px; height: 40px; pointer-events: none;
  border-radius: 45% 45% 30% 30%; background: radial-gradient(circle at 50% 80%,#fff7c2,#fbbf24 45%,#ea580c);
  box-shadow: 0 0 24px 6px rgba(251,146,60,.55); opacity: 0; animation: fts-rise 11s ease-in forwards; }
@keyframes fts-rise { 10% { opacity: .95; } 50% { translate: 30px -55vh; } 85% { opacity: .8; } to { translate: -15px -115vh; opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .fts-lantern { display: none; } .fts-card.fts-card, .fts-card .fts-title { animation: none; } }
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
  const left = Math.max(0, Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000));
  const units = [["Hours", Math.floor(left / 3600)], ["Minutes", Math.floor(left / 60) % 60], ["Seconds", left % 60]];
  return (
    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
      {units.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-white/10 py-2">
          <div className="text-2xl font-black tabular-nums text-amber-200">{String(value).padStart(2, "0")}</div>
          <div className="text-[11px] text-slate-300">{label}</div>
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

    let parts = Array.from({ length: 90 }, () => ({
      x: Math.random() * window.innerWidth, y: -Math.random() * window.innerHeight,
      vx: Math.random() - 0.5, vy: 1.5 + Math.random() * 2, g: 0.01,
      life: 420, color: pick(), confetti: true,
    }));
    let frame, start, last = -1000;

    const burst = () => {
      const x = window.innerWidth * (0.12 + Math.random() * 0.76);
      const y = window.innerHeight * (0.12 + Math.random() * 0.4);
      const color = pick();
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2, s = 2 + Math.random() * 3;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.05, life: 70, color });
      }
    };

    const draw = (t) => {
      start ??= t;
      if (t - start < 7000 && t - last > 550) { burst(); last = t; }
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      parts = parts.filter((p) => p.life-- > 0);
      for (const p of parts) {
        if (!p.confetti) { p.vx *= 0.97; p.vy *= 0.97; }
        p.vy += p.g; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.confetti) ctx.fillRect(p.x, p.y, 7, 4 + 6 * Math.abs(Math.sin(p.life / 9)));
        else {
          ctx.lineWidth = 3; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); ctx.stroke();
        }
      }
      if (parts.length || t - start < 7000) frame = requestAnimationFrame(draw);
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
      {[6, 17, 29, 44, 58, 72, 88].map((left, i) => (
        <span key={left} aria-hidden="true" className="fts-lantern" style={{ left: `${left}%`, animationDelay: `${(i * 3) % 7 * 0.8}s` }} />
      ))}
    </>
  );
}