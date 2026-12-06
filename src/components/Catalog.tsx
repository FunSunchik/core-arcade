"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { STUDIOS, THEMES, type Game } from "@/lib/types";
import { Cover, EmptyStub, RatingLabel } from "./ui";

export function GameCard({ game, minutes }: { game: Game; minutes?: number }) {
  const { openGame, getRating, isAdmin, setFormGame, deleteGame } = useStore();
  const r = getRating(game.id);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => openGame(game.id)}
      onKeyDown={(e) => e.key === "Enter" && openGame(game.id)}
      className="glass group fade-up relative cursor-pointer overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1.5 hover:border-sky/50 hover:shadow-[0_16px_40px_rgba(63,182,255,0.2)]"
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        <Cover game={game} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-transparent to-transparent" />
        {game.isFan && <span className="absolute left-2 top-2 rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-black uppercase text-night">Fan Game</span>}
        <span className="absolute right-2 top-2 rounded-full bg-emerald-400/90 px-2.5 py-0.5 text-[11px] font-black uppercase text-night">Бесплатно</span>
      </div>
      <div className="space-y-1.5 p-3.5">
        <h3 className="truncate text-base font-bold text-white">{game.title}</h3>
        <p className="truncate text-xs text-slate-400">
          {game.studio} · {game.year}
        </p>
        <span className="inline-block rounded-full bg-sky/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky">{game.genre}</span>
        <div>
          <RatingLabel avg={r.avg} count={r.count} size={13} />
        </div>
        {minutes !== undefined && <p className="text-xs text-amber">Вы сыграли: {minutes} мин.</p>}
        {isAdmin && (
          <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
            <button className="btn btn-ghost flex-1 !px-2 !py-1.5 !text-xs" onClick={() => setFormGame(game)}>
              ✏️ Редактировать
            </button>
            <button
              className="btn btn-danger !px-2 !py-1.5 !text-xs"
              onClick={() => confirm(`Удалить игру «${game.title}»?`) && deleteGame(game.id)}
              title="Удалить игру"
            >
              🗑️ Удалить игру
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function GameGrid({ games, showMinutes = false }: { games: Game[]; showMinutes?: boolean }) {
  const { secondsPlayed } = useStore();
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {games.map((g) => (
        <GameCard key={g.id} game={g} minutes={showMinutes ? Math.floor(secondsPlayed(g.id) / 60) : undefined} />
      ))}
    </div>
  );
}

export function AdminEmptyActions() {
  const { isAdmin, setFormGame, setAdminLoginOpen } = useStore();
  return isAdmin ? (
    <button className="btn btn-amber" onClick={() => setFormGame("new")}>
      + Добавить новую игру
    </button>
  ) : (
    <button className="btn btn-ghost" onClick={() => setAdminLoginOpen(true)}>
      🔒 Вход для администратора
    </button>
  );
}

export default function Catalog() {
  const { games, getRating } = useStore();
  const [q, setQ] = useState("");
  const [studio, setStudio] = useState("");
  const [theme, setTheme] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("rating");

  const studios = useMemo(() => Array.from(new Set([...STUDIOS, ...games.map((g) => g.studio)])), [games]);
  const themes = useMemo(() => Array.from(new Set([...THEMES, ...games.map((g) => g.genre)])), [games]);
  const years = useMemo(() => Array.from(new Set(games.map((g) => g.year))).sort((a, b) => b - a), [games]);

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const res = games.filter(
      (g) => (!ql || g.title.toLowerCase().includes(ql)) && (!studio || g.studio === studio) && (!theme || g.genre === theme) && (!year || String(g.year) === year),
    );
    const rating = (id: string) => getRating(id).avg ?? 0;
    res.sort((a, b) => {
      if (sort === "rating") return rating(b.id) - rating(a.id) || b.createdAt - a.createdAt;
      if (sort === "rating-asc") return rating(a.id) - rating(b.id);
      if (sort === "new") return b.year - a.year;
      return a.title.localeCompare(b.title, "ru");
    });
    return res;
  }, [games, q, studio, theme, year, sort, getRating]);

  return (
    <section id="catalog" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-black text-white">Магазин игр</h2>
          <p className="text-slate-400">Все игры CoreArcade — бесплатно</p>
        </div>
        {games.length > 0 && <p className="text-sm text-slate-400">Найдено: {list.length}</p>}
      </div>

      <div className="glass mb-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <input className="field" placeholder="🔍 Поиск по названию…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field" value={studio} onChange={(e) => setStudio(e.target.value)} aria-label="Студия">
          <option value="">Все студии</option>
          {studios.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="field" value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Тема">
          <option value="">Все темы</option>
          {themes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="field" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Год выхода">
          <option value="">Все годы</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select className="field" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортировка">
          <option value="rating">По рейтингу ↓</option>
          <option value="rating-asc">По рейтингу ↑</option>
          <option value="new">Сначала новые</option>
          <option value="title">По названию</option>
        </select>
      </div>

      {games.length === 0 ? (
        <EmptyStub title="Пока игр нет — добавьте первую игру через панель администратора" text="Каталог CoreArcade чист и готов к наполнению. Войдите как администратор (кнопка внизу страницы) и добавьте игры ХроноШар Games или GalaxyBall Studio.">
          <AdminEmptyActions />
        </EmptyStub>
      ) : list.length === 0 ? (
        <EmptyStub title="Ничего не найдено" text="Попробуйте изменить поисковый запрос или сбросить фильтры." />
      ) : (
        <GameGrid games={list} />
      )}
    </section>
  );
}
