"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed right-3 top-20 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-3 sm:right-5">
      {toasts.map((t) => {
        if (t.kind === "mail") {
          return (
            <div key={t.id} className="toast-in pointer-events-auto overflow-hidden rounded-2xl border border-amber/50 bg-gradient-to-br from-[#2a2410] to-[#12182f] shadow-2xl shadow-amber/10">
              <div className="flex items-center gap-3 border-b border-amber/20 bg-amber/10 px-4 py-2.5">
                <span className="text-xl">✉️</span>
                <span className="text-xs font-bold uppercase tracking-widest text-amber">Новое письмо</span>
                <button onClick={() => dismissToast(t.id)} className="ml-auto text-slate-400 hover:text-white" aria-label="Закрыть">
                  ✕
                </button>
              </div>
              <div className="px-4 py-3">
                <p className="text-sm font-semibold text-white">{t.title}</p>
                <p className="mt-1 text-sm text-slate-300">{t.text}</p>
                <p className="mt-2 text-center font-mono text-3xl font-black tracking-[0.35em] text-amber drop-shadow-[0_0_14px_rgba(255,182,39,0.5)]">{t.code}</p>
              </div>
            </div>
          );
        }
        const color =
          t.kind === "success" ? "border-emerald-400/40 text-emerald-300" : t.kind === "error" ? "border-rose-400/50 text-rose-300" : "border-sky/40 text-sky";
        const icon = t.kind === "success" ? "✔" : t.kind === "error" ? "⚠" : "ℹ";
        return (
          <div key={t.id} className={`toast-in glass pointer-events-auto flex gap-3 rounded-xl border px-4 py-3 shadow-xl ${color}`}>
            <span className="mt-0.5 text-lg">{icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">{t.title}</p>
              <p className="text-sm text-slate-300">{t.text}</p>
            </div>
            <button onClick={() => dismissToast(t.id)} className="self-start text-slate-500 hover:text-white" aria-label="Закрыть">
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
  const { playing, games, stopPlay } = useStore();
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
    <div className="fixed bottom-4 left-4 z-[90] flex max-w-[calc(100%-2rem)] flex-col gap-2">
      {playing.map((p) => {
        const g = games.find((x) => x.id === p.gameId);
        if (!g) return null;
        return (
          <div key={p.gameId} className="glass toast-in flex items-center gap-3 rounded-xl border-emerald-400/30 px-4 py-2.5 shadow-xl">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">Играете: {g.title}</p>
              <p className="font-mono text-xs text-emerald-300">{fmt(Math.max(0, (now - p.since) / 1000))} · таймер идёт</p>
            </div>
            <button onClick={() => stopPlay(p.gameId)} className="btn btn-danger !px-3 !py-1.5 !text-xs">
              ■ Закончить
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Footer() {
  const { isAdmin, adminLogout, setAdminLoginOpen } = useStore();
  return (
    <footer className="mt-20 border-t border-white/10 bg-void/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <p className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-sm leading-relaxed text-slate-400">
            Это исторические и развлекательные игры, автор не хочет оскорбить чьи-либо чувства. Многие исторические события основаны на реальных фактах, а некоторые вымышлены. Игры созданы для изучения истории и развлечения.
          </p>
          <p className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-sm leading-relaxed text-slate-400">
            Неофициальные фанатские игры (Fan Games) распространяются строго бесплатно в ознакомительных целях. Все права на оригинальные вселенные принадлежат их законным правообладателям.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6">
          <p className="text-sm text-slate-500">© 2026 CoreArcade Platform</p>
          {isAdmin ? (
            <button onClick={adminLogout} className="btn btn-ghost !text-xs">
              🔓 Выйти из режима администратора
            </button>
          ) : (
            <button onClick={() => setAdminLoginOpen(true)} className="btn btn-ghost !text-xs">
              🔒 Вход для администратора
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
