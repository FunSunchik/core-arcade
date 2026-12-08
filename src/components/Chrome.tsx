"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed right-3 top-16 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-3 sm:right-5 sm:top-20">
      {toasts.map((t) => {
        if (t.kind === "mail") {
          return (
            <div
              key={t.id}
              className="toast-in pointer-events-auto overflow-hidden rounded-2xl border border-amber/50 bg-gradient-to-br from-[#2a2410] to-[#12182f] shadow-2xl shadow-amber/10"
            >
              <div className="flex items-center gap-3 border-b border-amber/20 bg-amber/10 px-4 py-2.5">
                <span className="text-xl">✉️</span>
                <span className="text-xs font-bold uppercase tracking-widest text-amber">Новое письмо</span>
                <button
                  onClick={() => dismissToast(t.id)}
                  className="ml-auto text-slate-400 hover:text-white"
                  aria-label="Закрыть"
                >
                  ✕
                </button>
              </div>
              <div className="px-4 py-3">
                <p className="text-sm font-semibold text-white">{t.title}</p>
                <p className="mt-1 text-sm text-slate-300">{t.text}</p>
                <p className="mt-2 text-center font-mono text-3xl font-black tracking-[0.35em] text-amber drop-shadow-[0_0_14px_rgba(255,182,39,0.5)]">
                  {t.code}
                </p>
              </div>
            </div>
          );
        }
        const color =
          t.kind === "success"
            ? "border-emerald-400/40 text-emerald-300"
            : t.kind === "error"
            ? "border-rose-400/50 text-rose-300"
            : "border-sky/40 text-sky";
        const icon = t.kind === "success" ? "✔" : t.kind === "error" ? "⚠" : "ℹ";
        return (
          <div key={t.id} className={`toast-in glass pointer-events-auto flex gap-3 rounded-xl border px-4 py-3 shadow-xl ${color}`}>
            <span className="mt-0.5 text-lg">{icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">{t.title}</p>
              <p className="text-sm text-slate-300">{t.text}</p>
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="self-start text-slate-500 hover:text-white"
              aria-label="Закрыть"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PlayingWidget() {
  const { playing, games, stopPlay, playSound } = useStore();
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!playing.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [playing.length]);

  if (!playing.length) return null;
  return (
    <div className="fixed bottom-16 left-3 z-[90] flex max-w-[calc(100%-1.5rem)] flex-col gap-2 sm:bottom-4 sm:left-4 landscape:left-[86px] lg:landscape:left-4">
      {playing.map((p) => {
        const g = games.find((x) => x.id === p.gameId);
        if (!g) return null;
        return (
          <div
            key={p.gameId}
            className="glass toast-in flex items-center gap-3 rounded-xl border-emerald-400/30 px-4 py-2.5 shadow-xl"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">Играете: {g.title}</p>
              <p className="font-mono text-xs text-emerald-300">{fmt(Math.max(0, (now - p.since) / 1000))} · таймер идёт</p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound("click");
                stopPlay(p.gameId);
              }}
              className="btn btn-danger !px-3 !py-1.5 !text-xs"
            >
              ■ Закончить
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Footer() {
  const { pushToast, playSound, settings } = useStore();

  function notifyLauncher(platform: string) {
    playSound("coin");
    pushToast({
      kind: "info",
      title: `Установщик CoreArcade (${platform})`,
      text: "Нативный лаунчер с облачными сохранениями выйдет в обновлении v5.0! Сейчас все игры доступны прямо в браузере.",
    });
  }

  return (
    <footer className="mt-20 border-t border-white/10 bg-void/70 pb-20 lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky">О платформе CoreArcade</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Авторская игровая платформа для инди-проектов, аркад и фанатских вселенных. Играйте прямо в браузере,
              собирайте библиотеку, зарабатывайте достижения и делитесь идеями с разработчиками.
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber">Скачать лаунчер CoreArcade</h3>
              <p className="mt-1 text-xs text-slate-400">
                Скоро: оффлайн-режим, проверка целостности файлов и быстрый запуск с рабочего стола.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => notifyLauncher("Windows .exe")}
                className="inline-flex items-center gap-2 rounded-xl border border-sky/40 bg-sky/10 px-4 py-2 text-xs font-bold text-sky transition hover:bg-sky/20"
              >
                <span>🪟</span>
                <span>Windows (.exe)</span>
              </button>
              <button
                type="button"
                onClick={() => notifyLauncher("Android .apk")}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/20"
              >
                <span>🤖</span>
                <span>Android (.apk)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Полностью без упоминаний админки */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-slate-500">
          <p>© 2026 CoreArcade Platform · Версия 3.0</p>
          <p>
            Регион: {settings.country} ({settings.region}) · Язык: {settings.language === "ru" ? "Русский" : "English"}
          </p>
        </div>
      </div>
    </footer>
  );
}
