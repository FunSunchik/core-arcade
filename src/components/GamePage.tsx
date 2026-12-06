"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { extractDominantColor, glowGradient, type RGB } from "@/lib/color";
import { MIN_REVIEW_SECONDS, plural, type Game } from "@/lib/types";
import { Cover, RatingLabel, StarPicker, Stars } from "./ui";

export default function GamePageHost() {
  const { selectedGameId, games } = useStore();
  const game = games.find((g) => g.id === selectedGameId);
  if (!game) return null;
  return <GamePage key={game.id} game={game} />;
}

function GamePage({ game }: { game: Game }) {
  const {
    openGame, currentUser, setAuthMode, startPlay, stopPlay, playing, addToLibrary, removeFromLibrary, resetProgress,
    secondsPlayed, getRating, isAdmin, setFormGame, deleteGame, pushToast, reviews, deleteReview,
  } = useStore();

  const [color, setColor] = useState<RGB | null>(null);
  const [dl, setDl] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // динамическая подсветка фона по цвету обложки
  useEffect(() => {
    let cancelled = false;
    extractDominantColor(game.cover).then((c) => !cancelled && setColor(c));
    return () => {
      cancelled = true;
    };
  }, [game.cover]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && openGame(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      if (timer.current) clearInterval(timer.current);
    };
  }, [openGame]);

  const sec = secondsPlayed(game.id);
  const minutes = Math.floor(sec / 60);
  const inLibrary = !!currentUser?.library.includes(game.id);
  const isPlaying = playing.some((p) => p.gameId === game.id);
  const rating = getRating(game.id);
  const gameReviews = reviews.filter((r) => r.gameId === game.id);

  function requireLogin(text: string): boolean {
    if (currentUser) return true;
    pushToast({ kind: "info", title: "Нужен аккаунт", text });
    setAuthMode("login");
    return false;
  }

  function download() {
    if (dl !== null || inLibrary) return;
    if (!requireLogin("Войдите в аккаунт, чтобы добавлять игры в библиотеку.")) return;
    let p = 0;
    setDl(0);
    timer.current = setInterval(() => {
      p = Math.min(100, p + 2 + Math.random() * 5);
      setDl(Math.round(p));
      if (p >= 100) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        addToLibrary(game.id);
        if (game.downloadUrl) {
          const a = document.createElement("a");
          a.href = game.downloadUrl;
          a.download = game.title;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => setDl(null), 400);
        pushToast({ kind: "success", title: "Игра в библиотеке", text: `«${game.title}» добавлена в вашу библиотеку.` });
      }
    }, 90);
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-void">
      {/* радиальное свечение под цвет обложки: ярко в центре → чёрный по углам */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-[1400ms] ease-out"
        style={{ background: color ? glowGradient(color) : "#05070a", opacity: color ? 1 : 0 }}
      />
      <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => openGame(null)} className="btn btn-ghost bg-black/30 backdrop-blur">
            ← Назад в магазин
          </button>
          {isAdmin && (
            <div className="flex gap-2">
              <button className="btn btn-ghost bg-black/30 !text-sm" onClick={() => setFormGame(game)}>
                ✏️ Редактировать
              </button>
              <button className="btn btn-danger !text-sm" onClick={() => confirm(`Удалить игру «${game.title}»?`) && deleteGame(game.id)}>
                🗑️ Удалить игру
              </button>
            </div>
          )}
        </div>

        <div className="fade-up mt-8 flex flex-col items-center text-center">
          <div className="relative">
            <Cover
              game={game}
              className="aspect-[3/4] w-56 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.7)] ring-1 ring-white/20 sm:w-72"
            />
            {game.isFan && <span className="absolute -right-3 top-4 rotate-6 rounded-full bg-amber px-3 py-1 text-xs font-black uppercase text-night shadow-lg">Fan Game</span>}
          </div>

          <h1 className="mt-6 text-4xl font-black text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)] sm:text-5xl">{game.title}</h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
            <Chip>🏢 {game.studio}</Chip>
            <Chip>📅 {game.year}</Chip>
            <Chip>🎮 {game.genre}</Chip>
            <Chip className="!bg-emerald-400/20 !text-emerald-300">Бесплатно</Chip>
          </div>
          <div className="mt-4 rounded-xl bg-black/35 px-4 py-2 backdrop-blur">
            <RatingLabel avg={rating.avg} count={rating.count} size={18} />
          </div>
          <p className="mt-3 text-lg font-semibold text-amber drop-shadow">
            {currentUser ? `Вы сыграли: ${minutes} мин.` : "Войдите, чтобы вести счётчик игрового времени"}
          </p>

          <div className="mt-6 flex w-full flex-wrap items-start justify-center gap-3">
            {isPlaying ? (
              <button className="btn btn-danger !px-6 !py-3 !text-base" onClick={() => stopPlay(game.id)}>
                ■ Закончить игру (таймер идёт)
              </button>
            ) : (
              <button className="btn btn-primary !px-6 !py-3 !text-base" onClick={() => startPlay(game)} disabled={!game.playUrl}>
                ▶ Играть в браузере
              </button>
            )}

            <div className="min-w-[250px]">
              <button
                className={`btn w-full !px-6 !py-3 !text-base ${inLibrary ? "btn-ghost !border-emerald-400/50 !text-emerald-300" : "btn-amber"}`}
                onClick={download}
                disabled={dl !== null}
              >
                {inLibrary ? "✓ В библиотеке" : dl !== null ? `Загрузка… ${dl}%` : "⬇ Загрузить / Добавить в библиотеку"}
              </button>
              {dl !== null && (
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/50">
                  <div className="h-full rounded-full bg-gradient-to-r from-sky to-amber transition-[width] duration-100" style={{ width: `${dl}%` }} />
                </div>
              )}
            </div>

            <div className="relative">
              <button className="btn btn-ghost !px-6 !py-3 !text-base bg-black/30" onClick={() => setMenu((m) => !m)}>
                ⚙ Управление
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="glass absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl text-left shadow-2xl">
                    <button
                      className="block w-full px-4 py-3 text-sm hover:bg-white/10"
                      onClick={() => {
                        setMenu(false);
                        if (!requireLogin("Войдите в аккаунт, чтобы управлять игрой.")) return;
                        if (!inLibrary) return pushToast({ kind: "info", title: "Игры нет в библиотеке", text: "Сначала добавьте игру в библиотеку." });
                        removeFromLibrary(game.id);
                      }}
                    >
                      🗑️ Удалить с устройства
                    </button>
                    <button
                      className="block w-full border-t border-white/10 px-4 py-3 text-sm hover:bg-white/10"
                      onClick={() => {
                        setMenu(false);
                        if (!requireLogin("Войдите в аккаунт, чтобы управлять игрой.")) return;
                        if (confirm("Сбросить прогресс и счётчик наигранного времени в этой игре?")) resetProgress(game.id);
                      }}
                    >
                      Сбросить прогресс
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <section className="mt-12 rounded-2xl border border-white/15 bg-night/70 p-6 backdrop-blur-md sm:p-8">
          <h2 className="mb-3 text-2xl font-black text-white">Об игре</h2>
          <p className="whitespace-pre-wrap leading-relaxed text-slate-200">{game.description || "Описание пока не добавлено."}</p>
        </section>

        <section className="mt-6 rounded-2xl border border-white/15 bg-night/70 p-6 backdrop-blur-md sm:p-8">
          <h2 className="mb-1 text-2xl font-black text-white">Отзывы игроков</h2>
          <div className="mb-5">
            <RatingLabel avg={rating.avg} count={rating.count} size={18} />
          </div>
          <ReviewForm game={game} seconds={sec} />
          <div className="mt-6 space-y-3">
            {gameReviews.length === 0 && <p className="text-sm text-slate-400">Отзывов пока нет — станьте первым, кто оценит игру!</p>}
            {gameReviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white">{r.nickname}</span>
                  <Stars value={r.stars} size={15} />
                  <span className="ml-auto text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString("ru-RU")}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-300">{r.text}</p>
                {(isAdmin || currentUser?.id === r.userId) && (
                  <button className="mt-2 text-xs text-rose-400 hover:underline" onClick={() => deleteReview(r.id)}>
                    Удалить отзыв
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Chip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`rounded-full bg-black/40 px-3 py-1 font-semibold text-slate-100 backdrop-blur ${className}`}>{children}</span>;
}

function ReviewForm({ game, seconds }: { game: Game; seconds: number }) {
  const { currentUser, setAuthMode, addReview, reviews } = useStore();
  const mine = currentUser ? reviews.find((r) => r.gameId === game.id && r.userId === currentUser.id) : undefined;
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [text, setText] = useState(mine?.text ?? "");
  const [error, setError] = useState("");

  if (!currentUser) {
    return (
      <div className="rounded-xl border border-dashed border-white/20 bg-white/5 p-5 text-center">
        <p className="mb-3 text-slate-300">Чтобы оставить отзыв и оценку, войдите в подтверждённый аккаунт и наиграйте в игру 10+ минут.</p>
        <button className="btn btn-primary" onClick={() => setAuthMode("login")}>
          Войти
        </button>
      </div>
    );
  }

  if (seconds < MIN_REVIEW_SECONDS) {
    const x = Math.floor(seconds / 60);
    const y = 10 - x;
    return (
      <div className="rounded-xl border border-amber/30 bg-amber/10 p-5">
        <p className="font-semibold text-amber">🔒 Форма оценки заблокирована</p>
        <p className="mt-1 text-slate-200">
          Сыграно {x} из 10 минут. Проведите в игре ещё {y} {plural(y, "мин.", "мин.", "мин.")}, чтобы открыть доступ к отзыву и оценке!
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/40">
          <div className="h-full rounded-full bg-gradient-to-r from-amber to-sky transition-all" style={{ width: `${Math.min(100, (seconds / MIN_REVIEW_SECONDS) * 100)}%` }} />
        </div>
        <fieldset disabled className="mt-4 opacity-40">
          <div className="pointer-events-none flex gap-1 text-3xl text-white/30">★★★★★</div>
          <textarea className="field mt-3" rows={2} placeholder="Ваш отзыв…" />
        </fieldset>
      </div>
    );
  }

  return (
    <form
      className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const r = addReview(game.id, stars, text);
        setError(r.ok ? "" : r.error ?? "");
      }}
    >
      <p className="mb-3 font-semibold text-emerald-300">
        ✔ Вы наиграли {Math.floor(seconds / 60)} мин. — отзыв доступен. Публикуется под ником «{currentUser.nickname}».
      </p>
      <StarPicker value={stars} onChange={setStars} />
      <textarea className="field mt-3 min-h-[90px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="Расскажите, что вы думаете об игре…" />
      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
      <button className="btn btn-primary mt-3">{mine ? "Обновить отзыв" : "Опубликовать отзыв"}</button>
    </form>
  );
}
