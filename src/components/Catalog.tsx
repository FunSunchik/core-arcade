"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { GENRES, STUDIOS, formatPrice, plural, type Game } from "@/lib/types";
import { Arkie } from "./Arkie";
import { ArcadeButton, Cover } from "./ui";

type ShopTab = "overview" | "catalog" | "recommended" | "top10";

function GameCard({ game, rank }: { game: Game; rank?: number }) {
  const {
    openGame,
    getRating,
    currentUser,
    cart,
    addToCart,
    setCartOpen,
    settings,
    playSound,
  } = useStore();

  const isEn = settings?.language === "en";
  const { avg, count } = getRating(game.id);
  const owned = currentUser?.library.includes(game.id) ?? false;
  const inCart = cart.includes(game.id);
  const priceLabel = formatPrice(game.price ?? 0, settings?.language);

  const handleCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (owned) {
      playSound("click");
      openGame(game.id);
      return;
    }
    if (inCart) {
      playSound("click");
      setCartOpen(true);
      return;
    }
    addToCart(game.id);
  };

  return (
    <article
      onClick={() => {
        playSound("click");
        openGame(game.id);
      }}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c2541]/85 transition duration-200 hover:-translate-y-1 hover:border-sky/45 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
    >
      {/* Вертикальный постер (формат 3:4) */}
      <div className="relative w-full overflow-hidden bg-[#0b132b]">
        <Cover
          src={game.cover || game.banner}
          alt={game.title}
          variant="poster"
          className="transition duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c2541] via-transparent to-black/30 opacity-90" />

        {typeof rank === "number" && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-lg bg-amber px-2 py-0.5 text-[11px] font-black text-[#0b132b] shadow-lg sm:px-2.5 sm:py-1 sm:text-xs">
            #{rank} {isEn ? "TOP" : "ТОП"}
          </div>
        )}

        {game.isFan && (
          <div className="absolute right-2.5 top-2.5 rounded-lg border border-purple-400/30 bg-purple-500/25 px-2 py-0.5 text-[10px] font-semibold text-purple-200 backdrop-blur-sm sm:text-[11px]">
            {isEn ? "Fan Game" : "Фан-игра"}
          </div>
        )}

        {/* Версия игры в левом нижнем углу постера */}
        <div className="absolute bottom-2 left-2 rounded-md border border-white/15 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky backdrop-blur-sm sm:bottom-2.5 sm:left-2.5 sm:px-2 sm:text-[11px]">
          {game.version?.trim() || "v1.0"}
        </div>

        {/* Бейдж цены в правом нижнем углу постера */}
        <div
          className={`absolute bottom-2 right-2 rounded-md border px-2 py-0.5 text-[11px] font-extrabold backdrop-blur-sm sm:bottom-2.5 sm:right-2.5 sm:text-xs ${
            (game.price ?? 0) === 0
              ? "border-emerald-400/40 bg-emerald-500/25 text-emerald-200"
              : "border-amber/40 bg-[#0b132b]/85 text-amber"
          }`}
        >
          {priceLabel}
        </div>
      </div>

      {/* Информация об игре */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-slate-400 sm:text-xs">
          <span className="truncate font-medium text-sky/90">
            {game.studio || (isEn ? "Indie Studio" : "Независимая студия")}
          </span>
          <span className="shrink-0">{game.year}</span>
        </div>

        <h3 className="line-clamp-1 text-sm font-bold text-white transition group-hover:text-sky sm:text-base">
          {game.title}
        </h3>

        <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-relaxed text-slate-300/85 sm:mt-1.5 sm:text-xs">
          {game.description}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-slate-300 sm:text-[11px]">
            {game.genre}
          </span>

          <div className="flex items-center gap-1 text-[11px] sm:text-xs">
            <span className="text-amber">★</span>
            {avg !== null ? (
              <>
                <span className="font-bold text-white">{avg.toFixed(1)}</span>
                <span className="hidden text-slate-400 sm:inline">
                  ({count} {plural(count, "отзыв", "отзыва", "отзывов")})
                </span>
              </>
            ) : (
              <span className="text-slate-400">—</span>
            )}
          </div>
        </div>

        {/* Кнопка корзины / библиотеки */}
        <div className="mt-3 border-t border-white/10 pt-2.5">
          <ArcadeButton
            type="button"
            variant={owned ? "ghost" : inCart ? "amber" : "primary"}
            sound={owned ? "click" : "coin"}
            onClick={handleCartClick}
            className="w-full justify-center py-1.5 text-xs sm:py-2"
          >
            {owned
              ? isEn
                ? "✅ In Library"
                : "✅ В библиотеке"
              : inCart
              ? isEn
                ? "🛍️ In Cart"
                : "🛍️ В корзине"
              : isEn
              ? `🛒 Add (${priceLabel})`
              : `🛒 В корзину • ${priceLabel}`}
          </ArcadeButton>
        </div>
      </div>
    </article>
  );
}

