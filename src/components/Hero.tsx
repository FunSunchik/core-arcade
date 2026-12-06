"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

interface Orb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  hue: number;
  phase: number;
}

export default function Hero() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { games, setView, isAdmin, setFormGame } = useStore();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    let orbs: Orb[] = [];
    const palette = [200, 210, 38, 225, 45, 195];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(10, Math.round(w / 90));
      orbs = Array.from({ length: n }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 14 + Math.random() * 50,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        hue: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.4 + 0.3, p: Math.random() * 6 }));

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#0b132b");
      bg.addColorStop(0.55, "#16204a");
      bg.addColorStop(1, "#0a0f22");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + s.p));
        ctx.fillStyle = "#cfe6ff";
        ctx.fillRect(s.x * w, s.y * h, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      for (const o of orbs) {
        o.x += o.vx;
        o.y += o.vy + Math.sin(t / 1200 + o.phase) * 0.25;
        if (o.x < -o.r) o.x = w + o.r;
        if (o.x > w + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = h + o.r;
        if (o.y > h + o.r) o.y = -o.r;
        const g = ctx.createRadialGradient(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.1, o.x, o.y, o.r);
        g.addColorStop(0, `hsla(${o.hue}, 100%, 85%, 0.95)`);
        g.addColorStop(0.5, `hsla(${o.hue}, 95%, 55%, 0.55)`);
        g.addColorStop(1, `hsla(${o.hue}, 95%, 45%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // линии связи между близкими сферами
      for (let i = 0; i < orbs.length; i++) {
        for (let j = i + 1; j < orbs.length; j++) {
          const dx = orbs[i].x - orbs[j].x;
          const dy = orbs[i].y - orbs[j].y;
          const d = Math.hypot(dx, dy);
          if (d < 160) {
            ctx.strokeStyle = `rgba(120,190,255,${0.18 * (1 - d / 160)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(orbs[i].x, orbs[i].y);
            ctx.lineTo(orbs[j].x, orbs[j].y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section className="relative isolate overflow-hidden border-b border-white/10">
      <canvas ref={ref} className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-transparent to-night/30" />
      <div className="mx-auto flex min-h-[380px] max-w-7xl flex-col items-start justify-center px-4 py-16 sm:px-6 md:min-h-[440px]">
        <span className="fade-up mb-4 inline-flex items-center gap-2 rounded-full border border-sky/30 bg-sky/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-sky">
          ⚡ ХроноШар Games × GalaxyBall Studio
        </span>
        <h1 className="fade-up max-w-3xl text-4xl font-black leading-[1.05] text-white drop-shadow-[0_4px_30px_rgba(63,182,255,0.4)] sm:text-5xl md:text-6xl">
          <span className="bg-gradient-to-r from-sky via-white to-amber bg-clip-text text-transparent">CoreArcade</span> — Игровая платформа нового поколения!
        </h1>
        <p className="fade-up mt-5 max-w-xl text-base text-slate-300 sm:text-lg">
          Браузерные игры разных жанров и тем — история, космос, аркады с физикой и многое другое. Всё полностью бесплатно.
        </p>
        <div className="fade-up mt-7 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })}>
            🎮 Открыть каталог {games.length > 0 && `(${games.length})`}
          </button>
          <button className="btn btn-ghost" onClick={() => setView("timeline")}>
            🕰️ Шкала истории
          </button>
          {isAdmin && (
            <button className="btn btn-amber" onClick={() => setFormGame("new")}>
              + Добавить новую игру
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
