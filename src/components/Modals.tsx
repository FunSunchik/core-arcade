"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import {
  ACHIEVEMENTS,
  ADVENT_REWARDS,
  formatMinutes,
  formatPrice,
  type AppLanguage,
  type ArkieCostume,
  type MenuBackground,
  type Sticker,
} from "@/lib/types";
import { Cover, Modal } from "./ui";
import { Arkie } from "./Arkie";

const PRESENCE_META: Record<string, { label: string; color: string }> = {
  online: { label: "В сети", color: "#22c55e" },
  playing: { label: "В игре", color: "#38bdf8" },
  sleep: { label: "Спит 💤", color: "#eab308" },
};

/* ──────────────────────────────────────────────────────────────────────────
   Плашка про CoreCoins (v4.0)
   ────────────────────────────────────────────────────────────────────────── */
function CoreCoinsNotice() {
  return (
    <div className="rounded-xl border border-amber/30 bg-amber/10 p-3 text-xs text-amber-200">
      ⚠️ Пополнение за реальные деньги появится в будущих обновлениях.
      <br />
      CoreCoins зарабатываются только в <b>Адвент-календаре</b> и за <b>достижения</b>.
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   1. AuthModal — вход и регистрация (v3.0, без изменений)
   ══════════════════════════════════════════════════════════════════════════ */
export function AuthModal() {
  const { authMode, setAuthMode, login, startRegistration, verifyRegistration, resendCode, playSound } = useStore();
  const [step, setStep] = useState<"form" | "code">("form");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStep("form");
    setError("");
    setCode("");
  }, [authMode]);

  if (!authMode) return null;
  const isLogin = authMode === "login";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isLogin) {
        const res = await login(email, password);
        if (!res.ok) setError(res.error || "Ошибка входа.");
        else setAuthMode(null);
      } else if (step === "form") {
        const res = await startRegistration(nickname, email, password);
        if (!res.ok) setError(res.error || "Ошибка регистрации.");
        else setStep("code");
      } else {
        const res = verifyRegistration(code);
        if (!res.ok) setError(res.error || "Неверный код.");
        else setAuthMode(null);
      }
    } finally {
      setBusy(false);
    }
  }
  async function handleResend() {
    setError("");
    setBusy(true);
    try {
      const res = await resendCode();
      if (!res.ok) setError(res.error || "Не удалось отправить код.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={true}
      onClose={() => setAuthMode(null)}
      title={isLogin ? "Вход в аккаунт CoreArcade" : step === "form" ? "Регистрация игрока" : "Подтверждение почты"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {step === "form" ? (
          <>
            {!isLogin && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Никнейм</label>
                <input
                  type="text"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Например: CyberPlayer"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Электронная почта</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Пароль</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-300">
              Мы отправили 6-значный код подтверждения на{" "}
              <span className="font-semibold text-sky-300">{email}</span>. Введите его ниже:
            </p>
            <input
              type="text"
              required
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="w-full rounded-xl border border-sky-400/40 bg-slate-900 px-4 py-3 text-center font-mono text-xl tracking-[0.35em] text-white outline-none focus:border-sky-400"
            />
            <div className="flex items-center justify-between text-xs">
              <button type="button" onClick={() => setStep("form")} className="text-slate-400 hover:text-white">
                ← Изменить почту
              </button>
              <button type="button" disabled={busy} onClick={handleResend} className="font-semibold text-sky-400 hover:text-sky-300">
                Отправить код ещё раз
              </button>
            </div>
          </div>
        )}
        {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</div>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          {busy ? "Подождите..." : isLogin ? "Войти" : step === "form" ? "Получить код" : "Подтвердить и создать аккаунт"}
        </button>
        {step === "form" && (
          <div className="pt-1 text-center text-xs text-slate-400">
            {isLogin ? "Ещё нет аккаунта? " : "Уже зарегистрированы? "}
            <button
              type="button"
              onClick={() => {
                playSound("click");
                setAuthMode(isLogin ? "register" : "login");
              }}
              className="font-semibold text-sky-400 hover:underline"
            >
              {isLogin ? "Зарегистрироваться" : "Войти"}
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   2. CartModal — корзина (v3.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function CartModal() {
  const { cart, cartOpen, setCartOpen, games, currentUser, removeFromCart, clearCart, checkoutCart, setAuthMode, playSound } = useStore();
  const [promo, setPromo] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [error, setError] = useState("");

  if (!cartOpen) return null;
  const cartGames = cart.map((id) => games.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => Boolean(g));
  const subtotal = cartGames.reduce((sum, g) => sum + (g.price || 0), 0);
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const total = Math.max(0, subtotal - discount);

  function handleApplyPromo() {
    if (promo.trim().toUpperCase() === "ARCADE10") {
      setPromoApplied(true);
      setError("");
      playSound("coin");
    } else {
      setError("Промокод не найден (попробуйте ARCADE10).");
      playSound("error");
    }
  }
  function handleCheckout() {
    setError("");
    const res = checkoutCart();
    if (!res.ok) setError(res.error || "Не удалось оформить заказ.");
    else setCartOpen(false);
  }

  return (
    <Modal open={true} onClose={() => setCartOpen(false)} title={`🛒 Корзина (${cartGames.length})`} wide>
      <div className="space-y-4">
        {cartGames.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-10 text-center">
            <div className="text-3xl">🛍️</div>
            <p className="mt-2 text-sm font-semibold text-white">Ваша корзина пуста</p>
            <p className="mt-1 text-xs text-slate-400">Добавьте понравившиеся игры из витрины.</p>
          </div>
        ) : (
          <>
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {cartGames.map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg">
                      <Cover game={g} variant="poster" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{g.title}</div>
                      <div className="text-xs text-slate-400">{g.genre} · {g.studio}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-extrabold text-sky-300">{g.price === 0 ? "Бесплатно (0 ₽)" : formatPrice(g.price)}</span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(g.id)}
                      className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                      title="Убрать из корзины"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {subtotal > 0 && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                  placeholder="Промокод (например: ARCADE10)"
                  className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                >
                  Применить
                </button>
              </div>
            )}
            <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Подытог ({cartGames.length} шт.)</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {promoApplied && (
                <div className="flex justify-between text-emerald-400">
                  <span>Скидка по промокоду ARCADE10 (10%)</span>
                  <span>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                <span>Итого к оплате</span>
                <span className="text-sky-300">{total === 0 ? "0 ₽ (Бесплатно)" : formatPrice(total)}</span>
              </div>
            </div>
            {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</div>}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button type="button" onClick={clearCart} className="rounded-xl border border-white/10 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5">
                Очистить корзину
              </button>
              {currentUser ? (
                <button type="button" onClick={handleCheckout} className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-300">
                  {total === 0 ? "✅ Получить бесплатно" : `💳 Оплатить ${formatPrice(total)}`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setAuthMode("login");
                  }}
                  className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
                >
                  Войти для оформления
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   3. ReceiptModal — чек (v3.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function ReceiptModal() {
  const { lastReceipt, clearReceipt, setView } = useStore();
  if (!lastReceipt) return null;
  return (
    <Modal open={true} onClose={clearReceipt} title="🧾 Чек о покупке CoreArcade">
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-center">
          <div className="text-2xl">🎉</div>
          <div className="mt-1 text-base font-extrabold text-white">Спасибо за покупку!</div>
          <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
            Чек № {lastReceipt.id} · {new Date(lastReceipt.createdAt).toLocaleString("ru-RU")}
          </div>
        </div>
        <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
          {lastReceipt.items.map((item) => (
            <div key={item.gameId} className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">{item.title}</span>
              <span className="font-mono text-sky-300">{formatPrice(item.price)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
            <span>Оплачено</span>
            <span className="text-emerald-400">{formatPrice(lastReceipt.total)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            clearReceipt();
            setView("library");
          }}
          className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
        >
          Перейти в мою библиотеку →
        </button>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   4. ProfileModal — профиль (v3.0 + v4.0 CoreCoins)
   ══════════════════════════════════════════════════════════════════════════ */
export function ProfileModal() {
  const { currentUser, profileOpen, setProfileOpen, games, unlockedAchievements, presenceStatus, arkieJoke, nextArkieJoke, logout, openGame } = useStore();
  const [tab, setTab] = useState<"overview" | "achievements">("overview");
  if (!profileOpen || !currentUser) return null;
  const totalSeconds = Object.values(currentUser.playtime).reduce((a, b) => a + b, 0);
  const ownedGames = games.filter((g) => currentUser.library.includes(g.id));
  const statusInfo = PRESENCE_META[presenceStatus] || PRESENCE_META.online;

  return (
    <Modal open={true} onClose={() => setProfileOpen(false)} title="👤 Профиль игрока" wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/90 p-4">
          <div className="flex items-center gap-3.5">
            <div className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-xl font-black text-white">
              {currentUser.nickname.slice(0, 2).toUpperCase()}
              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-slate-950" style={{ backgroundColor: statusInfo.color }} title={statusInfo.label} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-white">{currentUser.nickname}</h3>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">{statusInfo.label}</span>
              </div>
              <p className="text-xs text-slate-400">{currentUser.email}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                На платформе с {new Date(currentUser.createdAt).toLocaleDateString("ru-RU")}
              </p>
            </div>
          </div>
          <button type="button" onClick={logout} className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20">
            Выйти из аккаунта
          </button>
        </div>

        {/* v4.0 — CoreCoins баланс */}
        <div className="rounded-xl border border-amber/30 bg-gradient-to-r from-amber/15 to-orange-400/10 p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber">Валюта CoreCoins</div>
              <div className="mt-0.5 text-2xl font-black tabular-nums text-amber">{currentUser.coreCoins} 🪙</div>
            </div>
            <Arkie mood="stars" size={44} costume={currentUser.inventory?.equippedCostume ?? undefined} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-white">{ownedGames.length}</div>
            <div className="text-[11px] text-slate-400">Игр в библиотеке</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-sky-300">{formatMinutes(totalSeconds)} мин</div>
            <div className="text-[11px] text-slate-400">Наиграно времени</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-amber-300">{unlockedAchievements.length} / {ACHIEVEMENTS.length}</div>
            <div className="text-[11px] text-slate-400">Достижений</div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${tab === "overview" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:bg-white/5"}`}
          >
            Мои игры ({ownedGames.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("achievements")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${tab === "achievements" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:bg-white/5"}`}
          >
            Достижения ({unlockedAchievements.length})
          </button>
        </div>

        {tab === "overview" ? (
          ownedGames.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">У вас пока нет игр в библиотеке. Добавьте первую игру в магазине!</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-56 overflow-y-auto pr-1">
              {ownedGames.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    openGame(g.id);
                  }}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 p-2.5 text-left hover:border-sky-400/40"
                >
                  <span className="truncate text-xs font-bold text-white">{g.title}</span>
                  <span className="ml-2 shrink-0 text-[11px] text-sky-300">{formatMinutes(currentUser.playtime[g.id] || 0)} мин</span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-60 overflow-y-auto pr-1">
            {ACHIEVEMENTS.map((ach) => {
              const done = unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-center gap-3 rounded-xl border p-2.5 ${done ? "border-amber-400/30 bg-amber-500/10" : "border-white/5 bg-white/[0.02] opacity-50"}`}
                >
                  <span className="text-xl">{ach.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-white">{ach.title}</div>
                    <div className="text-[11px] text-slate-400">{ach.desc}</div>
                    {done && <div className="mt-0.5 text-[10px] font-bold text-amber">+30 🪙</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/20 bg-sky-500/10 p-3">
          <div className="flex items-center gap-2.5">
            <Arkie mood="happy" size={34} costume={currentUser.inventory?.equippedCostume ?? undefined} />
            <p className="text-xs text-slate-200">{arkieJoke}</p>
          </div>
          <button
            type="button"
            onClick={nextArkieJoke}
            className="shrink-0 rounded-lg border border-sky-400/30 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/20"
          >
            Ещё шутку
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   5. SettingsModal — настройки (v4.0: + переключатель снега)
   ══════════════════════════════════════════════════════════════════════════ */
export function SettingsModal() {
  const { settings, updateSettings, settingsOpen, setSettingsOpen, playSound } = useStore();
  if (!settingsOpen) return null;
  return (
    <Modal open={true} onClose={() => setSettingsOpen(false)} title="⚙️ Настройки CoreArcade">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Язык интерфейса</label>
          <div className="grid grid-cols-2 gap-2">
            {(["ru", "en"] as AppLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  updateSettings({ language: lang });
                  playSound("click");
                }}
                className={`rounded-xl border py-2 text-xs font-bold transition ${settings.language === lang ? "border-sky-400 bg-sky-500/20 text-white" : "border-white/10 bg-slate-900 text-slate-400 hover:text-white"}`}
              >
                {lang === "ru" ? "🇷🇺 Русский" : "🇬🇧 English"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Страна</label>
            <input
              type="text"
              value={settings.country}
              onChange={(e) => updateSettings({ country: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Регион серверов</label>
            <input
              type="text"
              value={settings.region}
              onChange={(e) => updateSettings({ region: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>
        </div>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 p-3">
          <div>
            <div className="text-xs font-bold text-white">8-bit звуки интерфейса</div>
            <div className="text-[11px] text-slate-400">Звуковые эффекты при кликах, покупках и запуске игр</div>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
            className="h-4 w-4 accent-sky-400"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 p-3">
          <div>
            <div className="text-xs font-bold text-white">Аркадный стиль кнопок</div>
            <div className="text-[11px] text-slate-400">Ретро-оформление акцентов и карточек витрины</div>
          </div>
          <input
            type="checkbox"
            checked={settings.pixelButtons}
            onChange={(e) => updateSettings({ pixelButtons: e.target.checked })}
            className="h-4 w-4 accent-sky-400"
          />
        </label>
        {/* v4.0 — переключатель снега */}
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-sky-400/30 bg-gradient-to-r from-sky-500/10 to-indigo-500/10 p-3">
          <div>
            <div className="text-xs font-bold text-white">❄️ Зимний фестиваль (падающий снег)</div>
            <div className="text-[11px] text-slate-400">Анимация снежинок поверх всего интерфейса</div>
          </div>
          <input
            type="checkbox"
            checked={settings.snowEnabled}
            onChange={(e) => {
              updateSettings({ snowEnabled: e.target.checked });
              playSound("click");
            }}
            className="h-4 w-4 accent-sky-400"
          />
        </label>
        <button
          type="button"
          onClick={() => setSettingsOpen(false)}
          className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
        >
          Готово
        </button>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   6. SearchModal — быстрый поиск (v3.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function SearchModal() {
  const { games, searchOpen, setSearchOpen, openGame } = useStore();
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (searchOpen) setQuery("");
  }, [searchOpen]);
  if (!searchOpen) return null;
  const q = query.trim().toLowerCase();
  const results = games.filter(
    (g) => !q || g.title.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q) || g.studio.toLowerCase().includes(q) || g.description.toLowerCase().includes(q),
  );
  return (
    <Modal open={true} onClose={() => setSearchOpen(false)} title="🔍 Быстрый поиск по каталогу (Ctrl + K)" wide>
      <div className="space-y-3">
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Введите название игры, жанр или студию..."
          className="w-full rounded-xl border border-sky-400/40 bg-slate-900 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-400"
        />
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {results.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">По запросу «{query}» ничего не найдено.</p>
          ) : (
            results.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  openGame(g.id);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-2.5 text-left transition hover:border-sky-400/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg">
                    <Cover game={g} variant="poster" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">{g.title}</div>
                    <div className="text-xs text-slate-400">{g.genre} · {g.studio} · {g.year}</div>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-300">
                  {g.price === 0 ? "Бесплатно" : formatPrice(g.price)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   7. NewsModal — новости (v4.0: + картинки для кастомных новостей)
   ══════════════════════════════════════════════════════════════════════════ */
export function NewsModal() {
  const { news, newsOpen, setNewsOpen, markNewsRead } = useStore();
  useEffect(() => {
    if (newsOpen) markNewsRead();
  }, [newsOpen]);
  if (!newsOpen) return null;
  return (
    <Modal open={true} onClose={() => setNewsOpen(false)} title="📰 Новости и обновления CoreArcade" wide>
      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {news.map((item) => {
          const imgUrl = "imageUrl" in item ? (item as { imageUrl?: string }).imageUrl : undefined;
          return (
            <div key={item.id} className="rounded-2xl border border-white/10 bg-slate-900/85 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">{item.badge}</span>
                <span className="text-[11px] text-slate-400">{item.date}</span>
              </div>
              <h4 className="text-sm font-extrabold text-white">{item.title}</h4>
              {imgUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgUrl} alt="" className="w-full max-h-48 rounded-xl object-cover" />
              )}
              <p className="text-xs leading-relaxed text-slate-300">{item.text}</p>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   8. SupportModal — поддержка (v3.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function SupportModal() {
  const { supportOpen, setSupportOpen, currentUser, sendTicket } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Общий вопрос");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (supportOpen) {
      setError("");
      setSent(false);
      setMessage("");
    }
  }, [supportOpen]);
  if (!supportOpen) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const res = sendTicket(name, email, topic, message);
    if (!res.ok) setError(res.error || "Ошибка отправки.");
    else setSent(true);
  }

  return (
    <Modal open={true} onClose={() => setSupportOpen(false)} title="💬 Поддержка CoreArcade">
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-sky-400/20 bg-sky-500/10 p-3">
          <Arkie mood="happy" size={38} />
          <p className="text-xs text-slate-200">
            Привет! Я робот Арки. Если возникла проблема с запуском игры, покупкой или аккаунтом — напиши нам, и мы поможем!
          </p>
        </div>
        {sent ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center space-y-2">
            <div className="text-2xl">✅</div>
            <div className="text-sm font-bold text-white">Обращение успешно отправлено!</div>
            <p className="text-xs text-slate-300">Команда CoreArcade рассмотрит его в ближайшее время.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {!currentUser && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ваше имя"
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Почта для ответа"
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
            )}
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            >
              <option value="Общий вопрос">Общий вопрос</option>
              <option value="Проблема с запуском игры">Проблема с запуском игры</option>
              <option value="Покупка и библиотека">Покупка и библиотека</option>
              <option value="Предложение для платформы">Предложение для платформы</option>
            </select>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Опишите ваш вопрос или ситуацию..."
              className="w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-xs text-white outline-none focus:border-sky-400"
            />
            {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</div>}
            <button type="submit" className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400">
              Отправить обращение
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   9. AdminLoginModal — вход в админку (v4.0: + поле логина)
   ══════════════════════════════════════════════════════════════════════════ */
export function AdminLoginModal() {
  const { adminLoginOpen, setAdminLoginOpen, adminLogin } = useStore();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (adminLoginOpen) {
      setUsername("admin");
      setPassword("");
      setError("");
    }
  }, [adminLoginOpen]);
  if (!adminLoginOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const ok = await adminLogin(username, password);
      if (ok) setAdminLoginOpen(false);
      else setError("Неверные учётные данные администратора.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={true} onClose={() => setAdminLoginOpen(false)} title="🔐 Вход в панель управления">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Логин</label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Пароль</label>
          <input
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Введите пароль администратора"
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
          />
        </div>
        {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</div>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
        >
          {busy ? "Проверка..." : "Войти"}
        </button>
      </form>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   10. EmailSettingsModal — настройки EmailJS (v3.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function EmailSettingsModal() {
  const { emailSettingsOpen, setEmailSettingsOpen, emailjs, saveEmailjs } = useStore();
  const [publicKey, setPublicKey] = useState(emailjs.publicKey);
  const [serviceId, setServiceId] = useState(emailjs.serviceId);
  const [templateId, setTemplateId] = useState(emailjs.templateId);

  useEffect(() => {
    setPublicKey(emailjs.publicKey);
    setServiceId(emailjs.serviceId);
    setTemplateId(emailjs.templateId);
  }, [emailjs, emailSettingsOpen]);
  if (!emailSettingsOpen) return null;

  function handleSave(e: FormEvent) {
    e.preventDefault();
    saveEmailjs({ publicKey, serviceId, templateId });
    setEmailSettingsOpen(false);
  }

  return (
    <Modal open={true} onClose={() => setEmailSettingsOpen(false)} title="✉️ Настройки отправки писем (EmailJS)">
      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Public Key</label>
          <input
            type="text"
            value={publicKey}
            onChange={(e) => setPublicKey(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Service ID</label>
          <input
            type="text"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Template ID</label>
          <input
            type="text"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <button type="submit" className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400">
          Сохранить настройки
        </button>
      </form>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   11. AdventCalendarModal — Адвент-календарь (v4.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function AdventCalendarModal() {
  const { adventOpen, setAdventOpen, currentUser, openAdventDay, playSound } = useStore();
  if (!adventOpen) return null;

  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const today = now.getDate();
  const openedDays = currentUser?.openedAdventDays ?? [];

  function describeReward(day: number): string {
    const r = ADVENT_REWARDS[day];
    if (!r) return "";
    const parts: string[] = [];
    if (r.type === "coins") parts.push(`🪙 ${r.amount}`);
    else if (r.type === "costume") parts.push(`👕 ${r.itemId}`);
    else if (r.type === "background") parts.push(`🎨 ${r.itemId}`);
    else if (r.type === "sticker") parts.push(`🏷️ ${r.itemId}`);
    if (r.bonusItemType === "sticker" && r.bonusItemId) parts.push(`+ 🏷️ ${r.bonusItemId}`);
    if (r.bonusCoins) parts.push(`+ 🪙 ${r.bonusCoins}`);
    return parts.join(" · ");
  }

  function handleOpen(day: number) {
    if (!currentUser) {
      playSound("error");
      return;
    }
    const res = openAdventDay(day);
    if (!res.ok) playSound("error");
  }

  return (
    <Modal open={true} onClose={() => setAdventOpen(false)} title="🎄 Адвент-календарь CoreArcade" wide>
      <div className="space-y-4">
        <CoreCoinsNotice />
        {!isDecember ? (
          <div className="rounded-2xl border border-amber/30 bg-amber/10 p-6 text-center">
            <div className="text-4xl">🗓️</div>
            <p className="mt-3 text-sm font-bold text-white">Адвент-календарь доступен только в декабре</p>
            <p className="mt-1 text-xs text-slate-400">Возвращайтесь с 15 декабря, чтобы получать ежедневные подарки!</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Сегодня: <b className="text-white">{today} декабря</b></span>
              <span className="text-slate-400">
                Открыто: <b className="text-amber">{openedDays.length} / 17</b>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
              {Array.from({ length: 17 }, (_, i) => 15 + i).map((day) => {
                const opened = openedDays.includes(day);
                const canOpen = !opened && today >= day;
                const locked = !opened && today < day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => canOpen && handleOpen(day)}
                    disabled={!canOpen}
                    className={`relative aspect-square rounded-xl border p-2 text-center transition ${
                      opened
                        ? "border-emerald-400/40 bg-emerald-500/15 cursor-default"
                        : canOpen
                        ? "border-amber/50 bg-gradient-to-br from-amber/20 to-orange-400/15 hover:scale-105 hover:border-amber cursor-pointer"
                        : "border-white/10 bg-white/[0.03] opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div className={`text-lg font-black ${opened ? "text-emerald-300" : canOpen ? "text-amber" : "text-slate-500"}`}>
                      {day}
                    </div>
                    <div className="mt-0.5 text-[10px] leading-tight text-slate-300">{describeReward(day)}</div>
                    {opened && <div className="absolute right-1 top-1 text-sm">✅</div>}
                    {locked && <div className="absolute right-1 top-1 text-sm">🔒</div>}
                    {canOpen && <div className="absolute right-1 top-1 animate-pulse text-sm">🎁</div>}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   12. WardrobeModal — гардероб костюмов Арки (v4.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function WardrobeModal() {
  const { wardrobeOpen, setWardrobeOpen, currentUser, costumes, buyCostume, equipCostume, playSound } = useStore();
  if (!wardrobeOpen || !currentUser) return null;
  const inv = currentUser.inventory;

  return (
    <Modal open={true} onClose={() => setWardrobeOpen(false)} title="👕 Гардероб костюмов Арки" wide>
      <div className="space-y-4">
        <CoreCoinsNotice />
        <div className="flex items-center justify-between rounded-xl border border-amber/30 bg-amber/10 p-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber">Ваш баланс</div>
            <div className="text-xl font-black text-amber">{currentUser.coreCoins} 🪙</div>
          </div>
          <Arkie mood="cool" size={56} costume={inv.equippedCostume ?? undefined} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {costumes.map((c: ArkieCostume) => {
            const owned = inv.costumes.includes(c.id);
            const equipped = inv.equippedCostume === c.id;
            return (
              <div
                key={c.id}
                className={`rounded-2xl border p-3 text-center transition ${
                  equipped ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/10 bg-slate-900/80"
                }`}
              >
                <div className="flex h-20 items-center justify-center rounded-xl bg-slate-950/60">
                  <Arkie mood="happy" size={64} costume={c.id} />
                </div>
                <div className="mt-2 text-sm font-bold text-white">{c.name}</div>
                <div className="text-[11px] text-slate-400">{c.icon} · {c.price} 🪙</div>
                {equipped ? (
                  <div className="mt-2 rounded-lg bg-emerald-500/20 py-1.5 text-[11px] font-bold text-emerald-300">✅ Экипировано</div>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={() => {
                      equipCostume(c.id);
                      playSound("click");
                    }}
                    className="mt-2 w-full rounded-lg bg-sky-500/20 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30"
                  >
                    Надеть
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = buyCostume(c.id);
                      if (!res.ok) playSound("error");
                    }}
                    className="mt-2 w-full rounded-lg bg-amber/20 py-1.5 text-[11px] font-bold text-amber hover:bg-amber/30"
                  >
                    Купить за {c.price} 🪙
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   13. MenuDecorModal — фоны меню + стикеры с drag-and-drop (v4.0)
   ══════════════════════════════════════════════════════════════════════════ */
export function MenuDecorModal() {
  const {
    menuDecorOpen,
    setMenuDecorOpen,
    currentUser,
    backgrounds,
    stickers,
    buyBackground,
    equipBackground,
    buySticker,
    placeSticker,
    moveSticker,
    removeSticker,
    playSound,
  } = useStore();
  const [tab, setTab] = useState<"backgrounds" | "stickers">("backgrounds");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // ✅ useEffect ДО раннего return
  useEffect(() => {
    if (!draggingId) return;
    function onMove(e: MouseEvent) {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      moveSticker(draggingId, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
    }
    function onUp() {
      setDraggingId(null);
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [draggingId, moveSticker]);

  // ✅ Ранний return ПОСЛЕ всех хуков
  if (!menuDecorOpen || !currentUser) return null;

  const inv = currentUser.inventory;
  const equippedBg = backgrounds.find((b) => b.id === inv.equippedBackground);

  function handleStageMouseDown(e: React.MouseEvent, stickerId: string) {
    e.preventDefault();
    e.stopPropagation();
    setDraggingId(stickerId);
  }

  function handleStickerClick(stickerId: string) {
    if (draggingId) return;
    if (confirm("Удалить этот стикер с рабочего стола меню?")) {
      removeSticker(stickerId);
      playSound("click");
    }
  }

  return (
    <Modal open={true} onClose={() => setMenuDecorOpen(false)} title="🎨 Оформление меню" wide>
      <div className="space-y-4">
        <CoreCoinsNotice />
        <div className="flex items-center justify-between rounded-xl border border-amber/30 bg-amber/10 p-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber">Ваш баланс</div>
            <div className="text-xl font-black text-amber">{currentUser.coreCoins} 🪙</div>
          </div>
          <div className="text-xs text-slate-400">
            Фон: <b className="text-white">{equippedBg?.name || "Стандартный"}</b>
          </div>
        </div>

        {/* Превью рабочего стола со стикерами */}
        <div
          ref={stageRef}
          className="relative h-40 w-full overflow-hidden rounded-xl border border-white/15"
          style={{
            backgroundImage: equippedBg?.url ? `url(${equippedBg.url})` : "linear-gradient(135deg, #1c2541, #0b132b)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {inv.placedStickers.map((p) => {
            const s = stickers.find((x) => x.id === p.stickerId);
            if (!s) return null;
            const isImg = s.url.startsWith("data:") || s.url.startsWith("http");
            return (
              <div
                key={p.stickerId}
                onMouseDown={(e) => handleStageMouseDown(e, p.stickerId)}
                onClick={() => handleStickerClick(p.stickerId)}
                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab select-none text-3xl active:cursor-grabbing"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                title="Перетащите, чтобы переместить. Клик — удалить."
              >
                {isImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.url} alt={s.name} className="h-10 w-10 object-contain" draggable={false} />
                ) : (
                  <span>{s.url}</span>
                )}
              </div>
            );
          })}
          {inv.placedStickers.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Купите стикеры и разместите их здесь
            </div>
          )}
        </div>

        <div className="flex gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setTab("backgrounds")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${tab === "backgrounds" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:bg-white/5"}`}
          >
            🎨 Фоны ({backgrounds.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("stickers")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${tab === "stickers" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:bg-white/5"}`}
          >
            🏷️ Стикеры ({stickers.length})
          </button>
        </div>

        {tab === "backgrounds" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 max-h-64 overflow-y-auto pr-1">
            {backgrounds.map((b) => {
              const owned = inv.backgrounds.includes(b.id);
              const equipped = inv.equippedBackground === b.id;
              return (
                <div key={b.id} className={`rounded-xl border p-2 ${equipped ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/10 bg-slate-900/80"}`}>
                  <div
                    className="h-20 w-full rounded-lg bg-cover bg-center"
                    style={{ backgroundImage: b.url ? `url(${b.url})` : "linear-gradient(135deg, #1c2541, #0b132b)" }}
                  />
                  <div className="mt-2 text-xs font-bold text-white">{b.name}</div>
                  <div className="text-[10px] text-slate-400">{b.price} 🪙</div>
                  {equipped ? (
                    <div className="mt-1.5 rounded-lg bg-emerald-500/20 py-1 text-[11px] font-bold text-emerald-300">✅ Активен</div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        equipBackground(b.id);
                        playSound("click");
                      }}
                      className="mt-1.5 w-full rounded-lg bg-sky-500/20 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30"
                    >
                      Применить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const res = buyBackground(b.id);
                        if (!res.ok) playSound("error");
                      }}
                      className="mt-1.5 w-full rounded-lg bg-amber/20 py-1 text-[11px] font-bold text-amber hover:bg-amber/30"
                    >
                      Купить {b.price} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === "stickers" && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 max-h-64 overflow-y-auto pr-1">
            {stickers.map((s) => {
              const owned = inv.stickers.includes(s.id);
              const isImg = s.url.startsWith("data:") || s.url.startsWith("http");
              return (
                <div key={s.id} className="rounded-xl border border-white/10 bg-slate-900/80 p-2 text-center">
                  <div className="flex h-14 items-center justify-center rounded-lg bg-slate-950/60">
                    {isImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.url} alt={s.name} className="h-10 w-10 object-contain" />
                    ) : (
                      <span className="text-3xl">{s.url}</span>
                    )}
                  </div>
                  <div className="mt-1.5 text-[11px] font-bold text-white">{s.name}</div>
                  <div className="text-[10px] text-slate-400">{s.price} 🪙</div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        placeSticker(s.id, 50, 50);
                        playSound("coin");
                      }}
                      className="mt-1.5 w-full rounded-lg bg-sky-500/20 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30"
                    >
                      Разместить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const res = buySticker(s.id);
                        if (!res.ok) playSound("error");
                      }}
                      className="mt-1.5 w-full rounded-lg bg-amber/20 py-1 text-[11px] font-bold text-amber hover:bg-amber/30"
                    >
                      Купить {s.price} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
/* ══════════════════════════════════════════════════════════════════════════
   v5.0 — FramesModal: каталог рамок для аватара Арки
   ══════════════════════════════════════════════════════════════════════════ */
export function FramesModal() {
  const { framesOpen, setFramesOpen, currentUser, frames, buyFrame, setEquippedFrame, setTitle, playSound } = useStore();
  const [customTitle, setCustomTitle] = useState("");

  if (!framesOpen || !currentUser) return null;
  const inv = currentUser.frames || [];
  const equipped = currentUser.equippedFrame;
  const currentTitle = currentUser.title;

  return (
    <Modal open={true} onClose={() => setFramesOpen(false)} title="🖼️ Рамки и титулы" wide>
      <div className="space-y-4">
        <div className="rounded-xl border border-amber/30 bg-amber/10 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber">Ваш баланс</div>
          <div className="text-xl font-black text-amber">{currentUser.coreCoins} 🪙</div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-sky">Твой титул</p>
          <div className="mt-2 flex gap-2">
            <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder={currentTitle || "Введи свой титул..."} maxLength={30} className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky" />
            <button type="button" onClick={() => { setTitle(customTitle.trim() || null); setCustomTitle(""); playSound("click"); }} className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky hover:bg-sky-500/30">Сохранить</button>
          </div>
          {currentTitle && <div className="mt-2 text-xs text-slate-400">Сейчас: <span className="font-bold text-amber">{currentTitle}</span></div>}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {frames.map((f) => {
            const owned = inv.includes(f.id);
            const isEquipped = equipped === f.id;
            return (
              <div key={f.id} className={`rounded-2xl border p-3 text-center transition ${isEquipped ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/10 bg-slate-900/80"}`}>
                <div className="relative mx-auto h-16 w-16">
                  <div className={`absolute inset-0 rounded-full ${f.id === "bronze" ? "border-4 border-amber-700 shadow-[0_0_10px_#92400e]" : f.id === "silver" ? "border-4 border-slate-300 shadow-[0_0_10px_#cbd5e1]" : f.id === "gold" ? "border-4 border-amber-400 shadow-[0_0_15px_#fbbf24]" : f.id === "legendary" ? "border-4 border-purple-500 shadow-[0_0_20px_#a855f7] animate-pulse" : "border-2 border-white/20"}`} />
                  <div className="absolute inset-2 rounded-full bg-gradient-to-br from-sky/30 to-indigo-900/50" />
                </div>
                <div className="mt-2 text-xs font-bold text-white">{f.name}</div>
                <div className="text-[10px] text-slate-400">{f.price} 🪙</div>
                {isEquipped ? (
                  <div className="mt-1.5 rounded-lg bg-emerald-500/20 py-1 text-[11px] font-bold text-emerald-300">✅ Надета</div>
                ) : owned ? (
                  <button type="button" onClick={() => { setEquippedFrame(f.id); playSound("click"); }} className="mt-1.5 w-full rounded-lg bg-sky-500/20 py-1 text-[11px] font-bold text-sky hover:bg-sky-500/30">Надеть</button>
                ) : (
                  <button type="button" onClick={() => { const res = buyFrame(f.id, f.price); if (!res.ok) playSound("error"); }} className="mt-1.5 w-full rounded-lg bg-amber/20 py-1 text-[11px] font-bold text-amber hover:bg-amber/30">Купить {f.price} 🪙</button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}