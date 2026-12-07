"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { ERAS, STUDIOS, THEMES, type EraId } from "@/lib/types";

export function AdminBar() {
  const { isAdmin, setFormGame, setEmailSettingsOpen, setSupportOpen, tickets, adminLogout } = useStore();
  if (!isAdmin) return null;
  const openTickets = tickets.filter((t) => t.status === "open").length;

  return (
    <div className="border-b border-amber/30 bg-gradient-to-r from-amber/15 via-[#1c2541] to-sky/15">
      <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="h-2 w-2 rounded-full bg-amber shadow-[0_0_8px_#f59e0b]" />
          <span className="font-bold text-white">Режим администратора</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFormGame("new")} className="rounded-lg bg-gradient-to-r from-amber to-[#f97316] px-3 py-1.5 text-xs font-extrabold text-[#0b132b] transition hover:brightness-110">
            + Добавить игру
          </button>
          <button type="button" onClick={() => setSupportOpen(true)} className="rounded-lg border border-emerald/40 bg-emerald/15 px-3 py-1.5 text-xs font-bold text-emerald transition hover:bg-emerald/25">
            📩 Письма поддержки ({openTickets})
          </button>
          <button type="button" onClick={() => setEmailSettingsOpen(true)} className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10">
            Настройки почты
          </button>
          <button type="button" onClick={adminLogout} className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-muted hover:text-white">
            Выйти из админки
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameFormModal() {
  const { formGame, setFormGame, saveGame, isAdmin } = useStore();
  const editing = formGame && formGame !== "new" ? formGame : null;

  const [title, setTitle] = useState("");
  const [studio, setStudio] = useState(STUDIOS[0]);
  const [genre, setGenre] = useState(THEMES[0]);
  const [era, setEra] = useState<EraId | "">("wwi");
  const [year, setYear] = useState(2025);
  const [version, setVersion] = useState("v1.0");
  const [changelog, setChangelog] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotInput, setScreenshotInput] = useState("");
  const [description, setDescription] = useState("");
  const [playUrl, setPlayUrl] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [cover, setCover] = useState("");
  const [isFan, setIsFan] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const shotFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!formGame) return;
    setErr("");
    if (editing) {
      setTitle(editing.title);
      setStudio(editing.studio);
      setGenre(editing.genre);
      setEra(editing.era);
      setYear(editing.year);
      setVersion(editing.version || "v1.0");
      setChangelog(editing.changelog || "");
      setTrailerUrl(editing.trailerUrl || "");
      setScreenshots(editing.screenshots || []);
      setDescription(editing.description);
      setPlayUrl(editing.playUrl);
      setDownloadUrl(editing.downloadUrl);
      setCover(editing.cover);
      setIsFan(editing.isFan);
    } else {
      setTitle("");
      setStudio(STUDIOS[0]);
      setGenre(THEMES[0]);
      setEra("wwi");
      setYear(new Date().getFullYear());
      setVersion("v1.0");
      setChangelog("");
      setTrailerUrl("");
      setScreenshots([]);
      setDescription("");
      setPlayUrl("");

setDownloadUrl("");
      setCover("");
      setIsFan(false);
    }
    setScreenshotInput("");
  }, [formGame, editing]);

  if (!formGame || !isAdmin) return null;

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) { setErr("Файл обложки слишком большой (максимум 1.5 МБ)."); return; }
    const reader = new FileReader();
    reader.onload = () => setCover(String(reader.result || ""));
    reader.readAsDataURL(f);
  }

  function onScreenshotFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) { setErr("Скриншот слишком большой (максимум 1.5 МБ)."); return; }
    const reader = new FileReader();
    reader.onload = () => { const u = String(reader.result || ""); if (u) setScreenshots((p) => [...p, u]); };
    reader.readAsDataURL(f);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setErr("Укажите название игры."); return; }
    if (!description.trim()) { setErr("Добавьте описание игры."); return; }
    saveGame({
      id: editing?.id,
      title: title.trim(),
      studio: studio.trim() || "Независимый автор",
      genre: genre.trim() || "Аркады",
      era,
      year: Number(year) || new Date().getFullYear(),
      version: version.trim() || "v1.0",
      changelog: changelog.trim(),
      trailerUrl: trailerUrl.trim(),
      screenshots,
      description: description.trim(),
      playUrl: playUrl.trim(),
      downloadUrl: downloadUrl.trim(),
      cover: cover.trim(),
      isFan,
    });
    setFormGame(null);
  }
