"use client";

import { useState, type ReactNode } from "react";
import { plural, type Game } from "@/lib/types";

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3fb6ff" />
          <stop offset="1" stopColor="#1c2cff" />
        </linearGradient>
        <radialGradient id="core" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6d6" />
          <stop offset="0.45" stopColor="#ffb627" />
          <stop offset="1" stopColor="#ff7a00" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M24 2 42 8v14c0 11-7.5 19.5-18 24C13.500 41.500 6 33 6 22V8Z"
        fill="#0b132b"
        stroke="url(#shield)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M24 7 37 11.500v10.500c0 8.500-5.500 15-13 18.800C16.500 37 11 30.500 11 22V11.500Z" fill="none" stroke="#3fb6ff" strokeOpacity="0.35" />
      <circle className="pulse-core" cx="24" cy="23" r="11" fill="url(#core)" />
      <circle cx="24" cy="23" r="4.500" fill="#fff3c4" />
    </svg>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`Оценка ${value.toFixed(1)} из 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block leading-none" style={{ fontSize: size, width: size + 1 }}>
            <span className="text-white/20">★</span>
            <span className="absolute left-0 top-0 overflow-hidden text-amber" style={{ width: `${fill * 100}%` }}>
              ★
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={`${i} из 5`}
          onMouseEnter={() => setHover(i)}
          onClick={() => onChange(i)}
          className={`text-3xl leading-none transition-transform hover:scale-125 ${i <= shown ? "text-amber drop-shadow-[0_0_8px_rgba(255,182,39,0.6)]" : "text-white/20"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export function RatingLabel({ avg, count, size = 14 }: { avg: number | null; count: number; size?: number }) {
  if (avg === null) return <span className="text-sm text-slate-400">Нет оценок</span>;
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <Stars value={avg} size={size} />
      <span className="font-bold text-amber">{avg.toFixed(1)} ★</span>
      <span className="text-slate-400">
        ({count} {plural(count, "отзыв", "отзыва", "отзывов")})
      </span>
    </span>
  );
}

export function Cover({ game, className = "" }: { game: Game; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (game.cover && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={game.cover} alt={game.title} onError={() => setBroken(true)} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-navy-2 to-night text-5xl font-black text-sky/70 ${className}`}>
      {game.title.slice(0, 1).toUpperCase()}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`glass fade-up my-6 w-full rounded-2xl p-6 shadow-2xl shadow-black/60 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Закрыть">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">{children}</span>;
}

export function EmptyStub({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="glass relative overflow-hidden rounded-3xl px-6 py-16 text-center">
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky/20 blur-3xl" />
      <div className="float relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">
        <Logo size={88} />
      </div>
      <h3 className="relative text-xl font-bold text-white sm:text-2xl">{title}</h3>
      {text && <p className="relative mx-auto mt-2 max-w-xl text-slate-400">{text}</p>}
      {children && <div className="relative mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
