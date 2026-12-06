"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { ERAS, plural, type EraId } from "@/lib/types";
import { AdminEmptyActions, GameGrid } from "./Catalog";
import { Cover, EmptyStub, Label, Stars } from "./ui";

/* ---------------- Библиотека ---------------- */
export function LibraryView() {
  const { currentUser, games, setAuthMode, setView } = useStore();
  if (!currentUser) {
    return (
      <Wrap title="Моя библиотека" sub="Игры, добавленные в вашу коллекцию">
        <EmptyStub title="Войдите, чтобы увидеть библиотеку" text="Личная библиотека, счётчик наигранных минут и отзывы привязаны к вашему аккаунту.">
          <button className="btn btn-primary" onClick={() => setAuthMode("login")}>Войти</button>
          <button className="btn btn-ghost" onClick={() => setAuthMode("register")}>Регистрация</button>
        </EmptyStub>
      </Wrap>
    );
  }
  const mine = games.filter((g) => currentUser.library.includes(g.id));
  return (
    <Wrap title="Моя библиотека" sub={`Игроку ${currentUser.nickname} принадлежит игр: ${mine.length}`}>
      {mine.length === 0 ? (
        <EmptyStub title="Библиотека пуста" text="Откройте страницу любой игры и нажмите «Загрузить / Добавить в библиотеку».">
          <button className="btn btn-primary" onClick={() => setView("store")}>Перейти в магазин</button>
        </EmptyStub>
      ) : (
        <GameGrid games={mine} showMinutes />
      )}
    </Wrap>
  );
}

