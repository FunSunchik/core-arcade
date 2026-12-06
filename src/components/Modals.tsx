"use client";

import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { formatMinutes, plural } from "@/lib/types";
import { Avatar } from "./Header";
import { Label, Modal } from "./ui";

function Steps({ step }: { step: number }) {
  const items = ["Данные", "Письмо", "Код"];
  return (
    <div className="mb-5 flex items-center gap-2">
      {items.map((t, i) => (
        <div key={t} className="flex flex-1 items-center gap-2">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              i + 1 < step ? "bg-emerald-400 text-night" : i + 1 === step ? "bg-sky text-night" : "bg-white/10 text-slate-400"
            }`}
          >
            {i + 1 < step ? "✓" : i + 1}
          </span>
          <span className={`text-xs ${i + 1 === step ? "text-white" : "text-slate-500"}`}>{t}</span>
          {i < items.length - 1 && <span className="h-px flex-1 bg-white/10" />}
        </div>
      ))}
    </div>
  );
}

export function AuthModal() {
  const { authMode, setAuthMode, login, startRegistration, verifyRegistration, resendCode } = useStore();
  const [step, setStep] = useState(1);
  const [nick, setNick] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!authMode) return null;
  const close = () => {
    setAuthMode(null);
    setStep(1);
    setError("");
    setCode("");
  };
  const switchMode = (m: "login" | "register") => {
    setAuthMode(m);
    setStep(1);
    setError("");
  };

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await login(email, pass);
    setBusy(false);
    if (r.ok) close();
    else setError(r.error ?? "Ошибка входа");
  }

  async function onRegister(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    setStep(2);
    const r = await startRegistration(nick, email, pass);
    setBusy(false);
    if (r.ok) setStep(3);
    else {
      setStep(1);
      setError(r.error ?? "Ошибка регистрации");
    }
  }

  function onVerify(e: FormEvent) {
    e.preventDefault();
    const r = verifyRegistration(code);
    if (r.ok) close();
    else setError(r.error ?? "Ошибка");
  }

  if (authMode === "login") {
    return (
      <Modal title="Вход в аккаунт" onClose={close}>
        <form onSubmit={onLogin} className="space-y-4">
          <label className="block">
            <Label>Email</Label>
            <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="block">
            <Label>Пароль</Label>
            <input className="field" type="password" required autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••" />
          </label>
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Проверяем…" : "Войти"}
          </button>
          <p className="text-center text-sm text-slate-400">
            Нет аккаунта?{" "}
            <button type="button" onClick={() => switchMode("register")} className="font-semibold text-sky hover:underline">
              Зарегистрироваться
            </button>
          </p>
        </form>
      </Modal>
    );
  }

  return (
    <Modal title="Регистрация" onClose={close}>
      <Steps step={step} />
      {step === 1 && (
        <form onSubmit={onRegister} className="space-y-4">
          <label className="block">
            <Label>Никнейм</Label>
            <input className="field" required minLength={2} maxLength={24} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Например, StarPilot" />
          </label>
          <label className="block">
            <Label>Email (почта)</Label>
            <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="block">
            <Label>Пароль (минимум 6 символов)</Label>
            <input className="field" type="password" required minLength={6} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••" />
          </label>
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <button className="btn btn-primary w-full">Получить код подтверждения</button>
          <p className="text-center text-sm text-slate-400">
            Уже есть аккаунт?{" "}
            <button type="button" onClick={() => switchMode("login")} className="font-semibold text-sky hover:underline">
              Войти
            </button>
          </p>
        </form>
      )}
      {step === 2 && (
        <div className="py-8 text-center">
          <div className="spin mx-auto mb-4 h-10 w-10 rounded-full border-4 border-sky/20 border-t-sky" />
          <p className="text-slate-300">Генерируем код и отправляем письмо на {email}…</p>
        </div>
      )}
      {step === 3 && (
        <form onSubmit={onVerify} className="space-y-4">
          <p className="text-sm text-slate-300">
            Мы отправили 6-значный код подтверждения на <b className="text-white">{email}</b>. Введите его ниже, чтобы активировать аккаунт.
          </p>
          <input
            className="field text-center font-mono text-3xl font-black tracking-[0.5em]"
            inputMode="numeric"
            autoFocus
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="······"
          />
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <button className="btn btn-amber w-full" disabled={code.length !== 6}>
            Подтвердить и активировать
          </button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => { setStep(1); setError(""); }} className="text-slate-400 hover:text-white">
              ← Изменить данные
            </button>
            <button
              type="button"
              onClick={async () => {
                setError("");
                await resendCode();
              }}
              className="font-semibold text-sky hover:underline"
            >
              Отправить код повторно
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function ProfileModal() {
  const { profileOpen, setProfileOpen, currentUser, games, reviews, logout, openGame } = useStore();
  if (!profileOpen || !currentUser) return null;
  const played = games
    .map((g) => ({ g, sec: currentUser.playtime[g.id] || 0 }))
    .filter((x) => x.sec > 0)
    .sort((a, b) => b.sec - a.sec);
  const total = played.reduce((s, x) => s + x.sec, 0);
  const myReviews = reviews.filter((r) => r.userId === currentUser.id).length;
  const totalMin = Math.floor(total / 60);

  return (
    <Modal title="Личный кабинет" onClose={() => setProfileOpen(false)} wide>
      <div className="flex items-center gap-4">
        <Avatar name={currentUser.nickname} size={64} />
        <div className="min-w-0">
          <p className="truncate text-2xl font-black text-white">{currentUser.nickname}</p>
          <p className="truncate text-sm text-slate-400">{currentUser.email}</p>
          <p className="text-xs text-slate-500">В CoreArcade с {new Date(currentUser.createdAt).toLocaleDateString("ru-RU")}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        {[
          [String(currentUser.library.length), "в библиотеке"],
          [`${totalMin}`, `${plural(totalMin, "минута", "минуты", "минут")} в играх`],
          [String(myReviews), plural(myReviews, "отзыв", "отзыва", "отзывов")],
        ].map(([n, l]) => (
          <div key={l} className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-2xl font-black text-sky">{n}</p>
            <p className="text-xs text-slate-400">{l}</p>
          </div>
        ))}
      </div>
      <h3 className="mb-2 mt-6 text-sm font-bold uppercase tracking-wider text-slate-400">Наигранное время по играм</h3>
      {played.length === 0 ? (
        <p className="rounded-xl bg-white/5 p-4 text-sm text-slate-400">Вы ещё не играли. Запустите любую игру — время появится здесь.</p>
      ) : (
        <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {played.map(({ g, sec }) => (
            <li key={g.id}>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  openGame(g.id);
                }}
                className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left hover:bg-white/10"
              >
                <span className="truncate font-semibold text-white">{g.title}</span>
                <span className="ml-3 shrink-0 text-sm text-amber">{formatMinutes(sec)} мин.</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex justify-end">
        <button onClick={logout} className="btn btn-danger">
          Выйти из аккаунта
        </button>
      </div>
    </Modal>
  );
}

export function AdminLoginModal() {
  const { adminLoginOpen, setAdminLoginOpen, adminLogin } = useStore();
  const [pw, setPw] = useState("");
  const [error, setError] = useState(false);
  if (!adminLoginOpen) return null;
  const close = () => {
    setAdminLoginOpen(false);
    setPw("");
    setError(false);
  };
  return (
    <Modal title="🔒 Вход для администратора" onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (adminLogin(pw)) close();
          else setError(true);
        }}
        className="space-y-4"
      >
        <label className="block">
          <Label>Пароль администратора</Label>
          <input className="field" type="password" autoFocus value={pw} onChange={(e) => { setPw(e.target.value); setError(false); }} />
        </label>
        {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">Неверный пароль.</p>}
        <button className="btn btn-amber w-full">Войти</button>
      </form>
    </Modal>
  );
}

export function EmailSettingsModal() {
  const { emailSettingsOpen, setEmailSettingsOpen, emailjs, saveEmailjs } = useStore();
  if (!emailSettingsOpen) return null;
  return <EmailForm key={JSON.stringify(emailjs)} onClose={() => setEmailSettingsOpen(false)} initial={emailjs} onSave={saveEmailjs} />;
}

function EmailForm({
  onClose,
  initial,
  onSave,
}: {
  onClose: () => void;
  initial: { publicKey: string; serviceId: string; templateId: string };
  onSave: (s: { publicKey: string; serviceId: string; templateId: string }) => void;
}) {
  const [s, setS] = useState(initial);
  const configured = s.publicKey && s.serviceId && s.templateId;
  return (
    <Modal title="⚙️ Настройки почты (EmailJS)" onClose={onClose} wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(s);
          onClose();
        }}
      >
        <p className="text-sm text-slate-400">
          Укажите данные из личного кабинета <b className="text-slate-200">emailjs.com</b>, чтобы коды подтверждения уходили на настоящую почту. В шаблоне используйте переменные{" "}
          <code className="text-amber">{"{{to_email}}"}</code>, <code className="text-amber">{"{{to_name}}"}</code> и <code className="text-amber">{"{{code}}"}</code>. Пока поля пусты, код показывается на экране во всплывающем письме.
        </p>
        <label className="block">
          <Label>Public Key</Label>
          <input className="field" value={s.publicKey} onChange={(e) => setS({ ...s, publicKey: e.target.value })} />
        </label>
        <label className="block">
          <Label>Service ID</Label>
          <input className="field" value={s.serviceId} onChange={(e) => setS({ ...s, serviceId: e.target.value })} placeholder="service_xxxxxxx" />
        </label>
        <label className="block">
          <Label>Template ID</Label>
          <input className="field" value={s.templateId} onChange={(e) => setS({ ...s, templateId: e.target.value })} placeholder="template_xxxxxxx" />
        </label>
        <p className={`text-sm ${configured ? "text-emerald-300" : "text-amber"}`}>
          {configured ? "✔ EmailJS настроен — письма будут отправляться." : "EmailJS не настроен — работает режим экранного уведомления."}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Отмена
          </button>
          <button className="btn btn-primary">Сохранить</button>
        </div>
      </form>
    </Modal>
  );
}
