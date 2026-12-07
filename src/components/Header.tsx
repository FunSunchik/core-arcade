"use client";

import { useStore } from "@/lib/store";
import { type ViewId } from "@/lib/types";
import { Arkie } from "./Arkie";

const NAV: { id: ViewId; label: string }[] = [
  { id: "store", label: "Магазин игр" },
  { id: "library", label: "Мои игры" },
  { id: "timeline", label: "Хронология" },
  { id: "bundles", label: "Наборы" },
  { id: "feedback", label: "Отзывы и идеи" },
];

export default function Header() {
  const {
    view,
    setView,
    openGame,
    currentUser,
    setAuthMode,
    setProfileOpen,
    setSupportOpen,
    tickets,
    isAdmin,
    playing,
  } = useStore();

  const openTicketsCount = tickets.filter((t) => t.status === "open").length;

  function go(id: ViewId) {
    openGame(null);
    setView(id);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b132b]/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => go("store")}
          className="group flex items-center gap-2.5 text-left"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky/25 to-amber/25 ring-1 ring-sky/40 transition-transform group-hover:scale-105">
            <Arkie mood={isAdmin ? "support" : "happy"} size={34} />
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-tight text-white">
              Core<span className="text-sky">Arcade</span>
            </span>
            <span className="block text-[11px] font-medium text-muted">Игровая платформа</span>
          </span>
        </button>

        <nav aria-label="Разделы" className="order-3 flex w-full gap-1 overflow-x-auto pb-0.5 md:order-2 md:w-auto md:pb-0">
          {NAV.map((item) => {
            const active = view === item.id;
            const badge =
              item.id === "library" && currentUser ? currentUser.library.length : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-muted hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {item.label}
                {badge !== null && badge > 0 && (
                  <span className="rounded-full bg-sky/20 px-1.5 py-0.2 text-[11px] font-bold text-sky">
                    {badge}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[13px] hidden h-0.5 rounded-full bg-gradient-to-r from-sky to-amber md:block" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="order-2 flex items-center gap-2 md:order-3">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              isAdmin
                ? "border border-emerald/40 bg-emerald/15 text-emerald hover:bg-emerald/25"
                : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
            }`}
          >
            <span>🎧 Поддержка</span>
            {isAdmin && openTicketsCount > 0 && (
              <span className="rounded-full bg-amber px-1.5 py-0.5 text-[10px] font-black text-[#0b132b]">
                {openTicketsCount}
              </span>
            )}
          </button>

          {isAdmin && (
            <span className="hidden rounded-full border border-amber/40 bg-amber/15 px-2.5 py-1 text-[11px] font-bold text-amber sm:inline-block">
              Админ

</span>
          )}
          {currentUser ? (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-1 pl-1.5 pr-3 text-sm font-semibold text-white transition hover:border-sky/50 hover:bg-white/[0.08]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-sky to-amber text-xs font-extrabold text-[#0b132b]">
                {currentUser.nickname.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[110px] truncate">{currentUser.nickname}</span>
              {playing.length > 0 && (
                <span
                  title="Идёт учёт времени в игре"
                  className="h-2 w-2 rounded-full bg-emerald shadow-[0_0_8px_#34d399]"
                />
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Войти
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className="rounded-lg bg-gradient-to-r from-sky to-sky-dim px-3.5 py-1.5 text-sm font-bold text-[#0b132b] shadow-sm transition hover:brightness-110"
              >
                Регистрация
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}