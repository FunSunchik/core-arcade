"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { ACHIEVEMENTS, formatMinutes, plural } from "@/lib/types";
import { Arkie } from "./Arkie";

export function AuthModal() {
  const { authMode, setAuthMode, startRegistration, resendCode, verifyRegistration, login } = useStore();
  const [step, setStep] = useState<"form" | "code">("form");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setStep("form"); setError(""); setCode(""); }, [authMode]);
  if (!authMode) return null;

  async function onSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (authMode === "register") {
        const res = await startRegistration(nickname, email, password);
        if (!res.ok) setError(res.error || "Ошибка регистрации");
        else setStep("code");
      } else {
        const res = await login(email, password);
        if (!res.ok) setError(res.error || "Ошибка входа");
        else setAuthMode(null);
      }
    } finally { setBusy(false); }
  }

  function onVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = verifyRegistration(code);
    if (!res.ok) setError(res.error || "Неверный код");
    else setAuthMode(null);
  }

  async function onResend() {
    setError("");
    setBusy(true);
    try {
      const res = await resendCode();
      if (!res.ok) setError(res.error || "Не удалось отправить код");
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setAuthMode(null); }}>
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sky">CoreArcade ID</p>
            <h2 className="mt-1 text-2xl font-extrabold text-white">{step === "code" ? "Подтверждение почты" : authMode === "register" ? "Создать аккаунт" : "Вход в аккаунт"}</h2>
          </div>
          <button type="button" onClick={() => setAuthMode(null)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>

        {step === "form" ? (
          <form onSubmit={onSubmitForm} className="mt-5 space-y-3.5">
            {authMode === "register" && (
              <div>
                <label className="block text-xs font-semibold text-muted">Никнейм</label>
                <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Историк_2026" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-muted">Электронная почта</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.ru" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Пароль</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Минимум 6 символов" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
{error && <p className="text-xs font-semibold text-rose">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-sky to-sky-dim py-3 text-sm font-extrabold text-[#0b132b] transition hover:brightness-110 disabled:opacity-50">
              {busy ? "Подождите..." : authMode === "register" ? "Получить код подтверждения" : "Войти"}
            </button>
            <div className="pt-2 text-center text-xs text-muted">
              {authMode === "register" ? (
                <>Уже есть аккаунт? <button type="button" onClick={() => setAuthMode("login")} className="font-bold text-sky hover:underline">Войти</button></>
              ) : (
                <>Нет аккаунта? <button type="button" onClick={() => setAuthMode("register")} className="font-bold text-sky hover:underline">Зарегистрироваться</button></>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={onVerify} className="mt-5 space-y-4">
            <p className="text-sm text-muted">Код отправлен на <strong className="text-white">{email.trim().toLowerCase()}</strong>.</p>
            <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} placeholder="000000" className="w-full rounded-xl border border-sky/40 bg-[#0b132b] px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.35em] text-amber outline-none focus:border-sky" />
            {error && <p className="text-xs font-semibold text-rose">{error}</p>}
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-emerald to-sky py-3 text-sm font-extrabold text-[#0b132b]">Подтвердить и войти</button>
            <div className="flex justify-between text-xs text-muted">
              <button type="button" onClick={() => setStep("form")} className="hover:text-white">← Назад</button>
              <button type="button" disabled={busy} onClick={onResend} className="font-semibold text-sky hover:underline">Новый код</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
export function ProfileModal() {
  const { profileOpen, setProfileOpen, currentUser, games, reviews, ideas, bundles, logout, openGame } = useStore();
  if (!profileOpen || !currentUser) return null;

  const totalSec = Object.values(currentUser.playtime).reduce((s, x) => s + x, 0);
  const myReviews = reviews.filter((r) => r.userId === currentUser.id).length;
  const unlocked = ACHIEVEMENTS.filter((a) => a.check({ user: currentUser, games, reviews, ideas, bundles }));
  const unlockedIds = new Set(unlocked.map((a) => a.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setProfileOpen(false); }}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky to-amber text-lg font-black text-[#0b132b]">{currentUser.nickname.slice(0, 1).toUpperCase()}</span>
            <div>
              <h2 className="text-xl font-extrabold text-white">{currentUser.nickname}</h2>
              <p className="text-xs text-muted">{currentUser.email}</p>
            </div>
          </div>
          <button type="button" onClick={() => setProfileOpen(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl border border-white/10 bg-[#0b132b]/80 p-2.5"><div className="text-base font-extrabold text-white">{currentUser.library.length}</div><div className="text-[11px] text-muted">Игр</div></div>
          <div className="rounded-xl border border-white/10 bg-[#0b132b]/80 p-2.5"><div className="text-base font-extrabold text-sky">{formatMinutes(totalSec)} мин</div><div className="text-[11px] text-muted">Наиграно</div></div>
          <div className="rounded-xl border border-white/10 bg-[#0b132b]/80 p-2.5"><div className="text-base font-extrabold text-amber">{myReviews}</div><div className="text-[11px] text-muted">{plural(myReviews, "Отзыв", "Отзыва", "Отзывов")}</div></div>
          <div className="rounded-xl border border-amber/30 bg-amber/10 p-2.5"><div className="text-base font-extrabold text-amber">{unlocked.length}/15</div><div className="text-[11px] text-muted">Ачивок</div></div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <Arkie mood={unlocked.length >= 5 ? "stars" : "happy"} size={34} />
          <h3 className="text-sm font-extrabold text-white">Достижения CoreArcade ({unlocked.length} из 15)</h3>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedIds.has(ach.id);
            return (
              <div key={ach.id} className={`rounded-xl border p-2.5 ${done ? "border-amber/40 bg-amber/15" : "border-white/10 bg-[#0b132b]/60 opacity-55"}`}>
                <div className="text-xs font-extrabold text-white">{done ? ach.icon : "🔒"} {ach.title}</div>
                <p className="mt-1 text-[11px] text-muted">{ach.desc}</p>
              </div>
            );
          })}
        </div>

        {currentUser.library.length > 0 && (
          <div className="mt-4 space-y-1.5">
            {currentUser.library.map((id) => {
              const g = games.find((x) => x.id === id);
              if (!g) return null;
              return (
                <button key={id} type="button" onClick={() => { setProfileOpen(false); openGame(id); }} className="flex w-full justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white">
                  <span>{g.title}</span>

<span className="text-muted">{formatMinutes(currentUser.playtime[id] || 0)} мин</span>
                </button>
              );
            })}
          </div>
        )}

        <button type="button" onClick={logout} className="mt-5 w-full rounded-xl border border-rose/30 bg-rose/10 py-2.5 text-sm font-bold text-rose">Выйти из аккаунта</button>
      </div>
    </div>
  );
}
export function SupportModal() {
  const { supportOpen, setSupportOpen, currentUser, isAdmin, tickets, sendTicket, replyTicket, toggleTicketStatus, deleteTicket } = useStore();
  const [tab, setTab] = useState<"write" | "inbox">("write");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Вопрос по платформе");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!supportOpen) return;
    setErr("");
    setTab(isAdmin ? "inbox" : "write");
    if (currentUser) { setName(currentUser.nickname); setEmail(currentUser.email); }
  }, [supportOpen, isAdmin, currentUser]);

  if (!supportOpen) return null;

  function onSend(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const res = sendTicket(name, email, topic, message);
    if (!res.ok) setErr(res.error || "Ошибка отправки");
    else { setMessage(""); if (!isAdmin) setSupportOpen(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setSupportOpen(false); }}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Arkie mood="support" size={42} />
            <h2 className="text-2xl font-extrabold text-white">Поддержка игроков</h2>
          </div>
          <button type="button" onClick={() => setSupportOpen(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>
        {isAdmin && (
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setTab("inbox")} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === "inbox" ? "bg-emerald text-[#0b132b]" : "bg-white/5 text-muted"}`}>📥 Входящие ({tickets.length})</button>
            <button type="button" onClick={() => setTab("write")} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === "write" ? "bg-sky text-[#0b132b]" : "bg-white/5 text-muted"}`}>✍️ Написать</button>
          </div>
        )}
        {tab === "inbox" && isAdmin ? (
          <div className="mt-4 space-y-3">
            {tickets.length === 0 ? <p className="text-sm text-muted">Обращений пока нет.</p> : tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-white/15 bg-[#0b132b] p-4">
                <div className="flex justify-between text-xs"><span className="font-bold text-amber">{t.topic}</span><span className="text-muted">{t.senderName} ({t.senderEmail})</span></div>
                <p className="mt-2 text-sm text-white">{t.message}</p>
                {t.reply && <p className="mt-2 text-xs text-emerald">Ответ: {t.reply}</p>}
                <div className="mt-3 flex gap-2">
                  <input value={replyDrafts[t.id] ?? t.reply ?? ""} onChange={(e) => setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))} placeholder="Ответ..." className="flex-1 rounded-lg border border-white/15 bg-[#121933] px-3 py-1 text-xs text-white" />
                  <button type="button" onClick={() => replyTicket(t.id, replyDrafts[t.id] ?? "")} className="rounded-lg bg-emerald px-3 py-1 text-xs font-bold text-[#0b132b]">Ответить</button>
                  <button type="button" onClick={() => toggleTicketStatus(t.id)} className="rounded-lg border border-white/15 px-2 py-1 text-xs text-muted">{t.status === "open" ? "Закрыть" : "Открыть"}</button>
                  <button type="button" onClick={() => deleteTicket(t.id)} className="rounded-lg border border-rose/30 px-2 py-1 text-xs text-rose">Удалить</button>
                  </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={onSend} className="mt-4 space-y-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше имя *" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Почта для связи" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white" />
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white">
              <option value="Вопрос по платформе">Вопрос по платформе</option>
              <option value="Ошибка или баг в игре">Ошибка или баг в игре</option>
              <option value="Проблема с аккаунтом">Проблема с аккаунтом</option>
            </select>
            <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Сообщение *" className="w-full rounded-xl border border-white/15 bg-[#0b132b] p-3 text-sm text-white" />
            {err && <p className="text-xs font-semibold text-rose">{err}</p>}
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-emerald to-sky py-2.5 text-sm font-extrabold text-[#0b132b]">Отправить администраторам</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function EmailSettingsModal() {
  const { emailSettingsOpen, setEmailSettingsOpen, emailjs, saveEmailjs, isAdmin } = useStore();
  const [publicKey, setPublicKey] = useState(emailjs.publicKey);
  const [serviceId, setServiceId] = useState(emailjs.serviceId);
  const [templateId, setTemplateId] = useState(emailjs.templateId);

  useEffect(() => { setPublicKey(emailjs.publicKey); setServiceId(emailjs.serviceId); setTemplateId(emailjs.templateId); }, [emailjs, emailSettingsOpen]);
  if (!emailSettingsOpen || !isAdmin) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    saveEmailjs({ publicKey, serviceId, templateId });
    setEmailSettingsOpen(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setEmailSettingsOpen(false); }}>
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white">Настройки EmailJS</h2>
          <button type="button" onClick={() => setEmailSettingsOpen(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input value={publicKey} onChange={(e) => setPublicKey(e.target.value)} placeholder="Public Key" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          <input value={serviceId} onChange={(e) => setServiceId(e.target.value)} placeholder="Service ID" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          <input value={templateId} onChange={(e) => setTemplateId(e.target.value)} placeholder="Template ID" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEmailSettingsOpen(false)} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-muted hover:text-white">Закрыть</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-sky to-sky-dim px-5 py-2 text-sm font-extrabold text-[#0b132b]">Сохранить</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminLoginModal() {
  const { adminLoginOpen, setAdminLoginOpen, adminLogin } = useStore();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!adminLoginOpen) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const ok = await adminLogin(password);
      if (!ok) { setError("Неверный пароль администратора."); return; }
      setPassword("");
      setAdminLoginOpen(false);
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setAdminLoginOpen(false); }}>
      <div className="w-full max-w-sm rounded-3xl border border-amber/30 bg-[#121933] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber">Доступ владельца</p>
            <h2 className="mt-1 text-xl font-extrabold text-white">Режим администратора</h2>
          </div>
          <button type="button" onClick={() => setAdminLoginOpen(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль администратора" className="w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber" />
          {error && <p className="text-xs font-semibold text-rose">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-amber to-[#f97316] py-2.5 text-sm font-extrabold text-[#0b132b] transition hover:brightness-110 disabled:opacity-50">{busy ? "Проверка..." : "Войти как администратор"}</button>
        </form>
      </div>
    </div>
  );
}
