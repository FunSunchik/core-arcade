"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export default function Header() {
  const {
    currentUser, view, setView, cart, setCartOpen, settings,
    setSearchOpen, setNewsOpen, setSupportOpen, setSettingsOpen,
    setAdminLoginOpen, isAdmin, adminLogout, unreadNewsCount,
    playSound, setProfileOpen, setAuthMode,
    setAdventOpen, setWardrobeOpen, setMenuDecorOpen, setFramesOpen,
  } = useStore();
  const isEn = settings?.language === "en";
  const [logoClicks, setLogoClicks] = useState(0);

  useEffect(() => {
    if (logoClicks >= 5) {
      setLogoClicks(0);
      setAdminLoginOpen(true);
      playSound("chest");
    }
  }, [logoClicks, setAdminLoginOpen, playSound]);

  function handleLogoClick() {
    setLogoClicks((c) => c + 1);
    setTimeout(() => setLogoClicks(0), 2000);
    if (view !== "store") {
      playSound("click");
      setView("store");
    }
  }

  const navItems = [
    { id: "store" as const, label: isEn ? "Store" : "Магазин", icon: "🏪" },
    { id: "library" as const, label: isEn ? "Library" : "Библиотека", icon: "🎮" },
    { id: "bundles" as const, label: isEn ? "Bundles" : "Наборы", icon: "📦" },
    { id: "feedback" as const, label: isEn ? "Community" : "Сообщество", icon: "💬" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-transparent backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
        {/* Логотип */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="flex items-center gap-2 text-left"
          title={isEn ? "CoreArcade Home" : "На главную CoreArcade"}
        >
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky to-indigo-600 text-lg shadow-lg shadow-sky/30">
            🎮
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-black leading-none text-white">
              Core<span className="text-sky">Arcade</span>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {isEn ? "Winter Festival" : "Зимний фестиваль"}
            </div>
          </div>
        </button>

        {/* Десктоп-навигация */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { playSound("click"); setView(item.id); }}
              className={`pixel-btn rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === item.id
                  ? "bg-sky/20 text-sky"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="mr-1">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Правая часть */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* CoreCoins */}
          {currentUser && (
            <div className="hidden items-center gap-1 rounded-lg border border-amber/30 bg-amber/10 px-2 py-1 sm:flex">
              <span className="text-sm">🪙</span>
              <span className="text-xs font-black text-amber">{currentUser.coreCoins}</span>
            </div>
          )}

          {/* Новости */}
          <button
            type="button"
            onClick={() => { playSound("click"); setNewsOpen(true); }}
            className="pixel-btn relative rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
            title={isEn ? "News" : "Новости"}
          >
            🔔
            {unreadNewsCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                {unreadNewsCount}
              </span>
            )}
          </button>

          {/* Корзина */}
          <button
            type="button"
            onClick={() => { playSound("click"); setCartOpen(true); }}
            className="pixel-btn relative rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
            title={isEn ? "Cart" : "Корзина"}
          >
            🛒
            {cart.length > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-sky-500 text-[10px] font-bold text-white">
                {cart.length}
              </span>
            )}
          </button>

          {/* Поиск */}
          <button
            type="button"
            onClick={() => { playSound("click"); setSearchOpen(true); }}
            className="pixel-btn hidden rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white sm:block"
            title={isEn ? "Search (Ctrl+K)" : "Поиск (Ctrl+K)"}
          >
            🔍
          </button>

          {/* v5.0 — Рамки */}
          {currentUser && (
            <button
              type="button"
              onClick={() => { playSound("click"); setFramesOpen(true); }}
              className="pixel-btn rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
              title="Рамки и титулы"
            >
              🖼️
            </button>
          )}

          {/* v4.0 — Адвент, Гардероб, Оформление */}
          {currentUser && (
            <>
              <button
                type="button"
                onClick={() => { playSound("click"); setAdventOpen(true); }}
                className="pixel-btn hidden rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white md:block"
                title="Адвент-календарь"
              >
                🎁
              </button>
              <button
                type="button"
                onClick={() => { playSound("click"); setWardrobeOpen(true); }}
                className="pixel-btn hidden rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white md:block"
                title="Гардероб"
              >
                👕
              </button>
              <button
                type="button"
                onClick={() => { playSound("click"); setMenuDecorOpen(true); }}
                className="pixel-btn hidden rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white md:block"
                title="Оформление"
              >
                🎨
              </button>
            </>
          )}
{/* v5.0 — Рамки и титулы */}
<button
  type="button"
  onClick={() => { playSound("click"); setFramesOpen(true); }}
  className="pixel-btn rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
  title="Рамки и титулы"
>
  🖼️
</button>

          {/* Настройки */}
          <button
            type="button"
            onClick={() => { playSound("click"); setSettingsOpen(true); }}
            className="pixel-btn rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
            title={isEn ? "Settings" : "Настройки"}
          >
            ⚙️
          </button>

          {/* Поддержка */}
          <button
            type="button"
            onClick={() => { playSound("click"); setSupportOpen(true); }}
            className="pixel-btn hidden rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white sm:block"
            title={isEn ? "Support" : "Поддержка"}
          >
            🎧
          </button>

          {/* Профиль / Вход */}
          {currentUser ? (
            <button
              type="button"
              onClick={() => { playSound("click"); setProfileOpen(true); }}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs font-bold text-white hover:bg-white/10"
              title={currentUser.nickname}
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-sky to-indigo-600 text-[10px] font-black">
                {currentUser.nickname.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{currentUser.nickname}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { playSound("click"); setAuthMode("login"); }}
              className="pixel-btn rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              {isEn ? "Sign in" : "Войти"}
            </button>
          )}

          {/* Админка */}
          {isAdmin && (
            <button
              type="button"
              onClick={adminLogout}
              className="pixel-btn rounded-lg border border-rose-500/30 bg-rose-500/15 px-2 py-1 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              title="Выйти из админки"
            >
              🛡️
            </button>
          )}
        </div>
      </div>
    </header>
  );
}