export default function Catalog() {
  const { games, users, reviews, currentUser, getRating, openGame, settings, playSound } = useStore();
  const isEn = settings?.language === "en";

  const [tab, setTab] = useState<ShopTab>("overview");
  const [query, setQuery] = useState("");
  const [studio, setStudio] = useState("all");
  const [genre, setGenre] = useState("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const [sort, setSort] = useState<"newest" | "rating" | "price_asc">("newest");

  const allGenres = useMemo(() => {
    const s = new Set<string>(GENRES);
    for (const g of games) if (g.genre) s.add(g.genre);
    return Array.from(s);
  }, [games]);

  const allStudios = useMemo(() => {
    const s = new Set<string>(STUDIOS);
    for (const g of games) if (g.studio) s.add(g.studio);
    return Array.from(s);
  }, [games]);

  // Персональные рекомендации на основе запусков и библиотеки игрока
  const recommendedGames = useMemo(() => {
    if (!games.length) return [];
    const genreScores: Record<string, number> = {};
    const studioScores: Record<string, number> = {};
    const playedSet = new Set<string>();

    if (currentUser) {
      for (const gid of currentUser.library) {
        const g = games.find((x) => x.id === gid);
        if (g) {
          genreScores[g.genre] = (genreScores[g.genre] || 0) + 3;
          studioScores[g.studio] = (studioScores[g.studio] || 0) + 2;
        }
      }
      for (const [gid, sec] of Object.entries(currentUser.playtime)) {
        if (sec > 0) {
          playedSet.add(gid);
          const g = games.find((x) => x.id === gid);
          if (g) {
            const weight = Math.min(10, Math.ceil(sec / 60));
            genreScores[g.genre] = (genreScores[g.genre] || 0) + weight;
            studioScores[g.studio] = (studioScores[g.studio] || 0) + Math.ceil(weight / 2);
          }
        }
      }
    }

    const hasHistory = Object.keys(genreScores).length > 0;
    return [...games]
      .map((g) => {
        const { avg, count } = getRating(g.id);
        let score = (avg ?? 3.5) + count * 0.2;
        if (hasHistory) {
          score += (genreScores[g.genre] || 0) * 2.5;
          score += (studioScores[g.studio] || 0) * 1.5;
          if (!playedSet.has(g.id)) score += 4;
        }
        return { game: g, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.game);
  }, [games, currentUser, getRating]);

  // Топ-10 игр месяца
  const top10Games = useMemo(() => {
    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return [...games]
      .map((g) => {
        const gameReviews = reviews.filter((r) => r.gameId === g.id);
        const recentReviews = gameReviews.filter((r) => r.createdAt >= monthAgo);
        const avg = gameReviews.length
          ? gameReviews.reduce((s, r) => s + r.stars, 0) / gameReviews.length
          : 0;
        let totalSeconds = 0;
        for (const u of users) totalSeconds += u.playtime[g.id] || 0;
        const popularityScore =
          avg * 12 + recentReviews.length * 6 + gameReviews.length * 3 + Math.min(30, totalSeconds / 60);
        return { game: g, popularityScore };
      })
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, 10)
      .map((x) => x.game);
  }, [games, reviews, users]);

  // Фильтрация для вкладки «Каталог»
  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games
      .filter((g) => {
        if (studio !== "all" && g.studio !== studio) return false;
        if (genre !== "all" && g.genre !== genre) return false;
        if (priceFilter === "free" && (g.price ?? 0) > 0) return false;
        if (priceFilter === "paid" && (g.price ?? 0) === 0) return false;
        if (q && !`${g.title} ${g.studio} ${g.genre} ${g.description}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "rating") return (getRating(b.id).avg ?? 0) - (getRating(a.id).avg ?? 0);
        if (sort === "price_asc") return (a.price ?? 0) - (b.price ?? 0);
        return b.createdAt - a.createdAt;
      });
  }, [games, query, studio, genre, priceFilter, sort, getRating]);

  const newestGames = useMemo(() => [...games].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8), [games]);

  const tabs: { id: ShopTab; label: string; badge?: string }[] = [
    { id: "overview", label: isEn ? "✨ Featured" : "✨ Обзор" },
    { id: "catalog", label: isEn ? "🗂️ Catalog" : "🗂️ Каталог", badge: String(games.length) },
    { id: "recommended", label: isEn ? "🎯 For You" : "🎯 Для вас" },
    { id: "top10", label: isEn ? "🏆 Top 10" : "🏆 Топ-10 месяца" },
  ];

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8">
      {/* Панель вкладок магазина */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 sm:mb-8">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playSound("click");
                  setTab(t.id);
                }}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                  active
                    ? "bg-gradient-to-r from-sky to-cyan-400 text-[#0b132b] shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                    : "border border-white/10 bg-[#1c2541]/70 text-slate-200 hover:border-sky/40 hover:text-white"
                }`}
              >
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                      active ? "bg-[#0b132b]/20 text-[#0b132b]" : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Если каталог пока пуст */}
      {games.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#1c2541]/50 px-6 py-16 text-center">
          <Arkie mood="happy" size={88} />
          <h3 className="mt-4 text-xl font-bold text-white">
            {isEn ? "CoreArcade Store is empty" : "Каталог CoreArcade пока пуст"}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            {isEn
              ? "Arkie is warming up the servers! New games are coming soon."
              : "Арки уже разогрел игровые серверы! Скоро здесь появятся первые релизы."}
          </p>
        </div>
      ) : (
        <>
          {/* ВКЛАДКА 1: ОБЗОР */}
          {tab === "overview" && (
            <div className="space-y-8 sm:space-y-10">
              {recommendedGames[0] && (
                <div
                  onClick={() => {
                    playSound("click");
                    openGame(recommendedGames[0].id);
                  }}
                  className="group relative cursor-pointer overflow-hidden rounded-3xl border border-sky/25 bg-gradient-to-r from-[#1c2541] via-[#16203c] to-[#0b132b] p-5 sm:p-8"
                >
                  <div className="grid items-center gap-6 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <div className="inline-flex items-center gap-2 rounded-full border border-amber/30 bg-amber/15 px-3 py-1 text-xs font-bold text-amber">
                        <span>★ {isEn ? "CoreArcade Choice" : "Выбор CoreArcade"}</span>
                        <span>•</span>
                        <span className="font-mono">{recommendedGames[0].version || "v1.0"}</span>
                        <span>•</span>
                        <span>{formatPrice(recommendedGames[0].price ?? 0, settings?.language)}</span>
                      </div>
                      <h2 className="mt-3 text-2xl font-black text-white transition group-hover:text-sky sm:text-3xl">
                        {recommendedGames[0].title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">
                        {recommendedGames[0].description}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span className="rounded-xl bg-sky px-5 py-2.5 text-sm font-bold text-[#0b132b]">
                          {isEn ? "Open Game Page →" : "Смотреть страницу игры →"}
                        </span>
                        <span className="text-xs text-slate-400">
                          {isEn ? "Studio:" : "Студия:"}{" "}
                          <strong className="text-slate-200">{recommendedGames[0].studio}</strong>
                        </span>
                      </div>
                    </div>
                    <div className="md:col-span-5">
                      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0b132b] shadow-2xl">
                        <Cover
                          src={recommendedGames[0].banner || recommendedGames[0].cover}
                          alt={recommendedGames[0].title}
                          variant="banner"
                          className="transition duration-300 group-hover:scale-105"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white sm:text-xl">
                    🔥 {isEn ? "Fresh Releases" : "Свежие релизы"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setTab("catalog");
                    }}
                    className="text-xs font-semibold text-sky hover:underline sm:text-sm"
                  >
                    {isEn ? `Full catalog (${games.length}) →` : `Весь каталог (${games.length}) →`}
                  </button>
                </div>
                {/* По 2 вертикальных постера в ряд на телефоне, 3-4 на десктопе */}
                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                  {newestGames.map((g) => (
                    <GameCard key={g.id} game={g} />
                  ))}
                </div>
              </div>

              {top10Games.length > 0 && (
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white sm:text-xl">
                      🏆 {isEn ? "Monthly Leaders" : "Лидеры месяца"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setTab("top10");
                      }}
                      className="text-xs font-semibold text-amber hover:underline sm:text-sm"
                    >
                      {isEn ? "Open Top 10 →" : "Открыть Топ-10 →"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                    {top10Games.slice(0, 4).map((g, idx) => (
                      <GameCard key={g.id} game={g} rank={idx + 1} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ВКЛАДКА 2: ПОЛНЫЙ КАТАЛОГ */}
          {tab === "catalog" && (
            <div>
              <div className="mb-6 grid gap-3 rounded-2xl border border-white/10 bg-[#1c2541]/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isEn ? "Search by title, studio..." : "Поиск по названию, студии..."}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3.5 py-2 text-sm text-white placeholder-slate-400 outline-none focus:border-sky"
                />
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="all">{isEn ? "All genres" : "Все жанры"}</option>
                  {allGenres.map((gn) => (
                    <option key={gn} value={gn}>
                      {gn}
                    </option>
                  ))}
                </select>
                <select
                  value={studio}
                  onChange={(e) => setStudio(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="all">{isEn ? "All studios" : "Все студии"}</option>
                  {allStudios.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(e.target.value as "all" | "free" | "paid")}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="all">{isEn ? "Any price" : "Любая цена"}</option>
                  <option value="free">{isEn ? "Free (0 ₽)" : "Бесплатные (0 ₽)"}</option>
                  <option value="paid">{isEn ? "Paid" : "Платные"}</option>
                </select>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as "newest" | "rating" | "price_asc")}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="newest">{isEn ? "Newest first" : "Сначала новые"}</option>
                  <option value="rating">{isEn ? "Top rated" : "По оценкам игроков"}</option>
                  <option value="price_asc">{isEn ? "Price: low to high" : "Сначала дешевле"}</option>
                </select>
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#1c2541]/40 p-10 text-center">
                  <p className="text-base font-semibold text-white">
                    {isEn ? "No games match these filters" : "По этим фильтрам игр не найдено"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setQuery("");
                      setGenre("all");
                      setStudio("all");
                      setPriceFilter("all");
                    }}
                    className="mt-3 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-sky hover:bg-white/15"
                  >
                    {isEn ? "Reset filters" : "Сбросить фильтры"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                  {filteredCatalog.map((g) => (
                    <GameCard key={g.id} game={g} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ВКЛАДКА 3: ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ */}
          {tab === "recommended" && (
            <div>
              <div className="mb-6 flex items-center gap-4 rounded-2xl border border-sky/25 bg-[#1c2541]/70 p-4">
                <Arkie mood="search" size={56} />
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isEn ? "Personal Picks by Arkie" : "Персональная подборка от Арки"}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {currentUser
                      ? isEn
                        ? "Arkie analyzes the genres and studios you play most to recommend matching titles."
                        : "Алгоритм анализирует жанры и студии игр, которые вы запускаете или добавляете в библиотеку, и подбирает похожие проекты."
                      : isEn
                      ? "Sign in and play games so Arkie can learn your favorite genres."
                      : "Войдите в аккаунт и запускайте игры — Арки изучит ваши любимые жанры и соберёт личные рекомендации."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {recommendedGames.map((g) => (
                  <GameCard key={g.id} game={g} />
                ))}
              </div>
            </div>
          )}

          {/* ВКЛАДКА 4: ТОП-10 ИГР МЕСЯЦА */}
          {tab === "top10" && (
            <div>
              <div className="mb-6 flex items-center gap-4 rounded-2xl border border-amber/30 bg-amber/10 p-4">
                <Arkie mood="stars" size={56} />
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isEn ? "Top 10 Games of the Month" : "Топ-10 лучших игр месяца на CoreArcade"}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {isEn
                      ? "Ranked automatically by player ratings, recent reviews, and total playtime."
                      : "Рейтинг формируется автоматически на основе оценок игроков, свежих отзывов и проведённого времени в играх."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {top10Games.map((g, i) => (
                  <GameCard key={g.id} game={g} rank={i + 1} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
