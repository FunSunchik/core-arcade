"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

export default function Hero() {
  const {
    news,
    setNewsOpen,
    markNewsRead,
    settings,
    playSound,
    currentUser,
  } = useStore();
  const isEn = settings?.language === "en";

  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const list = news;
  const count = list.length;

  useEffect(() => {
    if (idx >= count) setIdx(0);
  }, [count, idx]);

  useEffect(() => {
    if (!count || paused) return;
    timerRef.current = setInterval(() => {
      setIdx((prev) => (prev + 1) % count);
    }, 8000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [count, paused]);

  function go(dir: number) {
    if (!count) return;
    playSound("click");
    setIdx((prev) => (prev + dir + count) % count);
  }

  const item = list[idx];

  /* ── заглушка, если новостей нет ── */
  if (!item) {
    return (
      <section className="border-b border-white/10 px-3 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 rounded-3xl border border-white/10 bg-[#1c2541]/60 px-6 py-12 text-center">
          <h2 className="text-xl font-extrabold text-white sm:text-2xl">
            {isEn ? "No news yet" : "Новостей пока нет"}
          </h2>
          <p className="max-w-md text-sm text-slate-400">
            {isEn
              ? "Arkie is preparing the first announcements. Stay tuned!"
              : "Арки готовит первые анонсы. Загляни позже!"}
          </p>
        </div>
      </section>
    );
  }

  const imgUrl = "imageUrl" in item ? (item as { imageUrl?: string }).imageUrl : undefined;
  const prev = list[(idx - 1 + count) % count];
  const next = list[(idx + 1) % count];

  return (
    <section className="relative border-b border-white/10 px-3 py-5 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-7xl">
        {/* ── Заголовок панели ── */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold uppercase tracking-wider text-white sm:text-lg">
            <span className="text-amber">📰</span>
            {isEn ? "News & Updates" : "Новости платформы"}
            {count > 1 && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-slate-300">
                {idx + 1} / {count}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={() => {
              playSound("click");
              markNewsRead();
              setNewsOpen(true);
            }}
            className="pixel-btn rounded-lg border border-sky/40 bg-sky/15 px-3 py-1.5 text-xs font-bold text-sky transition hover:bg-sky/25"
          >
            {isEn ? "All news →" : "Все новости →"}
          </button>
        </div>

        {/* ── Карусель: стрелки СНАРУЖИ карточки ── */}
        <div
          className="relative"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* левая стрелка — вынесена за пределы карточки */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Предыдущая новость"
              className="absolute left-0 top-1/2 z-20 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[#0b132b]/90 text-lg font-black text-white shadow-xl backdrop-blur-sm transition hover:border-sky hover:bg-sky/30 hover:text-sky sm:h-12 sm:w-12 sm:text-xl"
              title={prev.title}
            >
              ←
            </button>
          )}

          {/* правая стрелка — вынесена за пределы карточки */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Следующая новость"
              className="absolute right-0 top-1/2 z-20 grid h-11 w-11 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[#0b132b]/90 text-lg font-black text-white shadow-xl backdrop-blur-sm transition hover:border-sky hover:bg-sky/30 hover:text-sky sm:h-12 sm:w-12 sm:text-xl"
              title={next.title}
            >
              →
            </button>
          )}

          {/* ── Активная карточка: картинка = фон ── */}
          <div
            key={item.id}
            className="fade-up relative overflow-hidden rounded-3xl border border-sky/25"
            style={{ minHeight: "300px" }}
          >
            {/* фон-картинка на всю карточку */}
            {imgUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* затемняющий градиент для читаемости текста */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#0b132b]/95 via-[#0b132b]/70 to-[#0b132b]/40" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#1c2541] via-[#16203c] to-[#0b132b]" />
            )}

            {/* декоративные свечения */}
            <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-sky/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 right-1/3 h-40 w-40 rounded-full bg-amber/10 blur-3xl" />

            {/* контент поверх фона */}
            <div className="relative p-6 sm:p-8 md:p-10">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-amber/40 bg-amber/15 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber">
                  {item.badge}
                </span>
                <span className="text-xs font-semibold text-slate-300">{item.date}</span>
              </div>
              <h3 className="mt-3 text-2xl font-black leading-tight text-white sm:text-3xl md:text-4xl drop-shadow-lg">
                {item.title}
              </h3>
              <p className="mt-3 line-clamp-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base drop-shadow">
                {item.text}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playSound("coin");
                    markNewsRead();
                    setNewsOpen(true);
                  }}
                  className="pixel-btn rounded-xl bg-gradient-to-r from-sky to-cyan-400 px-5 py-2.5 text-sm font-black text-[#0b132b] shadow-[0_0_20px_rgba(56,189,248,0.3)] transition hover:brightness-110"
                >
                  {isEn ? "Read more →" : "Читать далее →"}
                </button>
                {count > 1 && (
                  <span className="text-xs text-slate-400">
                    {isEn ? "or use ← → keys" : "или клавиши ← →"}
                  </span>
                )}
              </div>
            </div>

            {/* индикаторы-точки */}
            {count > 1 && (
              <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
                {list.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setIdx(i);
                    }}
                    aria-label={`Новость ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      i === idx
                        ? "w-6 bg-sky shadow-[0_0_8px_#38bdf8]"
                        : "w-1.5 bg-white/25 hover:bg-white/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}