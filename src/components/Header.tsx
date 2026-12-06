"use client";

import { useStore } from "@/lib/store";
import type { ViewId } from "@/lib/types";
import { Logo } from "./ui";

const NAV: { id: ViewId; label: string }[] = [
  { id: "store", label: "Магазин игр" },
  { id: "library", label: "Моя библиотека" },
  { id: "timeline", label: "Шкала истории" },
  { id: "bundles", label: "Собрать набор (Бандл)" },
  { id: "feedback", label: "Отзывы и идеи" },
];

export default function Header() {
  const { view, setView, openGame, currentUser, setAuthMode, setProfileOpen, logout } = useStore();

  const go = (v: ViewId) => {
    openGame(null);
    setView(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-night/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <button onClick={() => go("store")} className="flex items-center gap-2.5" aria-label="CoreArcade — на главную">
          <Logo />
          <span className="text-xl font-black tracking-tight text-white">
            Core<span className="text-sky">Arcade</span>
          </span>
        </button>

        <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto pb-1 lg:order-none lg:mx-0 lg:w-auto lg:flex-1 lg:pb-0">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                view === n.id ? "bg-sky/15 text-sky" : "text-slate-300 hover:bg-white/8 hover:text-white"
              }`}
            >
              {n.label}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {currentUser ? (
            <>
              <button onClick={() => setProfileOpen(true)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 py-1 pl-1 pr-3 hover:bg-white/10">
                <Avatar name={currentUser.nickname} />
                <span className="max-w-[110px] truncate text-sm font-semibold text-white">{currentUser.nickname}</span>
              </button>
              <button onClick={() => setProfileOpen(true)} className="btn btn-ghost hidden !py-2 sm:inline-flex">
                Личный кабинет
              </button>
              <button onClick={logout} className="btn btn-ghost !py-2">
                Выйти
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setAuthMode("login")} className="btn btn-ghost !py-2">
                Войти
              </button>
              <button onClick={() => setAuthMode("register")} className="btn btn-primary !py-2">
                Регистрация
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return (
    <span
      className="flex items-center justify-center rounded-lg font-black text-night"
      style={{ width: size, height: size, fontSize: size * 0.45, background: `linear-gradient(135deg, hsl(${h},90%,65%), hsl(${(h + 50) % 360},90%,55%))` }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
