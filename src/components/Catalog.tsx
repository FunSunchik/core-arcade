"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Cover, Stars } from "./ui";
import { ERAS, STUDIOS, THEMES, plural, type Game } from "@/lib/types";
import { Arkie } from "./Arkie";

type ShopTab = "overview" | "catalog" | "recommended" | "top10";

function GameCard({ game, rank }: { game: Game; rank?: number }) {
  const { openGame, getRating, currentUser, isAdmin, setFormGame, deleteGame } = useStore();
  const { avg, count } = getRating(game.id);
  const era = ERAS.find((e) => e.id === game.era);
  const owned = currentUser?.library.includes(game.id) ?? false;

  return (
    <article
      onClick={() => openGame(game.id)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c2541]/80 transition duration-200 hover:-translate-y-1 hover:border-sky/40 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b132b]">
        {game.cover ? (
          <img
            src={game.cover}
            alt={game.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky/20 via-[#1c2541] to-amber/15">
            <Arkie mood="cool" size={56} />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#1c2541] via-transparent to-black/30 opacity-85" />

        {typeof rank === "number" && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-lg bg-amber px-2.5 py-1 text-xs font-black text-[#0b132b] shadow-lg">
            #{rank} ТОП
          </div>
        )}

        {game.isFan && (
          <div className="absolute right-2.5 top-2.5 rounded-lg border border-purple-400/30 bg-purple-500/20 px-2 py-0.5 text-[11px] font-semibold text-purple-200 backdrop-blur-sm">
            Фан-игра
          </div>
        )}

        {/* Версия игры в левом нижнем углу карточки */}
        <div className="absolute bottom-2.5 left-2.5 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[11px] font-bold text-sky backdrop-blur-sm">
          {game.version?.trim() || "v1.0"}
        </div>

        {owned && (
          <div className="absolute bottom-2.5 right-2.5 rounded-md border border-emerald-400/30 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-sm">
            В библиотеке
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="truncate font-medium text-sky/90">{game.studio || "Независимая студия"}</span>
          <span>{game.year}</span>
        </div>

        <h3 className="line-clamp-1 text-base font-bold text-white transition group-hover:text-sky">
          {game.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-300/85">
          {game.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
            {game.genre}
          </span>
          {era && (
            <span
              className="rounded-md px-2 py-0.5 text-[11px] font-medium"
              style={{ backgroundColor: `${era.color}20`, color: era.color }}
            >
              {era.range}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-amber">★</span>
            {avg !== null ? (
              <>
                <span className="font-bold text-white">{avg.toFixed(1)}</span>
                <span className="text-slate-400">
                  ({count} {plural(count, "отзыв", "отзыва", "отзывов")})
                </span>
              </>
            ) : (
              <span className="text-slate-400">Нет оценок</span>
            )}
          </div>

          {isAdmin ? (
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setFormGame(game)}
                title="Редактировать"
                className="rounded-lg bg-white/10 px-2 py-1 text-xs text-slate-200 hover:bg-sky hover:text-[#0b132b]"
              >
                ✏️
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Удалить игру «${game.title}»?`)) deleteGame(game.id);
                }}
                title="Удалить"
                className="rounded-lg bg-white/10 px-2 py-1 text-xs text-rose-300 hover:bg-rose-500 hover:text-white"
              >
                🗑️
              </button>
            </div>
          ) : (
            <span className="text-xs font-semibold text-sky group-hover:translate-x-0.5 transition">
              Открыть →
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Catalog() {
  const { games, users, reviews, currentUser, getRating, openGame, isAdmin, setFormGame } = useStore();
  const [tab, setTab] = useState<ShopTab>("overview");
  const [query, setQuery] = useState("");
  const [studio, setStudio] = useState("all");
  const [genre, setGenre] = useState("all");
  const [era, setEra] = useState("all");
  const [sort, setSort] = useState<"newest" | "rating" | "year">("newest");

  const allGenres = useMemo(() => {
    const s = new Set<string>(THEMES);
    for (const g of games) if (g.genre) s.add(g.genre);
    return Array.from(s);
  }, [games]);

  const allStudios = useMemo(() => {
    const s = new Set<string>(STUDIOS);
    for (const g of games) if (g.studio) s.add(g.studio);
    return Array.from(s);
  }, [games]);

  // Умные рекомендации на основе запусков и библиотеки пользователя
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

  // Топ-10 игр месяца (рейтинг + отзывы + время игроков)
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
        const popularityScore = avg * 12 + recentReviews.length * 6 + gameReviews.length * 3 + Math.min(30, totalSeconds / 60);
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
        if (era !== "all" && g.era !== era) return false;
        if (q && !`${g.title} ${g.studio} ${g.genre} ${g.description}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "rating") {
          return (getRating(b.id).avg ?? 0) - (getRating(a.id).avg ?? 0);
        }
        if (sort === "year") return b.year - a.year;
        return b.createdAt - a.createdAt;
      });
  }, [games, query, studio, genre, era, sort, getRating]);

  const newestGames = useMemo(() => [...games].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6), [games]);

  const tabs: { id: ShopTab; label: string; badge?: string }[] = [
    { id: "overview", label: "✨ Обзор" },
    { id: "catalog", label: "🗂️ Каталог", badge: String(games.length) },
    { id: "recommended", label: "🎯 Для вас" },
    { id: "top10", label: "🏆 Топ-10 месяца" },
  ];

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Панель вкладок магазина */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-sky to-cyan-400 text-[#0b132b] shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                    : "border border-white/10 bg-[#1c2541]/70 text-slate-200 hover:border-sky/40 hover:text-white"
                }`}
              >
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs ${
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

        {isAdmin && (
          <button
            type="button"
            onClick={() => setFormGame("new")}
            className="rounded-xl bg-amber px-4 py-2.5 text-sm font-bold text-[#0b132b] shadow-lg transition hover:brightness-110"
          >
            + Добавить игру
          </button>
        )}
      </div>

      {/* Если игр в каталоге пока нет */}
      {games.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#1c2541]/50 px-6 py-16 text-center">
          <Arkie mood="happy" size={88} />
          <h3 className="mt-4 text-xl font-bold text-white">Каталог CoreArcade пока пуст</h3>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Арки уже разогрел игровые серверы! Администратор может добавить первую игру прямо сейчас.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setFormGame("new")}
              className="mt-5 rounded-xl bg-sky px-5 py-2.5 text-sm font-bold text-[#0b132b] hover:brightness-110"
            >
              + Добавить первую игру
            </button>
          )}
        </div>
      ) : (
        <>
          {/* ВКЛАДКА 1: ОБЗОР */}
          {tab === "overview" && (
            <div className="space-y-10">
              {recommendedGames[0] && (
                <div
                  onClick={() => openGame(recommendedGames[0].id)}
                  className="group relative cursor-pointer overflow-hidden rounded-3xl border border-sky/25 bg-gradient-to-r from-[#1c2541] via-[#16203c] to-[#0b132b] p-6 sm:p-8"
                >
                  <div className="grid items-center gap-6 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <div className="inline-flex items-center gap-2 rounded-full border border-amber/30 bg-amber/15 px-3 py-1 text-xs font-bold text-amber">
                        <span>★ Выбор CoreArcade</span>
                        <span>•</span>
                        <span className="font-mono">{recommendedGames[0].version || "v1.0"}</span>
                      </div>
                      <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl group-hover:text-sky transition">
                        {recommendedGames[0].title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">
                        {recommendedGames[0].description}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span className="rounded-xl bg-sky px-5 py-2.5 text-sm font-bold text-[#0b132b]">
                          Смотреть страницу игры →
                        </span>
                        <span className="text-xs text-slate-400">
                          Студия: <strong className="text-slate-200">{recommendedGames[0].studio}</strong>
                        </span>
                      </div>
                    </div>
                    <div className="md:col-span-5">
                      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/15 bg-[#0b132b] shadow-2xl">
                        {recommendedGames[0].cover ? (
                          <img
                            src={recommendedGames[0].cover}
                            alt={recommendedGames[0].title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Arkie mood="stars" size={76} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">🔥 Свежие релизы</h3>
                  <button
                    type="button"
                    onClick={() => setTab("catalog")}
                    className="text-sm font-semibold text-sky hover:underline"
                  >
                    Весь каталог ({games.length}) →
                  </button>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {newestGames.map((g) => (
                    <GameCard key={g.id} game={g} />
                  ))}
                </div>
              </div>

              {top10Games.length > 0 && (
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white">🏆 Лидеры месяца</h3>
                    <button
                      type="button"
                      onClick={() => setTab("top10")}
                      className="text-sm font-semibold text-amber hover:underline"
                    >
                      Открыть Топ-10 →
                    </button>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {top10Games.slice(0, 3).map((g, idx) => (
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
                  placeholder="Поиск по названию, студии..."
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3.5 py-2 text-sm text-white placeholder-slate-400 outline-none focus:border-sky"
                />
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="all">Все жанры</option>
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
                  <option value="all">Все студии</option>
                  {allStudios.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="all">Все эпохи</option>
                  {ERAS.map((er) => (
                    <option key={er.id} value={er.id}>
                      {er.name} ({er.range})
                    </option>
                  ))}
                </select>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as "newest" | "rating" | "year")}
                  className="rounded-xl border border-white/10 bg-[#0b132b] px-3 py-2 text-sm text-white outline-none focus:border-sky"
                >
                  <option value="newest">Сначала новые</option>
                  <option value="rating">По оценкам игроков</option>
                  <option value="year">По году выхода</option>
                </select>
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#1c2541]/40 p-10 text-center">
                  <p className="text-base font-semibold text-white">По этим фильтрам игр не найдено</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setGenre("all");
                      setStudio("all");
                      setEra("all");
                    }}
                    className="mt-3 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-sky hover:bg-white/15"
                  >
                    Сбросить фильтры
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  <h3 className="text-base font-bold text-white">Персональная подборка от Арки</h3>
                  <p className="text-xs text-slate-300">
                    {currentUser
                      ? "Алгоритм анализирует жанры и студии игр, которые вы запускаете или добавляете в библиотеку, и подбирает похожие проекты."
                      : "Войдите в аккаунт и запускайте игры — Арки изучит ваши любимые жанры и соберёт личные рекомендации."}
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  <h3 className="text-base font-bold text-white">Топ-10 лучших игр месяца на CoreArcade</h3>
                  <p className="text-xs text-slate-300">
                    Рейтинг формируется автоматически на основе оценок игроков, свежих отзывов и проведённого времени в играх.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
export function AdminEmptyActions() {
  const { isAdmin, setFormGame } = useStore();
  if (!isAdmin) return null;
  return (
    <div className="mt-4 flex justify-center">
      <button
        type="button"
        onClick={() => setFormGame("new")}
        className="rounded-xl bg-gradient-to-r from-amber to-[#f97316] px-4 py-2 text-xs font-extrabold text-[#0b132b] transition hover:brightness-110"
      >
        + Добавить первую игру
      </button>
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

        export function GameGrid({ items, games, showMinutes }: { items?: Game[]; games?: Game[]; showMinutes?: boolean }) {
  const { openGame, getRating, secondsPlayed } = useStore();
  const list = games ?? items ?? [];
  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((g) => {
        const rating = getRating(g.id);
        const mins = Math.round(secondsPlayed(g.id) / 60);
        return (
          <article key={g.id} onClick={() => openGame(g.id)} className="group cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-[#121933]/80 transition hover:-translate-y-1 hover:border-sky/40 hover:shadow-xl">
            <div className="relative h-44 w-full overflow-hidden bg-[#0b132b]">
              <Cover src={g.cover} title={g.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
              <span className="absolute bottom-2.5 left-2.5 rounded-md border border-white/15 bg-[#0b132b]/85 px-2 py-0.5 font-mono text-[11px] font-bold text-sky backdrop-blur-md">
                {g.version || "v1.0"}
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                <span>{g.studio}</span>
                <span>{g.genre} • {g.year}</span>
              </div>
              <h3 className="mt-1 line-clamp-1 text-base font-extrabold text-white group-hover:text-sky">{g.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{g.description}</p>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                <Stars value={rating.avg} count={rating.count} />
                <span className="font-bold text-sky">{showMinutes && mins > 0 ? ${mins} мин •  : ""}Открыть →</span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
