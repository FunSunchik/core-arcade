"use client";

import { useRef } from "react";
import { useStore } from "@/lib/store";
import { type ViewId } from "@/lib/types";
import { Arkie } from "./Arkie";

const NAV_ITEMS: { id: ViewId; label: string; shortLabel: string; icon: string }[] = [
  { id: "store", label: "Магазин", shortLabel: "Магазин", icon: "🏪" },
  { id: "library", label: "Библиотека", shortLabel: "Игры", icon: "🎮" },
  { id: "bundles", label: "Наборы", shortLabel: "Наборы", icon: "📦" },
  { id: "feedback", label: "Сообщество", shortLabel: "Отзывы", icon: "💬" },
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
    setAdminLoginOpen,
    cart,
    setCartOpen,
    setSettingsOpen,
    setSearchOpen,
    setNewsOpen,
    unreadNewsCount,
    markNewsRead,
    presenceStatus,
    playing,
    games,
    playSound,
    settings,
  } = useStore();

  const logoClicks = useRef<{ count: number; last: number }>({ count: 0, last: 0 });

  function go(id: ViewId) {
    playSound("click");
    openGame(null);
    setView(id);
  }

  function handleLogoClick() {
    const now = Date.now();
    if (now - logoClicks.current.last > 1200) {
      logoClicks.current = { count: 1, last: now };
    } else {
      logoClicks.current = { count: logoClicks.current.count + 1, last: now };
    }
    if (logoClicks.current.count >= 5) {
      logoClicks.current = { count: 0, last: 0 };
      playSound("chest");
      setAdminLoginOpen(true);
      return;
    }
    go("store");
  }

  const activeGameTitle =
    playing.length > 0 ? games.find((g) => g.id === playing[0].gameId)?.title ?? "Игре" : null;

  const statusBadge =
    presenceStatus === "playing"
      ? { dot: "bg-emerald-400 shadow-[0_0_8px_#34d399]", label: `В игре: ${activeGameTitle}` }
      : presenceStatus === "sleep"
      ? { dot: "bg-amber", label: "Спит 💤" }
      : { dot: "bg-emerald-400", label: "В сети" };

  const pixelBtn = settings.pixelButtons !== false ? "pixel-btn" : "";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b132b]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={handleLogoClick}
            className="group flex shrink-0 items-center gap-2.5 text-left select-none"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky/25 to-amber/25 ring-1 ring-sky/40 transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <Arkie mood={presenceStatus === "sleep" ? "sleep" : "curious"} size={32} />
            </span>
            <span>
              <span className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-white">
                Core<span className="text-sky">Arcade</span>
                <span className="rounded bg-sky/15 px-1.5 py-0.5 text-[10px] font-bold text-sky">v3.0</span>
              </span>
              <span className="hidden text-[11px] font-medium text-slate-400 sm:block">Игровая платформа</span>
            </span>
          </button>

          <nav aria-label="Разделы" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              const badge = item.id === "library" && currentUser ? currentUser.library.length : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${pixelBtn} ${
                    active ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {badge !== null && badge > 0 && (
                    <span className="rounded-full bg-sky/20 px-1.5 py-0.2 text-[11px] font-bold text-sky">{badge}</span>
                  )}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-gradient-to-r from-sky to-amber" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                playSound("click");
                setSearchOpen(true);
              }}
              title="Быстрый поиск (Ctrl + K)"
              className={`flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-sky/40 hover:bg-white/10 ${pixelBtn}`}
            >
              <span>🔍</span>
              <span className="hidden md:inline">Поиск</span>
              <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound("coin");
                setCartOpen(true);
              }}
              title="Корзина покупок"
              className={`relative flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-bold text-white transition hover:border-amber/50 hover:bg-white/10 ${pixelBtn}`}
            >
              <span>🛒</span>
              <span className="hidden sm:inline">Корзина</span>
              {cart.length > 0 && (
                <span className="rounded-full bg-amber px-1.5 py-0.2 text-[10px] font-black text-[#0b132b]">
                  {cart.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound("click");
                markNewsRead();
                setNewsOpen(true);
              }}
              title="Новости платформы"
              aria-label="Новости платформы"
              className={`relative grid h-8 w-8 place-items-center rounded-lg border border-white/12 bg-white/[0.04] text-sm text-white transition hover:border-sky/40 hover:bg-white/10 ${pixelBtn}`}
            >
              <span>🔔</span>
              {unreadNewsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
                  {unreadNewsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound("click");
                setSupportOpen(true);
              }}
              title="Поддержка игроков"
              className={`hidden items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/10 sm:inline-flex ${pixelBtn}`}
            >
              <span>🎧</span>
              <span className="hidden xl:inline">Поддержка</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound("click");
                setSettingsOpen(true);
              }}
              title="Настройки платформы"
              aria-label="Настройки"
              className={`grid h-8 w-8 place-items-center rounded-lg border border-white/12 bg-white/[0.04] text-sm text-white transition hover:border-sky/40 hover:bg-white/10 ${pixelBtn}`}
            >
              ⚙️
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setProfileOpen(true);
                }}
                className={`flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] py-1 pl-1.5 pr-2.5 text-xs font-semibold text-white transition hover:border-sky/50 hover:bg-white/[0.1] sm:pr-3 sm:text-sm ${pixelBtn}`}
              >
                <span className="relative grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-sky to-amber text-xs font-extrabold text-[#0b132b]">
                  {currentUser.nickname.slice(0, 1).toUpperCase()}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0b132b] ${statusBadge.dot}`}
                  />
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">{currentUser.nickname}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setAuthMode("login");
                  }}
                  className={`rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:px-3 sm:text-sm ${pixelBtn}`}
                >
                  Войти
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound("coin");
                    setAuthMode("register");
                  }}
                  className={`hidden rounded-lg bg-gradient-to-r from-sky to-sky-dim px-3 py-1.5 text-xs font-bold text-[#0b132b] shadow-sm transition hover:brightness-110 sm:inline-block sm:text-sm ${pixelBtn}`}
                >
                  Регистрация
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside
        aria-label="Боковая навигация"
        className="fixed bottom-0 left-0 top-[57px] z-30 hidden w-[74px] flex-col items-center justify-between border-r border-white/10 bg-[#0b132b]/95 py-3 backdrop-blur-xl landscape:flex lg:!hidden"
      >
        <div className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex w-14 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-bold transition ${pixelBtn} ${
                  active ? "bg-sky/20 text-sky ring-1 ring-sky/40" : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              playSound("click");
              setSupportOpen(true);
            }}
            className={`flex w-14 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-bold text-slate-400 transition hover:bg-white/5 hover:text-white ${pixelBtn}`}
          >
            <span className="text-lg">🎧</span>
            <span>Помощь</span>
          </button>
        </div>
        <span title={statusBadge.label} className={`h-2.5 w-2.5 rounded-full ${statusBadge.dot}`} />
      </aside>

      <nav
        aria-label="Мобильная навигация"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/12 bg-[#0b132b]/95 px-1 py-1.5 backdrop-blur-xl portrait:grid landscape:hidden lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${pixelBtn} ${
                active ? "bg-sky/15 text-sky" : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            playSound("click");
            setSupportOpen(true);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-slate-400 transition hover:text-white ${pixelBtn}`}
        >
          <span className="text-base leading-none">🎧</span>
          <span className="truncate">Помощь</span>
        </button>
      </nav>
    </>
  );
}
