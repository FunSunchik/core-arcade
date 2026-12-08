"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import {
  ACHIEVEMENTS,
  formatMinutes,
  formatPrice,
  type AppLanguage,
} from "@/lib/types";
import { Cover, Modal } from "./ui";
import { Arkie } from "./Arkie";

const PRESENCE_META: Record<string, { label: string; color: string }> = {
  online: { label: "В сети", color: "#22c55e" },
  playing: { label: "В игре", color: "#38bdf8" },
  sleep: { label: "Спит 💤", color: "#eab308" },
};

/* ============================================================================
   1. ОКНО ВХОДА И РЕГИСТРАЦИИ (AuthModal)
============================================================================ */
export function AuthModal() {
  const {
    authMode,
    setAuthMode,
    login,
    startRegistration,
    verifyRegistration,
    resendCode,
    playSound,
  } = useStore();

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
      title={
        isLogin
          ? "Вход в аккаунт CoreArcade"
          : step === "form"
          ? "Регистрация игрока"
          : "Подтверждение почты"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {step === "form" ? (
          <>
            {!isLogin && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Никнейм
                </label>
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
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Электронная почта
              </label>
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
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Пароль
              </label>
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
              <span className="font-semibold text-sky-300">{email}</span>.
              Введите его ниже:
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
              <button
                type="button"
                onClick={() => setStep("form")}
                className="text-slate-400 hover:text-white"
              >
                ← Изменить почту
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleResend}
                className="font-semibold text-sky-400 hover:text-sky-300"
              >
                Отправить код ещё раз
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          {busy
            ? "Подождите..."
            : isLogin
            ? "Войти"
            : step === "form"
            ? "Получить код"
            : "Подтвердить и создать аккаунт"}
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

/* ============================================================================
   2. КОРЗИНА ПОКУПОК (CartModal)
============================================================================ */
export function CartModal() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    games,
    currentUser,
    removeFromCart,
    clearCart,
    checkoutCart,
    setAuthMode,
    playSound,
  } = useStore();

  const [promo, setPromo] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [error, setError] = useState("");

  if (!cartOpen) return null;

  const cartGames = cart
    .map((id) => games.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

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
    if (!res.ok) {
      setError(res.error || "Не удалось оформить заказ.");
    } else {
      setCartOpen(false);
    }
  }

  return (
    <Modal
      open={true}
      onClose={() => setCartOpen(false)}
      title={`🛒 Корзина (${cartGames.length})`}
      wide
    >
      <div className="space-y-4">
        {cartGames.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-10 text-center">
            <div className="text-3xl">🛍️</div>
            <p className="mt-2 text-sm font-semibold text-white">
              Ваша корзина пуста
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Добавьте понравившиеся игры из витрины, чтобы получить их в библиотеку.
            </p>
          </div>
        ) : (
          <>
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {cartGames.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg">
                      <Cover game={g} variant="poster" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {g.title}
                      </div>
                      <div className="text-xs text-slate-400">
                        {g.genre} • {g.studio}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-extrabold text-sky-300">
                      {g.price === 0 ? "Бесплатно (0 ₽)" : formatPrice(g.price)}
                    </span>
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
                <span className="text-sky-300">
                  {total === 0 ? "0 ₽ (Бесплатно)" : formatPrice(total)}
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={clearCart}
                className="rounded-xl border border-white/10 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Очистить корзину
              </button>

              {currentUser ? (
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-300"
                >
                  {total === 0
                    ? "✅ Получить бесплатно"
                    : `💳 Оплатить ${formatPrice(total)}`}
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

/* ============================================================================
   3. ЧЕК ПОСЛЕ ПОКУПКИ (ReceiptModal)
============================================================================ */
export function ReceiptModal() {
  const { lastReceipt, clearReceipt, setView } = useStore();

  if (!lastReceipt) return null;

  return (
    <Modal
      open={true}
      onClose={clearReceipt}
      title="🧾 Чек о покупке CoreArcade"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-center">
          <div className="text-2xl">🎉</div>
          <div className="mt-1 text-base font-extrabold text-white">
            Спасибо за покупку!
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
            Чек № {lastReceipt.id} •{" "}
            {new Date(lastReceipt.createdAt).toLocaleString("ru-RU")}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
          {lastReceipt.items.map((item) => (
            <div
              key={item.gameId}
              className="flex items-center justify-between text-xs"
            >
              <span className="font-semibold text-slate-200">{item.title}</span>
              <span className="font-mono text-sky-300">
                {formatPrice(item.price)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
            <span>Оплачено</span>
            <span className="text-emerald-400">
              {formatPrice(lastReceipt.total)}
            </span>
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

/* ============================================================================
   4. ПРОФИЛЬ ИГРОКА (ProfileModal)
============================================================================ */
export function ProfileModal() {
  const {
    currentUser,
    profileOpen,
    setProfileOpen,
    games,
    unlockedAchievements,
    presenceStatus,
    arkieJoke,
    nextArkieJoke,
    logout,
    openGame,
  } = useStore();

  const [tab, setTab] = useState<"overview" | "achievements">("overview");

  if (!profileOpen || !currentUser) return null;

  const totalSeconds = Object.values(currentUser.playtime).reduce(
    (a, b) => a + b,
    0
  );
  const ownedGames = games.filter((g) => currentUser.library.includes(g.id));
  const statusInfo = PRESENCE_META[presenceStatus] || PRESENCE_META.online;

  return (
    <Modal
      open={true}
      onClose={() => setProfileOpen(false)}
      title="👤 Профиль игрока"
      wide
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/90 p-4">
          <div className="flex items-center gap-3.5">
            <div className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-xl font-black text-white">
              {currentUser.nickname.slice(0, 2).toUpperCase()}
              <span
                className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-slate-950"
                style={{ backgroundColor: statusInfo.color }}
                title={statusInfo.label}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-white">
                  {currentUser.nickname}
                </h3>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                  {statusInfo.label}
                </span>
              </div>
              <p className="text-xs text-slate-400">{currentUser.email}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                На платформе с{" "}
                {new Date(currentUser.createdAt).toLocaleDateString("ru-RU")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
          >
            Выйти из аккаунта
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-white">
              {ownedGames.length}
            </div>
            <div className="text-[11px] text-slate-400">Игр в библиотеке</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-sky-300">
              {formatMinutes(totalSeconds)} мин
            </div>
            <div className="text-[11px] text-slate-400">Наиграно времени</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-lg font-extrabold text-amber-300">
              {unlockedAchievements.length} / {ACHIEVEMENTS.length}
            </div>
            <div className="text-[11px] text-slate-400">Достижений</div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              tab === "overview"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            Мои игры ({ownedGames.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("achievements")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              tab === "achievements"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            Достижения ({unlockedAchievements.length})
          </button>
        </div>

        {tab === "overview" ? (
          ownedGames.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              У вас пока нет игр в библиотеке. Добавьте первую игру в магазине!
            </p>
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
                  <span className="truncate text-xs font-bold text-white">
                    {g.title}
                  </span>
                  <span className="ml-2 shrink-0 text-[11px] text-sky-300">
                    {formatMinutes(currentUser.playtime[g.id] || 0)} мин
                  </span>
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
                  className={`flex items-center gap-3 rounded-xl border p-2.5 ${
                    done
                      ? "border-amber-400/30 bg-amber-500/10"
                      : "border-white/5 bg-white/[0.02] opacity-50"
                  }`}
                >
                  <span className="text-xl">{ach.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {ach.title}
                    </div>
                    <div className="text-[11px] text-slate-400">{ach.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/20 bg-sky-500/10 p-3">
          <div className="flex items-center gap-2.5">
            <Arkie mood="happy" size={34} />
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

/* ============================================================================
   5. НАСТРОЙКИ ПЛАТФОРМЫ (SettingsModal)
============================================================================ */
export function SettingsModal() {
  const { settings, updateSettings, settingsOpen, setSettingsOpen, playSound } =
    useStore();

  if (!settingsOpen) return null;

  return (
    <Modal
      open={true}
      onClose={() => setSettingsOpen(false)}
      title="⚙️ Настройки CoreArcade"
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Язык интерфейса
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(["ru", "en"] as AppLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  updateSettings({ language: lang });
                  playSound("click");
                }}
                className={`rounded-xl border py-2 text-xs font-bold transition ${
                  settings.language === lang
                    ? "border-sky-400 bg-sky-500/20 text-white"
                    : "border-white/10 bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                {lang === "ru" ? "🇷🇺 Русский" : "🇬🇧 English"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Страна
            </label>
            <input
              type="text"
              value={settings.country}
              onChange={(e) => updateSettings({ country: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Регион серверов
            </label>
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
            <div className="text-xs font-bold text-white">
              8-bit звуки интерфейса
            </div>
            <div className="text-[11px] text-slate-400">
              Звуковые эффекты при кликах, покупках и запуске игр
            </div>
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
            <div className="text-xs font-bold text-white">
              Аркадный стиль кнопок
            </div>
            <div className="text-[11px] text-slate-400">
              Ретро-оформление акцентов и карточек витрины
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.pixelButtons}
            onChange={(e) => updateSettings({ pixelButtons: e.target.checked })}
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

/* ============================================================================
   6. БЫСТРЫЙ ПОИСК (SearchModal — Ctrl+K)
============================================================================ */
export function SearchModal() {
  const { games, searchOpen, setSearchOpen, openGame } = useStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (searchOpen) setQuery("");
  }, [searchOpen]);

  if (!searchOpen) return null;

  const q = query.trim().toLowerCase();
  const results = games.filter(
    (g) =>
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.genre.toLowerCase().includes(q) ||
      g.studio.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q)
  );

  return (
    <Modal
      open={true}
      onClose={() => setSearchOpen(false)}
      title="🔍 Быстрый поиск по каталогу (Ctrl + K)"
      wide
    >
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
            <p className="py-8 text-center text-xs text-slate-400">
              По запросу «{query}» ничего не найдено.
            </p>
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
                    <div className="truncate text-sm font-bold text-white">
                      {g.title}
                    </div>
                    <div className="text-xs text-slate-400">
                      {g.genre} • {g.studio} • {g.year}
                    </div>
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

/* ============================================================================
   7. НОВОСТИ ПЛАТФОРМЫ (NewsModal)
============================================================================ */
export function NewsModal() {
  const { news, newsOpen, setNewsOpen, markNewsRead } = useStore();

  useEffect(() => {
    if (newsOpen) markNewsRead();
  }, [newsOpen]);

  if (!newsOpen) return null;

  return (
    <Modal
      open={true}
      onClose={() => setNewsOpen(false)}
      title="📰 Новости и обновления CoreArcade"
      wide
    >
      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {news.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-white/10 bg-slate-900/85 p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                {item.badge}
              </span>
              <span className="text-[11px] text-slate-400">{item.date}</span>
            </div>
            <h4 className="text-sm font-extrabold text-white">{item.title}</h4>
            <p className="text-xs leading-relaxed text-slate-300">{item.text}</p>
          </div>
        ))}
      </div>
    </Modal>
  );
}

/* ============================================================================
   8. ПОДДЕРЖКА И ПОМОЩНИК АРКИ (SupportModal)
============================================================================ */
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
    if (!res.ok) {
      setError(res.error || "Ошибка отправки.");
    } else {
      setSent(true);
    }
  }

  return (
    <Modal
      open={true}
      onClose={() => setSupportOpen(false)}
      title="💬 Поддержка CoreArcade"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-sky-400/20 bg-sky-500/10 p-3">
          <Arkie mood="happy" size={38} />
          <p className="text-xs text-slate-200">
            Привет! Я робот Арки. Если возникла проблема с запуском игры,
            покупкой или аккаунтом — напиши нам, и мы поможем!
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center space-y-2">
            <div className="text-2xl">✅</div>
            <div className="text-sm font-bold text-white">
              Обращение успешно отправлено!
            </div>
            <p className="text-xs text-slate-300">
              Команда CoreArcade рассмотрит его в ближайшее время.
            </p>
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
              <option value="Проблема с запуском игры">
                Проблема с запуском игры
              </option>
              <option value="Покупка и библиотека">Покупка и библиотека</option>
              <option value="Предложение для платформы">
                Предложение для платформы
              </option>
            </select>

            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Опишите ваш вопрос или ситуацию..."
              className="w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-xs text-white outline-none focus:border-sky-400"
            />

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              Отправить обращение
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}

/* ============================================================================
   9. СКРЫТЫЙ ВХОД В ПАНЕЛЬ АДМИНИСТРАТОРА (AdminLoginModal)
============================================================================ */
export function AdminLoginModal() {
  const { adminLoginOpen, setAdminLoginOpen, adminLogin } = useStore();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (adminLoginOpen) {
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
      const ok = await adminLogin(password);
      if (ok) {
        setAdminLoginOpen(false);
      } else {
        setError("Неверный пароль администратора.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={true}
      onClose={() => setAdminLoginOpen(false)}
      title="🔐 Вход в панель управления"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Введите пароль администратора"
          className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
        />
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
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

/* ============================================================================
   10. НАСТРОЙКИ EMAILJS (EmailSettingsModal)
============================================================================ */
export function EmailSettingsModal() {
  const {
    emailSettingsOpen,
    setEmailSettingsOpen,
    emailjs,
    saveEmailjs,
  } = useStore();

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
    <Modal
      open={true}
      onClose={() => setEmailSettingsOpen(false)}
      title="✉️ Настройки отправки писем (EmailJS)"
    >
      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Public Key
          </label>
          <input
            type="text"
            value={publicKey}
            onChange={(e) => setPublicKey(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Service ID
          </label>
          <input
            type="text"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Template ID
          </label>
          <input
            type="text"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
        >
          Сохранить настройки
        </button>
      </form>
    </Modal>
  );
}

