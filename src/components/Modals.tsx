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
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              {step === "code" ? "Подтверждение почты" : authMode === "register" ? "Создать аккаунт" : "Вход в аккаунт"}
            </h2>
          </div>
          <button type="button" onClick={() => setAuthMode(null)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>

        {step === "form" ? (
          <form onSubmit={onSubmitForm} className="mt-5 space-y-3.5">
            {authMode === "register" && (
              <div>
                <label className="block text-xs font-semibold text-muted">Никнейм</label>
                <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Например: Историк_2026" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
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
<button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-amber to-[#f97316] py-2.5 text-sm font-extrabold text-[#0b132b] transition hover:brightness-110 disabled:opacity-50">
            {busy ? "Проверка..." : "Войти как администратор"}
          </button>
        </form>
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
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sky">Отправка писем</p>
            <h2 className="mt-1 text-xl font-extrabold text-white">Настройки EmailJS</h2>
          </div>
          <button type="button" onClick={() => setEmailSettingsOpen(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-muted hover:text-white">✕</button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-muted">Public Key</label>
            <input value={publicKey} onChange={(e) => setPublicKey(e.target.value)} placeholder="user_xxxxxxxxxxxx" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Service ID</label>
            <input value={serviceId} onChange={(e) => setServiceId(e.target.value)} placeholder="service_xxxxxxx" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Template ID</label>
            <input value={templateId} onChange={(e) => setTemplateId(e.target.value)} placeholder="template_xxxxxxx" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEmailSettingsOpen(false)} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-muted hover:text-white">Закрыть</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-sky to-sky-dim px-5 py-2 text-sm font-extrabold text-[#0b132b]">Сохранить</button>
          </div>
        </form>
      </div>
    </div>
  );
}
           