/* ---------------- Шкала истории ---------------- */
export function TimelineView() {
  const { games } = useStore();
  const [era, setEra] = useState<EraId | "">("");
  const history = games.filter((g) => g.era !== "" || g.genre === "История");
  const shown = era ? games.filter((g) => g.era === era) : history;
  const count = (id: EraId) => games.filter((g) => g.era === id).length;
  const current = ERAS.find((e) => e.id === era);

  return (
    <Wrap title="Шкала истории" sub="История человечества — выберите эпоху и найдите исторические игры">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <div className="relative">
          <div className="absolute left-0 right-0 top-[34px] hidden h-1 rounded-full bg-gradient-to-r from-amber/70 via-sky/70 to-sky/20 sm:block" />
          <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-5">
            {ERAS.map((e) => {
              const active = era === e.id;
              return (
                <button key={e.id} onClick={() => setEra(active ? "" : e.id)} className="group flex flex-col items-center text-center">
                  <span
                    className={`flex h-[68px] w-[68px] items-center justify-center rounded-full border-4 text-3xl transition-all duration-300 ${
                      active
                        ? "scale-110 border-amber bg-night shadow-[0_0_30px_rgba(255,182,39,0.55)]"
                        : "border-sky/60 bg-night group-hover:scale-105 group-hover:border-sky group-hover:shadow-[0_0_24px_rgba(63,182,255,0.45)]"
                    }`}
                  >
                    {e.icon}
                  </span>
                  <span className={`mt-3 font-bold ${active ? "text-amber" : "text-white"}`}>{e.name}</span>
                  <span className="text-xs text-slate-400">{e.range}</span>
                  <span className="mt-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300">
                    {count(e.id)} {plural(count(e.id), "игра", "игры", "игр")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {era && (
          <div className="mt-6 text-center">
            <button className="btn btn-ghost !py-1.5 !text-sm" onClick={() => setEra("")}>
              ✕ Показать все исторические игры
            </button>
          </div>
        )}
      </div>

      <h3 className="mb-4 mt-8 text-xl font-bold text-white">{current ? `${current.name} · ${current.range}` : "Все исторические игры"}</h3>
      {games.length === 0 ? (
        <EmptyStub title="Пока игр нет — добавьте первую игру через панель администратора">
          <AdminEmptyActions />
        </EmptyStub>
      ) : shown.length === 0 ? (
        <EmptyStub title="В этой эпохе пока нет игр" text="Администратор может выбрать эпоху при добавлении исторической игры." />
      ) : (
        <GameGrid games={shown} />
      )}
    </Wrap>
  );
}

/* ---------------- Бандлы ---------------- */
export function BundlesView() {
  const { games, bundles, saveBundle, deleteBundle, startPlay, openGame } = useStore();
  const [name, setName] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [error, setError] = useState("");

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Wrap title="Собрать набор (Бандл)" sub="Объедините несколько игр в коллекцию быстрого запуска">
      {games.length === 0 ? (
        <EmptyStub title="Пока игр нет — добавьте первую игру через панель администратора" text="Когда в каталоге появятся игры, вы сможете собрать из них набор.">
          <AdminEmptyActions />
        </EmptyStub>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="glass rounded-2xl p-5">
            <label className="mb-4 block">
              <Label>Название набора</Label>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, «Вечер с историей»" />
            </label>
            <Label>Выберите игры ({sel.length})</Label>
            <div className="grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
              {games.map((g) => {
                const on = sel.includes(g.id);
                return (
                  <button
                    key={g.id}
                    onClick={() => toggle(g.id)}
                    className={`relative overflow-hidden rounded-xl border-2 text-left transition-all ${on ? "border-amber shadow-[0_0_20px_rgba(255,182,39,0.35)]" : "border-white/10 hover:border-sky/50"}`}
                  >
                    <Cover game={g} className="aspect-[4/3] w-full" />
                    <span className="block truncate bg-night/90 px-2 py-1.5 text-xs font-semibold text-white">{g.title}</span>
                    {on && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber text-sm font-black text-night">✓</span>}
                  </button>
                );
              })}
            </div>
            {error && <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
            <button
              className="btn btn-amber mt-4 w-full"
              onClick={() => {
                const r = saveBundle(name, sel);
                if (r.ok) {
                  setName("");
                  setSel([]);
                  setError("");
                } else setError(r.error ?? "");
              }}
            >
              📦 Создать набор
            </button>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">Ваши наборы</h3>
            {bundles.length === 0 && <p className="glass rounded-2xl p-5 text-sm text-slate-400">Наборов пока нет. Выберите игры слева и создайте первый.</p>}
            {bundles.map((b) => {
              const items = b.gameIds.map((id) => games.find((g) => g.id === id)).filter((g) => !!g);
              return (
                <div key={b.id} className="glass rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="truncate font-bold text-white">📦 {b.name}</p>
                    <button className="text-slate-500 hover:text-rose-400" onClick={() => deleteBundle(b.id)} aria-label="Удалить набор">🗑️</button>
                  </div>
                  <ul className="mb-3 space-y-1.5">
                    {items.map((g) => (
                      <li key={g.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5">
                        <Cover game={g} className="h-8 w-8 shrink-0 rounded-md" />
                        <button onClick={() => openGame(g.id)} className="min-w-0 flex-1 truncate text-left text-sm text-white hover:text-sky">{g.title}</button>
                        <button onClick={() => startPlay(g)} className="btn btn-primary !px-2.5 !py-1 !text-xs" disabled={!g.playUrl}>▶</button>
                      </li>
                    ))}
                  </ul>
                  <button
                    className="btn btn-primary w-full !py-2"
                    disabled={items.length === 0}
                    onClick={() => items.forEach((g) => g && startPlay(g))}
                  >
                    ⚡ Быстрый запуск всех игр
                  </button>
                </div>
              );
            })}
            <p className="text-xs text-slate-500">Если браузер блокирует всплывающие окна при запуске набора, разрешите их для этого сайта или запускайте игры по одной кнопкой ▶.</p>
          </div>
        </div>
      )}
    </Wrap>
  );
}

/* ---------------- Отзывы и идеи ---------------- */
export function FeedbackView() {
  const { reviews, ideas, games, currentUser, addIdea, deleteIdea, deleteReview, isAdmin, openGame, setAuthMode } = useStore();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const fmt = (t: number) => new Date(t).toLocaleDateString("ru-RU");

  return (
    <Wrap title="Отзывы и идеи" sub="Отзывы игроков, наигравших 10+ минут, и предложения по развитию платформы">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-lg font-bold text-white">⭐ Последние отзывы</h3>
          {reviews.length === 0 ? (
            <p className="glass rounded-2xl p-5 text-sm text-slate-400">Отзывов пока нет. Наиграйте в любую игру 10 минут и оставьте первую оценку!</p>
          ) : (
            <div className="space-y-3">
              {reviews.slice(0, 30).map((r) => {
                const g = games.find((x) => x.id === r.gameId);
                return (
                  <div key={r.id} className="glass rounded-2xl p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{r.nickname}</span>
                      <Stars value={r.stars} size={14} />
                      <span className="ml-auto text-xs text-slate-500">{fmt(r.createdAt)}</span>
                    </div>
                    {g && (
                      <button onClick={() => openGame(g.id)} className="text-xs font-semibold text-sky hover:underline">
                        {g.title}
                      </button>
                    )}
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{r.text}</p>
                    {isAdmin && (
                      <button className="mt-2 text-xs text-rose-400 hover:underline" onClick={() => deleteReview(r.id)}>Удалить отзыв</button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-lg font-bold text-white">💡 Идеи для платформы</h3>
          <div className="glass mb-4 rounded-2xl p-4">
            {currentUser ? (
              <>
                <textarea className="field min-h-[90px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="Какую игру или функцию вы хотите увидеть в CoreArcade?" />
                {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
                <button
                  className="btn btn-primary mt-3"
                  onClick={() => {
                    const r = addIdea(text);
                    if (r.ok) {
                      setText("");
                      setError("");
                    } else setError(r.error ?? "");
                  }}
                >
                  Отправить идею
                </button>
              </>
            ) : (
              <div className="text-center">
                <p className="mb-3 text-sm text-slate-400">Чтобы предложить идею, войдите в аккаунт.</p>
                <button className="btn btn-primary" onClick={() => setAuthMode("login")}>Войти</button>
              </div>
            )}
          </div>
          <div className="space-y-3">
            {ideas.map((i) => (
              <div key={i.id} className="glass rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{i.nickname}</span>
                  <span className="ml-auto text-xs text-slate-500">{fmt(i.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{i.text}</p>
                {(isAdmin || currentUser?.id === i.userId) && (
                  <button className="mt-2 text-xs text-rose-400 hover:underline" onClick={() => deleteIdea(i.id)}>Удалить</button>
                )}
              </div>
            ))}
            {ideas.length === 0 && <p className="text-sm text-slate-500">Идей пока нет — станьте первым!</p>}
          </div>
        </div>
      </div>
    </Wrap>
  );
}

function Wrap({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h2 className="text-3xl font-black text-white">{title}</h2>
        <p className="text-slate-400">{sub}</p>
      </div>
      {children}
    </section>
  );
}