return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md" onClick={(e) => { if (e.target === e.currentTarget) setFormGame(null); }}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber">Панель администратора</p>
            <h2 className="mt-1 text-2xl font-extrabold text-white">{editing ? "Редактировать игру" : "Добавить новую игру"}</h2>
          </div>
          <button type="button" onClick={() => setFormGame(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-muted hover:text-white">✕</button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-muted">Название игры *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название игры" className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Студия / Автор</label>
              <input list="studios-list" value={studio} onChange={(e) => setStudio(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
              <datalist id="studios-list">{STUDIOS.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-muted">Жанр / тема</label>
              <input list="themes-list" value={genre} onChange={(e) => setGenre(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
              <datalist id="themes-list">{THEMES.map((t) => <option key={t} value={t} />)}</datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Эпоха</label>
              <select value={era} onChange={(e) => setEra(e.target.value as EraId | "")} className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3 py-2.5 text-sm text-white outline-none focus:border-sky">
                <option value="">Без эпохи</option>
                {ERAS.map((er) => <option key={er.id} value={er.id}>{er.name} ({er.range})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Год выпуска</label>
              <input type="number" min={1990} max={2099} value={year} onChange={(e) => setYear(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-amber">Версия игры</label>
              <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1.0" className="mt-1 w-full rounded-xl border border-amber/30 bg-[#0b132b] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Описание игры *</label>

<textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Сюжет и особенности игры..." className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] p-3.5 text-sm text-white outline-none focus:border-sky" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Что нового в этой версии</label>
            <textarea rows={2} value={changelog} onChange={(e) => setChangelog(e.target.value)} placeholder="Список изменений..." className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] p-3 text-sm text-white outline-none focus:border-sky" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-muted">Ссылка для запуска (Играть)</label>
              <input value={playUrl} onChange={(e) => setPlayUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Ссылка на скачивание (.zip / .exe)</label>
              <input value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Ссылка на трейлер (YouTube / VK / .mp4)</label>
            <input value={trailerUrl} onChange={(e) => setTrailerUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Обложка игры</label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input value={cover} onChange={(e) => setCover(e.target.value)} placeholder="URL обложки или загрузите файл →" className="min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky" />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button type="button" onClick={() => fileRef.current?.click()} className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/10">Загрузить файл</button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Скриншоты из игры</label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input value={screenshotInput} onChange={(e) => setScreenshotInput(e.target.value)} placeholder="Ссылка на скриншот https://..." className="min-w-[180px] flex-1 rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2 text-sm text-white outline-none focus:border-sky" />
              <button type="button" onClick={() => { if (screenshotInput.trim()) { setScreenshots((p) => [...p, screenshotInput.trim()]); setScreenshotInput(""); } }} className="rounded-xl border border-sky/40 bg-sky/15 px-3 py-2 text-xs font-bold text-sky hover:bg-sky/25">+ По ссылке</button>
              <input ref={shotFileRef} type="file" accept="image/*" onChange={onScreenshotFile} className="hidden" />
              <button type="button" onClick={() => shotFileRef.current?.click()} className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white hover:bg-white/10">Загрузить кадр</button>
            </div>
            {screenshots.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {screenshots.map((s, idx) => (

<div key={idx} className="relative h-14 w-24 overflow-hidden rounded-lg border border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setScreenshots((p) => p.filter((_, i) => i !== idx))} className="absolute right-1 top-1 rounded bg-black/75 px-1.5 text-[10px] font-bold text-rose hover:bg-rose hover:text-white">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white">
            <input type="checkbox" checked={isFan} onChange={(e) => setIsFan(e.target.checked)} className="h-4 w-4 accent-amber" />
            <span>Фанатская игра / проект сообщества</span>
          </label>

          {err && <p className="text-xs font-semibold text-rose">{err}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormGame(null)} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-muted hover:text-white">Отмена</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-sky to-sky-dim px-5 py-2.5 text-sm font-extrabold text-[#0b132b] transition hover:brightness-110">{editing ? "Сохранить изменения" : "Опубликовать игру"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
