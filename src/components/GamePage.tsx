"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  MIN_REVIEW_SECONDS,
  SUPPORTED_LANGUAGES,
  formatMinutes,
  formatPrice,
} from "@/lib/types";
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
    cart,
    addToCart,
    setCartOpen,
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
    settings,
    playSound,
  } = useStore();

  const lang = settings?.language ?? "ru";
  const isEn = lang === "en";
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

  const { avg, count } = getRating(game.id);
  const gameReviews = reviews.filter((r) => r.gameId === game.id);
  const inLib = currentUser?.library.includes(game.id) ?? false;
  const inCart = cart.includes(game.id);
  const isPlaying = playing.some((p) => p.gameId === game.id);
  const playedSec = secondsPlayed(game.id);
  const canReview = Boolean(currentUser && playedSec >= MIN_REVIEW_SECONDS);
  const isFree = !game.price || game.price <= 0;

  const mediaItems: { type: "trailer" | "image"; src: string; label: string }[] = [];
  const embed = game.trailerUrl ? toEmbedVideo(game.trailerUrl) : null;
  if (embed && game.trailerUrl) {
    mediaItems.push({ type: "trailer", src: game.trailerUrl, label: isEn ? "Trailer" : "Трейлер" });
  }
  if (game.cover) {
    mediaItems.push({ type: "image", src: game.cover, label: isEn ? "Cover" : "Обложка" });
  }
  if (Array.isArray(game.screenshots)) {
    game.screenshots.forEach((sc, i) => {
      if (sc.trim()) {
        mediaItems.push({
          type: "image",
          src: sc.trim(),
          label: isEn ? `Shot ${i + 1}` : `Кадр ${i + 1}`,
        });
      }
    });
  }

  const currentMedia = mediaItems[activeMediaIdx] ?? mediaItems[0] ?? null;

  const req = game.systemRequirements;
  const hasRequirements = Boolean(
    req && (req.os?.trim() || req.processor?.trim() || req.graphics?.trim() || req.memory?.trim() || req.storage?.trim())
  );
  const gameLangs = Array.isArray(game.languages) ? game.languages : [];

  function handleDownload() {
    if (!game) return;
    if (!game.downloadUrl) {
      pushToast({
        kind: "error",
        title: isEn ? "File not attached" : "Файл не прикреплён",
        text: isEn
          ? "The administrator hasn't added a download link yet."
          : "Администратор ещё не добавил ссылку на скачивание.",
      });
      return;
    }
    setDownloading(true);
    if (currentUser && !inLib) addToLibrary(game.id);
    setTimeout(() => {
      setDownloading(false);
      window.open(game.downloadUrl, "_blank", "noopener,noreferrer");
      pushToast({
        kind: "success",
        title: isEn ? "Download started" : "Загрузка началась",
        text: isEn
          ? `Installer for "${game.title}" opened.`
          : `Файл игры «${game.title}» открыт для скачивания.`,
      });
    }, 650);
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!game) return;
    const res = addReview(game.id, stars, reviewText);
    if (!res.ok) {
      setReviewErr(res.error || (isEn ? "Failed to post review" : "Ошибка публикации"));
      return;
    }
    setReviewErr("");
    setReviewText("");
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b132b]/95 backdrop-blur-md">
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background: "radial-gradient(circle at 50% 18%, #38bdf8, transparent 65%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openGame(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1c2541]/90 px-4 py-2 text-sm font-bold text-white transition hover:border-sky hover:text-sky"
          >
            ← {isEn ? "Back to Store" : "Назад в магазин"}
          </button>

          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-sky/30 bg-sky/10 px-3 py-1 font-mono text-xs font-bold text-sky">
              {isEn ? "Version" : "Версия"} {game.version?.trim() || "v1.0"}
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setFormGame(game)}
                className="rounded-xl bg-amber px-3.5 py-1.5 text-xs font-bold text-[#0b132b] hover:brightness-110"
              >
                ✏️ {isEn ? "Edit Game" : "Редактировать игру"}
              </button>
            )}
          </div>
        </div>

        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md bg-sky/15 px-2.5 py-1 text-sky">{game.studio}</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-slate-200">{game.genre}</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-slate-300">
              {game.year} {isEn ? "" : "г."}
            </span>
            {game.isFan && (
              <span className="rounded-md bg-purple-500/20 px-2.5 py-1 text-purple-200">
                {isEn ? "Fan Project" : "Фан-проект"}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">{game.title}</h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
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
                    // eslint-disable-next-line @next/next/no-img-element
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
                    <span className="text-xs">
                      {isEn ? "Screenshots and trailer coming soon" : "Скриншоты и трейлер скоро появятся"}
                    </span>
                  </div>
                )}

                <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-xs font-bold text-sky backdrop-blur-sm">
                  {game.version?.trim() || "v1.0"}
                </div>

                {currentMedia?.type === "image" && (
                  <button
                    type="button"
                    onClick={() => setLightboxImg(currentMedia.src)}
                    className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm hover:bg-sky hover:text-[#0b132b]"
                  >
                    🔍 {isEn ? "Fullscreen" : "На весь экран"}
                  </button>
                )}
              </div>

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
                          active
                            ? "scale-105 border-sky shadow-[0_0_12px_rgba(56,189,248,0.5)]"
                            : "border-transparent opacity-65 hover:opacity-100"
                        }`}
                      >
                        {item.type === "trailer" ? (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-sky/30 to-indigo-900 text-white">
                            <span className="text-lg">▶</span>
                            <span className="text-[10px] font-bold">{isEn ? "Trailer" : "Трейлер"}</span>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#1c2541]/75 p-6">
              <h2 className="mb-3 text-lg font-bold text-white">{isEn ? "About the Game" : "Об игре"}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{game.description}</p>
            </div>

            {hasRequirements && req && (
              <div className="rounded-3xl border border-white/10 bg-[#1c2541]/75 p-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                  🖥️ {isEn ? "System Requirements" : "Системные требования"}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {req.os?.trim() && (
                    <div className="rounded-2xl border border-white/5 bg-[#0b132b]/70 p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "OS" : "Операционная система"}
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{req.os}</div>
                    </div>
                  )}
                  {req.processor?.trim() && (
                    <div className="rounded-2xl border border-white/5 bg-[#0b132b]/70 p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Processor (CPU)" : "Процессор"}
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{req.processor}</div>
                    </div>
                  )}
                  {req.graphics?.trim() && (
                    <div className="rounded-2xl border border-white/5 bg-[#0b132b]/70 p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Graphics (GPU)" : "Видеокарта"}
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{req.graphics}</div>
                    </div>
                  )}
                  {req.memory?.trim() && (
                    <div className="rounded-2xl border border-white/5 bg-[#0b132b]/70 p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Memory (RAM)" : "Оперативная память"}
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{req.memory}</div>
                    </div>
                  )}
                  {req.storage?.trim() && (
                    <div className="rounded-2xl border border-white/5 bg-[#0b132b]/70 p-3.5 sm:col-span-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Storage" : "Место на диске"}
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{req.storage}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {gameLangs.length > 0 && (
              <div className="rounded-3xl border border-white/10 bg-[#1c2541]/75 p-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                  🌐 {isEn ? "Supported Languages" : "Поддерживаемые языки"}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                        <th className="pb-2.5 pr-4 font-semibold">{isEn ? "Language" : "Язык"}</th>
                        <th className="px-3 pb-2.5 text-center font-semibold">{isEn ? "Interface" : "Интерфейс"}</th>
                        <th className="px-3 pb-2.5 text-center font-semibold">{isEn ? "Full Audio" : "Озвучка"}</th>
                        <th className="pl-3 pb-2.5 text-center font-semibold">{isEn ? "Subtitles" : "Субтитры"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {gameLangs.map((entry) => {
                        const meta = SUPPORTED_LANGUAGES.find(
                          (l) =>
                            l.code.toLowerCase() === entry.language.toLowerCase() ||
                            l.ru.toLowerCase() === entry.language.toLowerCase()
                        );
                        const label = meta
                          ? isEn
                            ? `${meta.flag} ${meta.en}`
                            : `${meta.flag} ${meta.ru}`
                          : entry.language;
                        return (
                          <tr key={entry.language} className="text-slate-200">
                            <td className="py-2.5 pr-4 font-medium text-white">{label}</td>
                            <td className="px-3 py-2.5 text-center text-sky">{entry.interface ? "✓" : "—"}</td>
                            <td className="px-3 py-2.5 text-center text-sky">{entry.audio ? "✓" : "—"}</td>
                            <td className="pl-3 py-2.5 text-center text-sky">{entry.subtitles ? "✓" : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {game.changelog?.trim() && (
              <div className="rounded-3xl border border-sky/25 bg-gradient-to-br from-[#1c2541]/90 to-[#0f1a38] p-6">
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-lg bg-sky/20 px-2.5 py-1 font-mono text-xs font-bold text-sky">
                    {game.version?.trim() || "v1.0"}
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    {isEn ? "Update Changelog" : "Хроника обновлений"}
                  </h2>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{game.changelog}</p>
              </div>
            )}

            <div className="rounded-3xl border border-white/10 bg-[#1c2541]/75 p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">
                  {isEn ? `Player Reviews (${gameReviews.length})` : `Отзывы игроков (${gameReviews.length})`}
                </h2>
                {avg !== null && (
                  <div className="flex items-center gap-2 rounded-xl bg-amber/15 px-3 py-1 text-sm font-bold text-amber">
                    <span>★ {avg.toFixed(1)}</span>
                    <span className="text-xs text-amber/80">{isEn ? "out of 5" : "из 5"}</span>
                  </div>
                )}
              </div>

              {!currentUser ? (
                <div className="mb-5 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4 text-sm text-slate-300">
                  <p>
                    {isEn
                      ? "Sign in to rate games and write reviews."
                      : "Войдите в аккаунт, чтобы оценивать игры и писать отзывы."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className="mt-2.5 rounded-xl bg-sky px-4 py-2 text-xs font-bold text-[#0b132b]"
                  >
                    {isEn ? "Sign in" : "Войти в аккаунт"}
                  </button>
                </div>
              ) : !canReview ? (
                <div className="mb-5 rounded-2xl border border-amber/25 bg-amber/10 p-4 text-xs text-amber">
                  {isEn ? (
                    <>
                      To leave an honest review, play for at least <b>10 minutes</b>. Current playtime:{" "}
                      <b>{formatMinutes(playedSec)} min.</b>
                    </>
                  ) : (
                    <>
                      Чтобы оставить честный отзыв, нужно провести в игре минимум <b>10 минут</b>. Сейчас
                      наиграно: <b>{formatMinutes(playedSec)} мин.</b>
                    </>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mb-6 space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-300">{isEn ? "Your rating:" : "Ваша оценка:"}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setStars(n)}
                          className={`text-xl transition ${n <= stars ? "scale-110 text-amber" : "text-slate-600"}`}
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
                    placeholder={
                      isEn ? "Share your thoughts about the game..." : "Поделитесь впечатлениями об игре..."
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#1c2541] p-3 text-sm text-white placeholder-slate-400 outline-none focus:border-sky"
                  />
                  {reviewErr && <p className="text-xs text-rose-400">{reviewErr}</p>}
                  <button
                    type="submit"
                    className="rounded-xl bg-sky px-4 py-2 text-xs font-bold text-[#0b132b] hover:brightness-110"
                  >
                    {isEn ? "Post Review" : "Опубликовать отзыв"}
                  </button>
                </form>
              )}

              {gameReviews.length === 0 ? (
                <p className="text-sm text-slate-400">
                  {isEn ? "No reviews yet. Be the first!" : "Пока никто не оставил отзыв. Станьте первым!"}
                </p>
              ) : (
                <div className="space-y-3">
                  {gameReviews.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{r.nickname}</span>
                          <span className="text-xs text-amber">{"★".repeat(r.stars)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-slate-400">
                            {new Date(r.createdAt).toLocaleDateString(isEn ? "en-US" : "ru-RU")}
                          </span>
                          {(isAdmin || currentUser?.id === r.userId) && (
                            <button
                              type="button"
                              onClick={() => deleteReview(r.id)}
                              className="text-xs text-rose-400 hover:underline"
                            >
                              {isEn ? "Delete" : "Удалить"}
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

          <div className="space-y-5 lg:col-span-4">
            <div className="sticky top-6 space-y-5">
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#1c2541]/90 shadow-xl">
                {game.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={game.cover} alt={game.title} className="aspect-[3/4] w-full object-cover" />
                )}

                <div className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{isEn ? "Price:" : "Стоимость:"}</span>
                    <span className={`text-xl font-black ${isFree ? "text-emerald-400" : "text-amber"}`}>
                      {formatPrice(game.price, lang)}
                    </span>
                  </div>

                  {inLib ? (
                    <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 py-3 text-center text-sm font-black text-emerald-300">
                      ✅ {isEn ? "In Your Library" : "В вашей библиотеке"}
                    </div>
                  ) : inCart ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setCartOpen(true);
                      }}
                      className="w-full rounded-2xl border border-amber/40 bg-amber/20 py-3.5 text-sm font-black text-amber transition hover:bg-amber/30"
                    >
                      🛍️ {isEn ? "In Cart — Checkout" : "В корзине — Оформить"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playSound("coin");
                        addToCart(game.id);
                      }}
                      className="w-full rounded-2xl bg-gradient-to-r from-amber to-orange-400 py-3.5 text-base font-black text-[#0b132b] shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110"
                    >
                      🛒 {isEn ? "Add to Cart" : "В корзину"}
                    </button>
                  )}

                  {!isPlaying ? (
                    <button
                      type="button"
                      onClick={() => startPlay(game)}
                      className="w-full rounded-2xl bg-gradient-to-r from-sky to-cyan-400 py-3 text-sm font-black text-[#0b132b] shadow-[0_0_20px_rgba(56,189,248,0.3)] transition hover:brightness-110"
                    >
                      ▶ {isEn ? "Play Now" : "Играть сейчас"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => stopPlay(game.id)}
                      className="w-full animate-pulse rounded-2xl bg-emerald-500 py-3 text-sm font-black text-[#0b132b]"
                    >
                      ⏹ {isEn ? "Stop Session" : "Завершить сессию"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={downloading}
                    className="w-full rounded-2xl border border-white/15 bg-[#0b132b] py-3 text-sm font-bold text-white transition hover:border-sky hover:text-sky disabled:opacity-60"
                  >
                    {downloading
                      ? isEn
                        ? "⏳ Preparing file..."
                        : "⏳ Подготовка файла..."
                      : isEn
                      ? "⬇ Download Installer"
                      : "⬇ Скачать установщик"}
                  </button>

                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => (inLib ? removeFromLibrary(game.id) : addToLibrary(game.id))}
                      className={`w-full rounded-2xl border py-2.5 text-xs font-bold transition ${
                        inLib
                          ? "border-white/10 bg-[#0b132b]/70 text-slate-400 hover:text-rose-300"
                          : "border-white/10 bg-[#0b132b]/70 text-slate-300 hover:text-white"
                      }`}
                    >
                      {inLib
                        ? isEn
                          ? "Remove from library"
                          : "Убрать из библиотеки"
                        : isEn
                        ? "+ Add to library directly"
                        : "+ Добавить в библиотеку сразу"}
                    </button>
                  )}

                  <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">{isEn ? "Player Rating:" : "Рейтинг игроков:"}</span>
                      <span className="font-bold text-amber">
                        {avg !== null
                          ? `★ ${avg.toFixed(1)} (${count})`
                          : isEn
                          ? "None yet"
                          : "Пока нет"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{isEn ? "Build Version:" : "Версия сборки:"}</span>
                      <span className="font-mono font-bold text-sky">{game.version?.trim() || "v1.0"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{isEn ? "Your Playtime:" : "Наиграно вами:"}</span>
                      <span className="font-bold text-white">
                        {formatMinutes(playedSec)} {isEn ? "min." : "мин."}
                      </span>
                    </div>
                    {currentUser && playedSec > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            confirm(
                              isEn
                                ? "Reset playtime counter for this game?"
                                : "Сбросить счётчик времени для этой игры?"
                            )
                          ) {
                            resetProgress(game.id);
                          }
                        }}
                        className="mt-1 w-full text-right text-[11px] text-slate-400 hover:text-rose-400"
                      >
                        {isEn ? "Reset playtime" : "Сбросить время"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightboxImg} alt="Fullscreen" className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain" />
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute right-6 top-6 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25"
          >
            ✕ {isEn ? "Close" : "Закрыть"}
          </button>
        </div>
      )}
    </div>
  );
}
