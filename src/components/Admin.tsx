"use client";

import { useRef, useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { ERAS, STUDIOS, THEMES, type EraId, type Game } from "@/lib/types";
import { fileToCover } from "@/lib/color";
import { downloadStandaloneHtml } from "@/lib/exportHtml";
import { Label, Modal } from "./ui";

export function AdminBar() {
  const { isAdmin, setFormGame, setEmailSettingsOpen, games, reviews, adminLogout, pushToast } = useStore();
  if (!isAdmin) return null;
  return (
    <div className="sticky top-[57px] z-40 border-b border-amber/30 bg-gradient-to-r from-[#2a2410] via-[#1c2541] to-[#2a2410] backdrop-blur lg:top-[65px]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
        <span className="mr-2 text-xs font-black uppercase tracking-widest text-amber">🛡️ Панель администратора</span>
        <button className="btn btn-amber !py-1.5 !text-sm" onClick={() => setFormGame("new")}>
          + Добавить новую игру
        </button>
        <button className="btn btn-ghost !py-1.5 !text-sm" onClick={() => setEmailSettingsOpen(true)}>
          ⚙️ Настройки почты (EmailJS)
        </button>
        <button
          className="btn btn-primary !py-1.5 !text-sm"
          onClick={() => {
            downloadStandaloneHtml(games, reviews);
            pushToast({ kind: "success", title: "index.html готов", text: `В файл вшито игр: ${games.length}. Загрузите его на хостинг.` });
          }}
        >
          💾 Скачать обновлённый HTML-файл сайта
        </button>
        <button className="btn btn-ghost ml-auto !py-1.5 !text-sm" onClick={adminLogout}>
          Выйти
        </button>
      </div>
    </div>
  );
}

const CUSTOM = "__custom__";

export function GameFormModal() {
  const { formGame, setFormGame } = useStore();
  if (!formGame) return null;
  return <GameForm key={formGame === "new" ? "new" : formGame.id} game={formGame === "new" ? null : formGame} onClose={() => setFormGame(null)} />;
}

function GameForm({ game, onClose }: { game: Game | null; onClose: () => void }) {
  const { saveGame, pushToast } = useStore();
  const studioKnown = !game || STUDIOS.includes(game.studio);
  const genreKnown = !game || THEMES.includes(game.genre);

  const [title, setTitle] = useState(game?.title ?? "");
  const [studioSel, setStudioSel] = useState(studioKnown ? game?.studio ?? STUDIOS[0] : CUSTOM);
  const [studioCustom, setStudioCustom] = useState(studioKnown ? "" : game?.studio ?? "");
  const [genreSel, setGenreSel] = useState(genreKnown ? game?.genre ?? THEMES[0] : CUSTOM);
  const [genreCustom, setGenreCustom] = useState(genreKnown ? "" : game?.genre ?? "");
  const [era, setEra] = useState<EraId | "">(game?.era ?? "");
  const [year, setYear] = useState(String(game?.year ?? new Date().getFullYear()));
  const [description, setDescription] = useState(game?.description ?? "");
  const [playUrl, setPlayUrl] = useState(game?.playUrl ?? "");
  const [downloadUrl, setDownloadUrl] = useState(game?.downloadUrl ?? "");
  const [isFan, setIsFan] = useState(game?.isFan ?? false);
  const [cover, setCover] = useState(game?.cover ?? "");
  const [coverUrl, setCoverUrl] = useState(game?.cover && !game.cover.startsWith("data:") ? game.cover : "");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const genre = genreSel === CUSTOM ? genreCustom.trim() : genreSel;
  const isHistory = genre === "История" || era !== "";

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      const data = await fileToCover(f);
      setCover(data);
      setCoverUrl("");
    } catch {
      pushToast({ kind: "error", title: "Не удалось загрузить обложку", text: "Выберите файл изображения (JPG, PNG, WebP)." });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const studio = studioSel === CUSTOM ? studioCustom.trim() : studioSel;
    const y = Number(year);
    if (!title.trim()) return setError("Укажите название игры.");
    if (!studio) return setError("Укажите студию.");
    if (!genre) return setError("Укажите жанр / тему.");
    if (!Number.isInteger(y) || y < 1970 || y > 2100) return setError("Укажите корректный год выпуска (1970–2100).");
    saveGame({
      id: game?.id,
      title: title.trim(),
      studio,
      genre,
      era: isHistory ? era : "",
      year: y,
      description: description.trim(),
      playUrl: playUrl.trim(),
      downloadUrl: downloadUrl.trim(),
      isFan,
      cover,
    });
    onClose();
  }

  return (
    <Modal title={game ? "✏️ Редактировать игру" : "+ Добавить новую игру"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <Label>Название</Label>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название игры" />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Студия</Label>
            <select className="field" value={studioSel} onChange={(e) => setStudioSel(e.target.value)}>
              {STUDIOS.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value={CUSTOM}>Другая студия…</option>
            </select>
            {studioSel === CUSTOM && <input className="field mt-2" value={studioCustom} onChange={(e) => setStudioCustom(e.target.value)} placeholder="Название студии" />}
          </div>
          <div>
            <Label>Жанр / тема</Label>
            <select className="field" value={genreSel} onChange={(e) => setGenreSel(e.target.value)}>
              {THEMES.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value={CUSTOM}>Свой жанр…</option>
            </select>
            {genreSel === CUSTOM && <input className="field mt-2" value={genreCustom} onChange={(e) => setGenreCustom(e.target.value)} placeholder="Свой жанр" />}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <Label>Год выхода</Label>
            <input className="field" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
          </label>
          <label className="block">
            <Label>Эпоха (для «Шкалы истории»)</Label>
            <select className="field" value={era} onChange={(e) => setEra(e.target.value as EraId | "")}>
              <option value="">— не указана —</option>
              {ERAS.map((er) => (
                <option key={er.id} value={er.id}>
                  {er.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <Label>Описание игры</Label>
          <textarea className="field min-h-[120px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Подробное описание игры…" />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <Label>Ссылка на запуск в браузере (playUrl)</Label>
            <input className="field" value={playUrl} onChange={(e) => setPlayUrl(e.target.value)} placeholder="https://…" />
          </label>
          <label className="block">
            <Label>Ссылка на скачивание (downloadUrl)</Label>
            <input className="field" value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} placeholder="https://…" />
          </label>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
          <input type="checkbox" className="h-5 w-5 accent-amber" checked={isFan} onChange={(e) => setIsFan(e.target.checked)} />
          <span className="font-semibold text-white">Фанатская игра (Fan Game)</span>
        </label>

        <div>
          <Label>Обложка</Label>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex h-40 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-night">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="Превью" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-slate-500">нет обложки</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} className="field !p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-sky file:px-3 file:py-1.5 file:font-semibold file:text-night" />
              <input
                className="field"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value);
                  setCover(e.target.value.trim());
                }}
                placeholder="…или ссылка на обложку https://…"
              />
              {cover && (
                <button
                  type="button"
                  className="btn btn-ghost !py-1 !text-xs"
                  onClick={() => {
                    setCover("");
                    setCoverUrl("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                >
                  Убрать обложку
                </button>
              )}
            </div>
          </div>
        </div>

        {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Отмена
          </button>
          <button className="btn btn-amber">{game ? "Сохранить изменения" : "Добавить игру"}</button>
        </div>
      </form>
    </Modal>
  );
}
