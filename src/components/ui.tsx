"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { play8BitSound } from "@/lib/sfx";
import { plural, type Game, type SoundEffect } from "@/lib/types";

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
        d="M24 2 42 8v14c0 11-7.5 19.5-18 24C13.5 41.5 6 33 6 22V8Z"
        fill="#0b132b"
        stroke="url(#shield)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 7 37 11.5v10.5c0 8.5-5.5 15-13 18.8C16.5 37 11 30.5 11 22V11.5Z"
        fill="none"
        stroke="#3fb6ff"
        strokeOpacity="0.35"
      />
      <circle className="pulse-core" cx="24" cy="23" r="11" fill="url(#core)" />
      <circle cx="24" cy="23" r="4.5" fill="#fff3c4" />
    </svg>
  );
}

export function ArcadeButton({
  sound = "click",
  variant,
  onClick,
  className = "",
  children,
  type = "button",
  disabled = false,
  title,
}: {
  sound?: SoundEffect;
  variant?: "primary" | "ghost" | "amber";
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  title?: string;
}) {
  const { playSound, settings } = useStore();

  const pixelHover = settings.pixelButtons !== false ? "pixel-btn" : "";

  const variantClasses =
    variant === "primary"
      ? "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky to-cyan-400 px-4 py-2.5 text-sm font-extrabold text-[#0b132b] hover:brightness-110"
      : variant === "amber"
      ? "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber to-orange-400 px-4 py-2.5 text-sm font-extrabold text-[#0b132b] hover:brightness-110"
      : variant === "ghost"
      ? "inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10"
      : "";

  return (
    <button
      type={type}
      disabled={disabled}
      title={title}
      onClick={(e) => {
        if (!disabled) {
          play8BitSound(sound);
          playSound?.(sound);
        }
        onClick?.(e);
      }}
      className={`transition-all duration-150 ${variantClasses} ${pixelHover} ${className}`}
    >
      {children}
    </button>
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
  const { playSound } = useStore();
  const shown = hover || value;
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={`${i} из 5`}
          onMouseEnter={() => setHover(i)}
          onClick={() => {
            play8BitSound("coin");
            playSound?.("coin");
            onChange(i);
          }}
          className={`text-3xl leading-none transition-transform hover:scale-125 ${
            i <= shown ? "text-amber drop-shadow-[0_0_8px_rgba(255,182,39,0.6)]" : "text-white/20"
          }`}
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

export function Cover({
  game,
  src,
  alt,
  variant = "poster",
  className = "",
}: {
  game?: Game;
  src?: string;
  alt?: string;
  variant?: "poster" | "banner";
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const resolvedSrc = src ?? (game ? (variant === "banner" ? game.banner || game.cover : game.cover || game.banner) : "");
  const resolvedAlt = alt ?? game?.title ?? "Game cover";
  const aspectClass = variant === "banner" ? "aspect-video w-full" : "aspect-[3/4] w-full";

  if (resolvedSrc && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={resolvedSrc}
        alt={resolvedAlt}
        onError={() => setBroken(true)}
        className={`object-cover ${aspectClass} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#132247] via-[#0b132b] to-[#1a1338] p-4 text-center ${aspectClass} ${className}`}
    >
      <span className="text-4xl font-black text-sky/80 sm:text-5xl">{resolvedAlt.slice(0, 1).toUpperCase()}</span>
      <span className="mt-2 line-clamp-2 text-xs font-bold uppercase tracking-wider text-slate-400">{resolvedAlt}</span>
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
  open = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  open?: boolean;
}) {
  const { playSound } = useStore();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          play8BitSound("click");
          playSound?.("click");
          onClose();
        }
      }}
    >
      <div className={`glass fade-up my-6 w-full rounded-2xl p-6 shadow-2xl shadow-black/60 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={() => {
              play8BitSound("click");
              playSound?.("click");
              onClose();
            }}
            className="pixel-btn rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Закрыть"
          >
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

