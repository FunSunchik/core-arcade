"use client";

import { useEffect, useState } from "react";

export type ArkieMood = "happy" | "wink" | "stars" | "support" | "search" | "cool";

export function Arkie({ mood = "happy", size = 64 }: { mood?: ArkieMood; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true" className="shrink-0 drop-shadow-[0_0_12px_rgba(56,189,248,0.35)]">
      {/* Антенна-молния */}
      <path d="M60 8 L53 23 L62 23 L57 34 L69 20 L60 20 Z" fill="#f59e0b" />
      {/* Наушники */}
      <rect x="12" y="46" width="12" height="30" rx="6" fill="#38bdf8" />
      <rect x="96" y="46" width="12" height="30" rx="6" fill="#38bdf8" />
      <path d="M22 48 C22 24, 98 24, 98 48" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
      {/* Голова-корпус */}
      <rect x="22" y="34" width="76" height="56" rx="18" fill="#1c2541" stroke="#38bdf8" strokeWidth="3.5" />
      {/* Экран-визор */}
      <rect x="30" y="43" width="60" height="36" rx="11" fill="#0b132b" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />

      {/* Эмоции глаз */}
      {mood === "happy" && (
        <>
          <circle cx="46" cy="59" r="5" fill="#38bdf8" />
          <circle cx="74" cy="59" r="5" fill="#38bdf8" />
          <path d="M53 68 Q60 74 67 68" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {mood === "wink" && (
        <>
          <circle cx="46" cy="59" r="5" fill="#38bdf8" />
          <path d="M68 59 Q74 53 80 59" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M52 67 Q60 75 68 67" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {mood === "stars" && (
        <>
          <path d="M46 52 L48 57 L53 57 L49 60 L50 65 L46 62 L42 65 L43 60 L39 57 L44 57 Z" fill="#f59e0b" />
          <path d="M74 52 L76 57 L81 57 L77 60 L78 65 L74 62 L70 65 L71 60 L67 57 L72 57 Z" fill="#f59e0b" />
          <path d="M52 68 Q60 75 68 68" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {mood === "support" && (
        <>
          <circle cx="46" cy="58" r="4.5" fill="#34d399" />
          <circle cx="74" cy="58" r="4.5" fill="#34d399" />
          <path d="M54 68 L66 68" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
          {/* Гарнитура микрофона */}
          <path d="M98 72 Q92 84 72 80" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="80" r="3.5" fill="#f59e0b" />
        </>
      )}
      {mood === "search" && (
        <>
          <circle cx="46" cy="58" r="6.5" stroke="#38bdf8" strokeWidth="2.5" fill="rgba(56,189,248,0.15)" />
          <circle cx="74" cy="59" r="4.5" fill="#38bdf8" />
          <path d="M55 69 Q60 66 65 69" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {mood === "cool" && (
        <>
          <rect x="36" y="53" width="20" height="10" rx="3" fill="#f59e0b" />
          <rect x="64" y="53" width="20" height="10" rx="3" fill="#f59e0b" />
          <line x1="56" y1="57" x2="64" y2="57" stroke="#f59e0b" strokeWidth="3" />
          <path d="M53 69 Q60 74 67 69" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {/* Энергетическое ядро снизу */}
      <circle cx="60" cy="102" r="9" fill="#1c2541" stroke="#f59e0b" strokeWidth="2.5" />
      <circle cx="60" cy="102" r="4" fill="#38bdf8" />
    </svg>
  );
}

export function SplashScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("fade"), 750);
    const t2 = setTimeout(() => setPhase("gone"), 1150);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#0b132b] transition-opacity duration-400 ${

phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="relative flex flex-col items-center">
        <div className="absolute -inset-8 rounded-full bg-sky/20 blur-2xl animate-pulse" />
        <div className="animate-bounce">
          <Arkie mood="wink" size={104} />
        </div>
        <div className="mt-4 text-3xl font-black tracking-tight text-white">
          Core<span className="text-sky">Arcade</span>
        </div>
        <div className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-sky to-amber" />
        </div>
      </div>
    </div>
  );
}