"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ERAS, MIN_REVIEW_SECONDS, formatMinutes, plural } from "@/lib/types";
import { Arkie } from "./Arkie";

function toEmbedVideo(url: string): { kind: "iframe" | "video"; src: string } | null {
  const u = url.trim();
  if (!u) return null;
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u)) return { kind: "video", src: u };

  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
  if (yt) return { kind: "iframe", src: `https://www.youtube.com/embed/${yt[1]}?rel=0` };

  const rt = u.match(/rutube\.ru\/video\/([a-zA-Z0-9]+)/);
  if (rt) return { kind: "iframe", src: `https://rutube.ru/play/embed/${rt[1]}` };

  const vk = u.match(/vk\.com\/video(-?\d+)_(\d+)/);
  if (vk) return { kind: "iframe", src: `https://vk.com/video_ext.php?oid=${vk[1]}&id=${vk[2]}&hd=2` };

  if (u.startsWith("http")) return { kind: "iframe", src: u };
  return null;
}

export default function GamePageHost() {
  const {
    games,
    selectedGameId,
    openGame,
    currentUser,
    setAuthMode,
    startPlay,
    stopPlay,
    playing,
    addToLibrary,
    removeFromLibrary,
    resetProgress,
    secondsPlayed,
    reviews,
    getRating,
    addReview,
    deleteReview,
    isAdmin,
    setFormGame,
    pushToast,
  } = useStore();

  const game = useMemo(() => games.find((g) => g.id === selectedGameId) ?? null, [games, selectedGameId]);

  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewErr, setReviewErr] = useState("");

  useEffect(() => {
    setActiveMediaIdx(0);
    setLightboxImg(null);
    setReviewErr("");
  }, [selectedGameId]);

  if (!game) return null;

  const era = ERAS.find((e) => e.id === game.era);
  const { avg, count } = getRating(game.id);
  const gameReviews = reviews.filter((r) => r.gameId === game.id);
  const inLib = currentUser?.library.includes(game.id) ?? false;
  const isPlaying = playing.some((p) => p.gameId === game.id);
  const playedSec = secondsPlayed(game.id);
  const canReview = Boolean(currentUser && playedSec >= MIN_REVIEW_SECONDS);

  // Собираем единую ленту медиа: трейлер + обложка + скриншоты
  const mediaItems: { type: "trailer" | "image"; src: string; label: string }[] = [];
  const embed = game.trailerUrl ? toEmbedVideo(game.trailerUrl) : null;
  if (embed && game.trailerUrl) {
    mediaItems.push({ type: "trailer", src: game.trailerUrl, label: "Трейлер" });
  }
  if (game.cover) {
    mediaItems.push({ type: "image", src: game.cover, label: "Обложка" });
  }
  if (Array.isArray(game.screenshots)) {
    game.screenshots.forEach((sc, i) => {
      if (sc.trim()) mediaItems.push({ type: "image", src: sc.trim(), label: `Кадр ${i + 1}` });
    });
  }

  const currentMedia = mediaItems[activeMediaIdx] ?? mediaItems[0] ?? null;

  function handleDownload() {
    if (!game) return;
    if (!game.downloadUrl) {
      pushToast({ kind: "error", title: "Файл не прикреплён", text: "Администратор ещё не добавил ссылку на скачивание." });
      return;
    }
    setDownloading(true);
    if (currentUser && !inLib) addToLibrary(game.id);
    setTimeout(() => {
      setDownloading(false);
      window.open(game.downloadUrl, "_blank", "noopener,noreferrer");
      pushToast({ kind: "success", title: "Загрузка началась", text: `Файл игры «${game.title}» открыт для скачивания.` });
    }, 650);
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!game) return;
    const res = addReview(game.id, stars, reviewText);
    if (!res.ok) {
      setReviewErr(res.error || "Ошибка публикации");
      return;
    }
    setReviewErr("");
    setReviewText("");
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b132b]/95 backdrop-blur-md">
      {/* Динамическое радиальное свечение от цвета эпохи/игры */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 50% 18%, ${era?.color || "#38bdf8"}, transparent 65%)`,
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Верхняя панель навигации */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openGame(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1c2541]/90 px-4 py-2 text-sm font-bold text-white transition hover:border-sky hover:text-sky"
          >
            ← Назад в магазин
          </button>

          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-sky/30 bg-sky/10 px-3 py-1 font-mono text-xs font-bold text-sky">
              Версия {game.version?.trim() || "v1.0"}
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setFormGame(game)}
                className="rounded-xl bg-amber px-3.5 py-1.5 text-xs font-bold text-[#0b132b] hover:brightness-110"
              >
                ✏️ Редактировать игру
              </button>
            )}
          </div>
        </div>

        {/* Главный заголовок и метаданные */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md bg-sky/15 px-2.5 py-1 text-sky">{game.studio}</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-slate-200">{game.genre}</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-slate-300">{game.year} г.</span>
            {era && (
              <span
                className="rounded-md px-2.5 py-1"
                style={{ backgroundColor: `${era.color}22`, color: era.color }}
              >
                {era.name} ({era.range})
              </span>
            )}
            {game.isFan && (
              <span className="rounded-md bg-purple-500/20 px-2.5 py-1 text-purple-200">Фан-проект</span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
            {game.title}
          </h1>
        </div>

        {/* Основная сетка: Кинотеатр-экран слева + Стеклянная панель запуска справа */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Левая колонка (8/12): Кинотеатр-экран + лента скриншотов + описание + хроника версий */}
          <div className="space-y-6 lg:col-span-8">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f] shadow-2xl">
              <div className="relative aspect-video w-full bg-black">
                {currentMedia ? (
                  currentMedia.type === "trailer" && embed ? (
                    embed.kind === "video" ? (
                      <video src={embed.src} controls className="h-full w-full object-contain" />
                    ) : (
                      <iframe
                        src={embed.src}
                        title={game.title}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )
                  ) : (
                    <img
                      src={currentMedia.src}
                      alt={currentMedia.label}
                      onClick={() => setLightboxImg(currentMedia.src)}
                      className="h-full w-full cursor-zoom-in object-cover"
                    />
                  )
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                    <Arkie mood="cool" size={80} />
                    <span className="text-xs">Скриншоты и трейлер скоро появятся</span>
                  </div>
                )}

                {/* Бейдж версии в левом нижнем углу экрана */}
                <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-xs font-bold text-sky backdrop-blur-sm">
                  {game.version?.trim() || "v1.0"}
                </div>

                {currentMedia?.type === "image" && (
                  <button
                    type="button"
                    onClick={() => setLightboxImg(currentMedia.src)}
                    className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm hover:bg-sky hover:text-[#0b132b]"
                  >
                    🔍 На весь экран
                  </button>
                )}
              </div>

              {/* Лента миниатюр (трейлер + кадры) */}
              {mediaItems.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto border-t border-white/10 bg-[#1c2541]/60 p-3">
                  {mediaItems.map((item, idx) => {
                    const active = idx === activeMediaIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveMediaIdx(idx)}
                        className={`relative h-16 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                          active ? "scale-105 border-sky shadow-[0_0_12px_rgba(56,189,248,0.5)]" : "border-transparent opacity-65 hover:opacity-100"
                        }`}
                      >
                        {item.type === "trailer" ? (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-[#0b132b] text-amber">
                            <span className="text-lg">▶</span>
                            <span className="text-[10px] font-bold uppercase">Трейлер</span>
                          </div>
                        ) : (
                          <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Описание игры */}
            <div className="rounded-3xl border border-white/10 bg-[#1c2541]/70 p-6">
              <h2 className="text-lg font-bold text-white">Об игре</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-200">
                {game.description}
              </p>
            </div>

            {/* Хроника версий (Патчноут) */}
            {game.changelog?.trim() && (
              <div className="rounded-3xl border border-amber/25 bg-amber/10 p-6">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-amber px-2.5 py-0.5 font-mono text-xs font-black text-[#0b132b]">
                    {game.version?.trim() || "v1.0"}
                  </span>
                  <h2 className="text-base font-bold text-white">Хроника обновлений</h2>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-amber-100/90">
                  {game.changelog}
                </p>
              </div>
            )}

            {/* Отзывы игроков */}
            <div className="rounded-3xl border border-white/10 bg-[#1c2541]/70 p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">
                  Отзывы игроков ({gameReviews.length})
                </h2>
                {avg !== null && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-amber/15 px-3 py-1 text-sm font-bold text-amber">
                    <span>★ {avg.toFixed(1)}</span>
                    <span className="text-xs font-normal text-slate-300">из 5</span>
                  </div>
                )}
              </div>

              {/* Форма отзыва */}
              {!currentUser ? (
                <div className="mb-6 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4 text-center">
                  <p className="text-sm text-slate-300">Войдите в аккаунт, чтобы оценивать игры и писать отзывы.</p>
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className="mt-2.5 rounded-xl bg-sky px-4 py-2 text-xs font-bold text-[#0b132b]"
                  >
                    Войти в аккаунт
                  </button>
                </div>
              ) : !canReview ? (
                <div className="mb-6 rounded-2xl border border-amber/25 bg-amber/10 p-4 text-xs text-amber-100">
                  Чтобы оставить честный отзыв, нужно провести в игре минимум <strong>10 минут</strong>.
                  Сейчас наиграно: <strong>{formatMinutes(playedSec)} мин.</strong>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mb-6 space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Ваша оценка:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setStars(n)}
                          className={`text-xl transition ${n <= stars ? "text-amber scale-110" : "text-slate-600"}`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Поделитесь впечатлениями об игре..."
                    className="w-full rounded-xl border border-white/10 bg-[#1c2541] p-3 text-sm text-white placeholder-slate-400 outline-none focus:border-sky"
                  />
                  {reviewErr && <p className="text-xs text-rose-400">{reviewErr}</p>}
                  <button
                    type="submit"
                    className="rounded-xl bg-sky px-4 py-2 text-xs font-bold text-[#0b132b] hover:brightness-110"
                  >
                    Опубликовать отзыв
                  </button>
                </form>
              )}

              {/* Список отзывов */}
              {gameReviews.length === 0 ? (
                <p className="text-sm text-slate-400">Пока никто не оставил отзыв. Станьте первым!</p>
              ) : (
                <div className="space-y-3">
                  {gameReviews.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0b132b]/60 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{r.nickname}</span>
                          <span className="text-xs text-amber">{"★".repeat(r.stars)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">
                            {new Date(r.createdAt).toLocaleDateString("ru-RU")}
                          </span>
                          {(isAdmin || currentUser?.id === r.userId) && (
                            <button
                              type="button"
                              onClick={() => deleteReview(r.id)}
                              className="text-xs text-rose-400 hover:underline"
                            >
                              Удалить
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-200">{r.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Правая колонка (4/12): Стеклянная панель запуска, установки и прогресса */}
          <div className="space-y-4 lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-white/15 bg-[#1c2541]/85 p-6 shadow-xl backdrop-blur-md">
              {game.cover && (
                <img
                  src={game.cover}
                  alt={game.title}
                  className="mb-4 aspect-video w-full rounded-2xl border border-white/10 object-cover"
                />
              )}

              <div className="space-y-2.5">
                {!isPlaying ? (
                  <button
                    type="button"
                    onClick={() => startPlay(game)}
                    className="w-full rounded-2xl bg-gradient-to-r from-sky to-cyan-400 py-3.5 text-base font-black text-[#0b132b] shadow-[0_0_24px_rgba(56,189,248,0.4)] transition hover:brightness-110"
                  >
                    ▶ Играть сейчас
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => stopPlay(game.id)}
                    className="w-full rounded-2xl bg-emerald-500 py-3.5 text-base font-black text-[#0b132b] animate-pulse"
                  >
                    ⏹ Завершить сессию
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="w-full rounded-2xl border border-white/15 bg-white/10 py-3 text-sm font-bold text-white transition hover:bg-white/15 disabled:opacity-60"
                >
                  {downloading ? "⏳ Подготовка файла..." : "⬇ Скачать установщик"}
                </button>

                {currentUser && (
                  <button
                    type="button"
                    onClick={() => (inLib ? removeFromLibrary(game.id) : addToLibrary(game.id))}
                    className={`w-full rounded-2xl border py-2.5 text-xs font-bold transition ${
                      inLib
                        ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-[#0b132b]/70 text-slate-300 hover:text-white"
                    }`}
                  >
                    {inLib ? "✓ В вашей библиотеке" : "+ Добавить в библиотеку"}
                  </button>
                )}
              </div>

              {/* Карточка статистики игрока */}
              <div className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-[#0b132b]/75 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Рейтинг игроков:</span>
                  <span className="font-bold text-amber">
                    {avg !== null ? `★ ${avg.toFixed(1)} (${count})` : "Пока нет"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Версия сборки:</span>
                  <span className="font-mono font-bold text-sky">{game.version?.trim() || "v1.0"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Наиграно вами:</span>
                  <span className="font-bold text-white">{formatMinutes(playedSec)} мин.</span>
                </div>
                {currentUser && playedSec > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Сбросить счётчик времени для этой игры?")) resetProgress(game.id);
                    }}
                    className="mt-1 w-full text-right text-[11px] text-slate-400 hover:text-rose-400"
                  >
                    Сбросить время
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Полноэкранный просмотр скриншота */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          <img src={lightboxImg} alt="Скриншот" className="max-h-[90vh] max-w-[95vw] rounded-2xl shadow-2xl" />
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute right-6 top-6 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25"
          >
            ✕ Закрыть
          </button>
        </div>
      )}
    </div>
  );
}

