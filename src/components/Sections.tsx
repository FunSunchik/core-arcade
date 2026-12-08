"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { formatMinutes, formatPrice } from "@/lib/types";
import { Cover, EmptyStub, Label, Stars } from "./ui";

/* ─────────────────────────── Библиотека ─────────────────────────── */

export function LibraryView() {
  const {
    games,
    currentUser,
    playing,
    startPlay,
    stopPlay,
    removeFromLibrary,
    resetProgress,
    secondsPlayed,
    openGame,
    setView,
    setAuthMode,
    settings,
  } = useStore();

  const lang = settings?.language || "ru";
  const t = (ru: string, en: string) => (lang === "en" ? en : ru);

  if (!currentUser) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <EmptyStub
          title={t("Личная библиотека доступна после входа", "Personal library requires sign in")}
          text={t(
            "Войдите в аккаунт или зарегистрируйтесь — здесь будут храниться ваши игры, наигранные часы и прогресс.",
            "Sign in or create an account to store your games, playtime and progress."
          )}
        >
          <button
            type="button"
            onClick={() => setAuthMode("login")}
            className="rounded-xl bg-gradient-to-r from-sky to-cobalt px-6 py-2.5 text-sm font-bold text-slate-950"
          >
            {t("Войти", "Sign In")}
          </button>
          <button
            type="button"
            onClick={() => setAuthMode("register")}
            className="rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            {t("Регистрация", "Register")}
          </button>
        </EmptyStub>
      </section>
    );
  }

  const owned = games.filter((g) => currentUser.library.includes(g.id));
  const totalSec = owned.reduce((s, g) => s + secondsPlayed(g.id), 0);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white">{t("Моя библиотека", "My Library")}</h1>
          <p className="mt-1 text-slate-400">
            {t("Игр в коллекции:", "Games in collection:")}{" "}
            <strong className="text-white">{owned.length}</strong> ·{" "}
            {t("Всего наиграно:", "Total playtime:")}{" "}
            <strong className="text-sky">{formatMinutes(totalSec)} {t("мин.", "min")}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setView("store")}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"
        >
          {t("+ Перейти в магазин", "+ Browse Store")}
        </button>
      </div>

      {!owned.length ? (
        <EmptyStub
          title={t("В библиотеке пока нет игр", "Your library is empty")}
          text={t(
            "Добавляйте понравившиеся игры из витрины магазина в корзину и оформляйте заказ — даже бесплатные игры появятся здесь сразу.",
            "Add games from the store to your cart and checkout — even free games appear here immediately."
          )}
        >
          <button
            type="button"
            onClick={() => setView("store")}
            className="rounded-xl bg-gradient-to-r from-sky to-cobalt px-6 py-2.5 text-sm font-bold text-slate-950"
          >
            {t("Открыть магазин", "Open Store")}
          </button>
        </EmptyStub>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {owned.map((g) => {
            const isPlaying = playing.some((p) => p.gameId === g.id);
            const played = secondsPlayed(g.id);
            return (
              <div
                key={g.id}
                className="glass group flex flex-col overflow-hidden rounded-2xl border border-white/10 transition hover:border-sky/40"
              >
                <div
                  onClick={() => openGame(g.id)}
                  className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden bg-slate-900"
                >
                  <Cover
                    game={g}
                    variant="poster"
                    className="h-full w-full transition duration-300 group-hover:scale-105"
                  />
                  {g.version && (
                    <span className="absolute left-2.5 top-2.5 rounded-lg bg-slate-950/80 px-2 py-0.5 text-[11px] font-bold text-sky backdrop-blur">
                      v{g.version}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <button
                    type="button"
                    onClick={() => openGame(g.id)}
                    className="line-clamp-1 text-left text-base font-bold text-white hover:text-sky"
                  >
                    {g.title}
                  </button>
                  <div className="mt-1 text-xs text-slate-400">
                    {t("Наиграно:", "Played:")}{" "}
                    <span className="font-semibold text-slate-200">
                      {formatMinutes(played)} {t("мин.", "min")}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-col gap-1.5 pt-1">
                    {isPlaying ? (
                      <button
                        type="button"
                        onClick={() => stopPlay(g.id)}
                        className="w-full rounded-xl bg-amber px-3 py-2 text-xs font-bold text-slate-950"
                      >
                        {t("⏹ Остановить", "⏹ Stop")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startPlay(g)}
                        className="w-full rounded-xl bg-gradient-to-r from-sky to-cobalt px-3 py-2 text-xs font-bold text-slate-950"
                      >
                        {t("▶ Играть", "▶ Play")}
                      </button>
                    )}

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => resetProgress(g.id)}
                        className="flex-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] text-slate-300 hover:bg-white/10"
                      >
                        {t("Сбросить", "Reset")}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromLibrary(g.id)}
                        className="flex-1 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2 py-1.5 text-[11px] text-rose-200 hover:bg-rose-500/20"
                      >
                        {t("Убрать", "Remove")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ─────────────────────── Наборы / Подборки ──────────────────────── */

export function BundlesView() {
  const { games, bundles, isAdmin, saveBundle, deleteBundle, openGame, pushToast, settings } = useStore();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const lang = settings?.language || "ru";
  const t = (ru: string, en: string) => (lang === "en" ? en : ru);

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function create() {
    const res = saveBundle(name, picked);
    if (!res.ok) {
      pushToast({ kind: "error", title: t("Не удалось создать набор", "Cannot create bundle"), text: res.error || "" });
      return;
    }
    setName("");
    setPicked([]);
    setCreating(false);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white">{t("Игровые наборы и подборки", "Game Bundles & Collections")}</h1>
          <p className="mt-1 text-slate-400">
            {t("Тематические коллекции игр из каталога CoreArcade.", "Curated game collections from the CoreArcade catalog.")}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="rounded-xl bg-gradient-to-r from-sky to-cobalt px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            {creating ? t("Отмена", "Cancel") : t("+ Создать набор", "+ Create Bundle")}
          </button>
        )}
      </div>

      {isAdmin && creating && (
        <div className="glass mb-8 rounded-2xl p-6">
          <h2 className="mb-4 text-lg font-bold text-white">{t("Конструктор игрового набора", "Bundle Builder")}</h2>
          <Label>{t("Название набора", "Bundle name")}</Label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("Например: Лучшие аркады недели", "e.g. Best Arcades of the Week")}
            className="mb-4 w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white outline-none focus:border-sky"
          />
          <Label>{t("Выберите минимум 2 игры из каталога", "Select at least 2 games")}</Label>
          {!games.length ? (
            <p className="text-sm text-slate-400">{t("Сначала добавьте игры в каталог.", "Add games to the catalog first.")}</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((g) => {
                const on = picked.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggle(g.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      on ? "border-sky bg-sky/15 text-white" : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate font-semibold">{g.title}</span>
                    <span className="text-xs font-bold text-sky">{on ? "✓" : formatPrice(g.price)}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={create}
              className="rounded-xl bg-gradient-to-r from-sky to-cobalt px-6 py-2.5 text-sm font-bold text-slate-950"
            >
              {t("Опубликовать набор", "Publish Bundle")}
            </button>
          </div>
        </div>
      )}

      {!bundles.length ? (
        <EmptyStub
          title={t("Подборки скоро появятся", "Collections coming soon")}
          text={t(
            "Игровые наборы создаются администрацией из опубликованных игр каталога.",
            "Game bundles are curated by administrators from published catalog games."
          )}
        />
      ) : (
        <div className="space-y-6">
          {bundles.map((b) => {
            const list = b.gameIds.map((id) => games.find((g) => g.id === id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
            return (
              <div key={b.id} className="glass rounded-3xl p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-white">{b.name}</h2>
                    <p className="text-xs text-slate-400">
                      {t("Игр в наборе:", "Games in bundle:")} {list.length}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteBundle(b.id)}
                      className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                    >
                      {t("Удалить набор", "Delete Bundle")}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {list.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => openGame(g.id)}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 text-left transition hover:border-sky/40"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden">
                        <Cover game={g} variant="poster" className="h-full w-full transition duration-300 group-hover:scale-105" />
                      </div>
                      <div className="p-3">
                        <div className="line-clamp-1 font-bold text-white group-hover:text-sky">{g.title}</div>
                        <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                          <span className="truncate">{g.genre}</span>
                          <span className="font-bold text-sky">{formatPrice(g.price)}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ─────────────────────── Отзывы и идеи ──────────────────────────── */

export function FeedbackView() {
  const { games, reviews, ideas, currentUser, isAdmin, addIdea, deleteIdea, deleteReview, openGame, setAuthMode, settings } = useStore();
  const [ideaText, setIdeaText] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  const lang = settings?.language || "ru";
  const t = (ru: string, en: string) => (lang === "en" ? en : ru);

  function submitIdea(e: React.FormEvent) {
    e.preventDefault();
    const res = addIdea(ideaText);
    if (!res.ok) {
      setErr(res.error || t("Ошибка", "Error"));
      return;
    }
    setErr("");
    setIdeaText("");
    setSent(true);
    setTimeout(() => setSent(false), 3000);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white">{t("Отзывы и идеи сообщества", "Community Reviews & Ideas")}</h1>
        <p className="mt-1 text-slate-400">
          {t(
            "Отзывы об играх публикуются на страницах игр после 10 минут игры. Здесь можно предложить идею для развития CoreArcade.",
            "Game reviews are posted on game pages after 10 minutes of play. Here you can suggest ideas to improve CoreArcade."
          )}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white">
            {t("Последние отзывы об играх", "Latest Game Reviews")} ({reviews.length})
          </h2>
          {!reviews.length ? (
            <div className="glass rounded-2xl p-8 text-center text-sm text-slate-400">
              {t(
                "Отзывов пока нет — сыграйте в любую игру 10 минут и поделитесь впечатлением!",
                "No reviews yet — play any game for 10 minutes and share your thoughts!"
              )}
            </div>
          ) : (
            reviews.map((r) => {
              const g = games.find((x) => x.id === r.gameId);
              return (
                <div key={r.id} className="glass rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">{r.nickname}</span>
                      {g && (
                        <>
                          <span className="mx-2 text-slate-600">→</span>
                          <button type="button" onClick={() => openGame(g.id)} className="text-sm font-semibold text-sky hover:underline">
                            {g.title}
                          </button>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Stars value={r.stars} size={14} />
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => deleteReview(r.id)}
                          className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 text-xs text-rose-200"
                        >
                          {t("Удалить", "Delete")}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{r.text}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white">
            {t("Предложить идею платформы", "Suggest a Platform Idea")} ({ideas.length})
          </h2>
          <div className="glass rounded-2xl p-5">
            {!currentUser ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
                <span>{t("Войдите в аккаунт, чтобы предложить идею.", "Sign in to submit an idea.")}</span>
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className="rounded-xl bg-sky px-4 py-2 text-xs font-bold text-slate-950"
                >
                  {t("Войти", "Sign In")}
                </button>
              </div>
            ) : (
              <form onSubmit={submitIdea} className="space-y-3">
                <Label>{t("Ваше предложение для CoreArcade", "Your suggestion for CoreArcade")}</Label>
                <textarea
                  rows={3}
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder={t("Какую функцию, жанр или игру вы хотите увидеть на платформе?", "What feature, genre or game would you like to see?")}
                  className="w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white outline-none focus:border-sky"
                />
                {err && <p className="text-xs text-rose-300">{err}</p>}
                {sent && <p className="text-xs text-emerald-300">{t("Спасибо! Идея опубликована.", "Thank you! Idea published.")}</p>}
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-sky to-cobalt px-5 py-2 text-sm font-bold text-slate-950"
                >
                  {t("Отправить идею", "Submit Idea")}
                </button>
              </form>
            )}
          </div>

          {ideas.map((i) => (
            <div key={i.id} className="glass rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{i.nickname}</span>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{new Date(i.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "ru-RU")}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteIdea(i.id)}
                      className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 text-rose-200"
                    >
                      {t("Удалить", "Delete")}
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-200">{i.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
