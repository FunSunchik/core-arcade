"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import {
  GENRES,
  STUDIOS,
  uid,
  type ArkieCostume,
  type GameLanguageSupport,
  type MenuBackground,
  type NewsItem,
  type Sticker,
  type SystemRequirements,
} from "@/lib/types";
import { Modal } from "./ui";

const DEFAULT_SYS_REQ: SystemRequirements = {
  os: "Windows 10 / 11 (64-bit)",
  processor: "Intel Core i5-4460 / AMD Ryzen 3 1200",
  memory: "8 GB RAM",
  graphics: "NVIDIA GTX 960 / AMD Radeon R9 280",
  storage: "5 GB свободного места",
};

const DEFAULT_LANGS: GameLanguageSupport[] = [
  { language: "Русский", interface: true, audio: false, subtitles: true },
  { language: "English", interface: true, audio: true, subtitles: true },
];

/* ══════════════════════════════════════════════════════════════════════════
   v4.0 — утилиты сжатия изображений через canvas
   ══════════════════════════════════════════════════════════════════════════ */
function compressImage(
  file: File,
  maxW: number,
  maxH: number,
  mime: string,
  quality: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("bad image"));
      img.onload = () => {
        const k = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * k));
        const h = Math.max(1, Math.round(img.height * k));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no ctx"));
        // Для PNG со стикерами сохраняем прозрачность
        if (mime === "image/png") {
          ctx.clearRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function fileToBackground(file: File): Promise<string> {
  return compressImage(file, 1600, 900, "image/jpeg", 0.82);
}
function fileToSticker(file: File): Promise<string> {
  return compressImage(file, 256, 256, "image/png", 1);
}
function fileToNewsImage(file: File): Promise<string> {
  return compressImage(file, 1280, 720, "image/jpeg", 0.85);
}
function fileToCostumeIcon(file: File): Promise<string> {
  return compressImage(file, 256, 256, "image/png", 1);
}

function slugifyId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/* ══════════════════════════════════════════════════════════════════════════
   AdminBar — панель администратора (v4.0: добавлены кнопки товаров)
   ══════════════════════════════════════════════════════════════════════════ */
export function AdminBar() {
  const {
    isAdmin,
    setFormGame,
    setEmailSettingsOpen,
    setSupportOpen,
    tickets,
    adminLogout,
  } = useStore();
  const [costumeOpen, setCostumeOpen] = useState(false);
  const [bgOpen, setBgOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);

  if (!isAdmin) return null;
  const openTickets = tickets.filter((t) => t.status === "open").length;

  return (
    <>
      <div className="border-b border-amber/30 bg-gradient-to-r from-amber/15 via-[#1c2541] to-sky/15">
        <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-sm">
            <span className="h-2 w-2 rounded-full bg-amber shadow-[0_0_8px_#f59e0b]" />
            <span className="font-bold text-white">Режим администратора</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFormGame("new")}
              className="rounded-lg bg-gradient-to-r from-amber to-[#f97316] px-3 py-1.5 text-xs font-extrabold text-[#0b132b] transition hover:brightness-110"
            >
              + Добавить игру
            </button>
            <button
              type="button"
              onClick={() => setCostumeOpen(true)}
              className="rounded-lg border border-purple-400/40 bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-purple-200 transition hover:bg-purple-500/25"
            >
              👕 Костюмы
            </button>
            <button
              type="button"
              onClick={() => setBgOpen(true)}
              className="rounded-lg border border-sky/40 bg-sky/15 px-3 py-1.5 text-xs font-bold text-sky transition hover:bg-sky/25"
            >
              🎨 Фоны
            </button>
            <button
              type="button"
              onClick={() => setStickerOpen(true)}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              🏷️ Стикеры
            </button>
            <button
              type="button"
              onClick={() => setNewsOpen(true)}
              className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
            >
              📰 Новости
            </button>
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="rounded-lg border border-emerald/40 bg-emerald/15 px-3 py-1.5 text-xs font-bold text-emerald transition hover:bg-emerald/25"
            >
              📩 Письма поддержки ({openTickets})
            </button>
            <button
              type="button"
              onClick={() => setEmailSettingsOpen(true)}
              className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Настройки почты
            </button>
            <button
              type="button"
              onClick={adminLogout}
              className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-muted hover:text-white"
            >
              Выйти из админки
            </button>
          </div>
        </div>
      </div>

      {costumeOpen && <CostumeFormModal onClose={() => setCostumeOpen(false)} />}
      {bgOpen && <BackgroundFormModal onClose={() => setBgOpen(false)} />}
      {stickerOpen && <StickerFormModal onClose={() => setStickerOpen(false)} />}
      {newsOpen && <AdminNewsModal onClose={() => setNewsOpen(false)} />}
    </>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   GameFormModal — форма игры (v3.0, без изменений логики)
   ══════════════════════════════════════════════════════════════════════════ */
export function GameFormModal() {
  const { formGame, setFormGame, saveGame, isAdmin } = useStore();
  const editing = formGame && formGame !== "new" ? formGame : null;
  const [title, setTitle] = useState("");
  const [studio, setStudio] = useState(STUDIOS[0]);
  const [genre, setGenre] = useState(GENRES[0]);
  const [price, setPrice] = useState(0);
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
  const [sysReq, setSysReq] = useState<SystemRequirements>(DEFAULT_SYS_REQ);
  const [languages, setLanguages] = useState<GameLanguageSupport[]>(DEFAULT_LANGS);
  const [newLangName, setNewLangName] = useState("");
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
      setPrice(editing.price ?? 0);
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
      setSysReq(editing.systemRequirements || DEFAULT_SYS_REQ);
      setLanguages(editing.languages && editing.languages.length > 0 ? editing.languages : DEFAULT_LANGS);
    } else {
      setTitle("");
      setStudio(STUDIOS[0]);
      setGenre(GENRES[0]);
      setPrice(0);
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
      setSysReq(DEFAULT_SYS_REQ);
      setLanguages(DEFAULT_LANGS);
    }
    setScreenshotInput("");
    setNewLangName("");
  }, [formGame, editing]);

  if (!formGame || !isAdmin) return null;

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) {
      setErr("Файл обложки слишком большой (максимум 1.5 МБ).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCover(String(reader.result || ""));
    reader.readAsDataURL(f);
  }
  function onScreenshotFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) {
      setErr("Скриншот слишком большой (максимум 1.5 МБ).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const u = String(reader.result || "");
      if (u) setScreenshots((p) => [...p, u]);
    };
    reader.readAsDataURL(f);
  }
  function toggleLangField(idx: number, field: "interface" | "audio" | "subtitles") {
    setLanguages((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: !item[field] } : item)));
  }
  function addLanguage() {
    const clean = newLangName.trim();
    if (!clean) return;
    if (languages.some((l) => l.language.toLowerCase() === clean.toLowerCase())) {
      setNewLangName("");
      return;
    }
    setLanguages((prev) => [...prev, { language: clean, interface: true, audio: false, subtitles: true }]);
    setNewLangName("");
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setErr("Укажите название игры.");
      return;
    }
    if (!description.trim()) {
      setErr("Добавьте описание игры.");
      return;
    }
    saveGame({
      id: editing?.id,
      title: title.trim(),
      studio: studio.trim() || "Независимый автор",
      genre: genre.trim() || "Аркады",
      price: Math.max(0, Number(price) || 0),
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
      systemRequirements: {
        os: sysReq.os.trim() || DEFAULT_SYS_REQ.os,
        processor: sysReq.processor.trim() || DEFAULT_SYS_REQ.processor,
        memory: sysReq.memory.trim() || DEFAULT_SYS_REQ.memory,
        graphics: sysReq.graphics.trim() || DEFAULT_SYS_REQ.graphics,
        storage: sysReq.storage.trim() || DEFAULT_SYS_REQ.storage,
      },
      languages,
    });
    setFormGame(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b19]/80 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) setFormGame(null);
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#121933] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber">Панель администратора</p>
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              {editing ? "Редактировать игру" : "Добавить новую игру"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setFormGame(null)}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-muted hover:text-white"
          >
            ✕
          </button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-muted">Название игры *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Название игры"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Студия / Автор</label>
              <input
                list="studios-list"
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
              <datalist id="studios-list">
                {STUDIOS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-muted">Жанр</label>
              <input
                list="genres-list"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
              <datalist id="genres-list">
                {GENRES.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-emerald">Цена (₽, 0 = бесплат.)</label>
              <input
                type="number"
                min={0}
                max={99999}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-emerald/30 bg-[#0b132b] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Год выпуска</label>
              <input
                type="number"
                min={1990}
                max={2099}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-amber">Версия игры</label>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="v1.0"
                className="mt-1 w-full rounded-xl border border-amber/30 bg-[#0b132b] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Описание игры *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Сюжет и особенности игры..."
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] p-3.5 text-sm text-white outline-none focus:border-sky"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Что нового в этой версии</label>
            <textarea
              rows={2}
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder="Список изменений..."
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] p-3 text-sm text-white outline-none focus:border-sky"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-muted">Ссылка для запуска (Играть)</label>
              <input
                value={playUrl}
                onChange={(e) => setPlayUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Ссылка на скачивание (.zip / .exe)</label>
              <input
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Ссылка на трейлер (YouTube / VK / .mp4)</label>
            <input
              value={trailerUrl}
              onChange={(e) => setTrailerUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
            />
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-sky">🖥️ Системные требования</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-muted">ОС</label>
                <input
                  value={sysReq.os}
                  onChange={(e) => setSysReq({ ...sysReq, os: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted">Процессор</label>
                <input
                  value={sysReq.processor}
                  onChange={(e) => setSysReq({ ...sysReq, processor: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted">Видеокарта</label>
                <input
                  value={sysReq.graphics}
                  onChange={(e) => setSysReq({ ...sysReq, graphics: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-muted">ОЗУ</label>
                  <input
                    value={sysReq.memory}
                    onChange={(e) => setSysReq({ ...sysReq, memory: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted">Место на диске</label>
                  <input
                    value={sysReq.storage}
                    onChange={(e) => setSysReq({ ...sysReq, storage: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-sky">🌐 Поддерживаемые языки</p>
            <div className="mt-2.5 space-y-2">
              {languages.map((lang, idx) => (
                <div
                  key={lang.language}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#121933] px-3 py-2 text-xs"
                >
                  <span className="font-bold text-white">{lang.language}</span>
                  <div className="flex items-center gap-3 text-muted">
                    <label className="flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={lang.interface}
                        onChange={() => toggleLangField(idx, "interface")}
                        className="accent-sky"
                      />
                      <span>Интерфейс</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={lang.audio}
                        onChange={() => toggleLangField(idx, "audio")}
                        className="accent-sky"
                      />
                      <span>Озвучка</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={lang.subtitles}
                        onChange={() => toggleLangField(idx, "subtitles")}
                        className="accent-sky"
                      />
                      <span>Субтитры</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setLanguages((p) => p.filter((_, i) => i !== idx))}
                      className="ml-1 text-rose hover:underline"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                value={newLangName}
                onChange={(e) => setNewLangName(e.target.value)}
                placeholder="Добавить язык (например, 日本語)..."
                className="flex-1 rounded-lg border border-white/10 bg-[#121933] px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
              <button
                type="button"
                onClick={addLanguage}
                className="rounded-lg border border-sky/40 bg-sky/15 px-3 py-1.5 text-xs font-bold text-sky hover:bg-sky/25"
              >
                + Язык
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Обложка игры</label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input
                value={cover}
                onChange={(e) => setCover(e.target.value)}
                placeholder="URL обложки или загрузите файл →"
                className="min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/10"
              >
                Загрузить файл
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted">Скриншоты из игры</label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input
                value={screenshotInput}
                onChange={(e) => setScreenshotInput(e.target.value)}
                placeholder="Ссылка на скриншот https://..."
                className="min-w-[180px] flex-1 rounded-xl border border-white/15 bg-[#0b132b] px-3.5 py-2 text-sm text-white outline-none focus:border-sky"
              />
              <button
                type="button"
                onClick={() => {
                  if (screenshotInput.trim()) {
                    setScreenshots((p) => [...p, screenshotInput.trim()]);
                    setScreenshotInput("");
                  }
                }}
                className="rounded-xl border border-sky/40 bg-sky/15 px-3 py-2 text-xs font-bold text-sky hover:bg-sky/25"
              >
                + По ссылке
              </button>
              <input ref={shotFileRef} type="file" accept="image/*" onChange={onScreenshotFile} className="hidden" />
              <button
                type="button"
                onClick={() => shotFileRef.current?.click()}
                className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
              >
                Загрузить кадр
              </button>
            </div>
            {screenshots.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {screenshots.map((s, idx) => (
                  <div key={idx} className="relative h-14 w-24 overflow-hidden rounded-lg border border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots((p) => p.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded bg-black/75 px-1.5 text-[10px] font-bold text-rose hover:bg-rose hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white">
            <input
              type="checkbox"
              checked={isFan}
              onChange={(e) => setIsFan(e.target.checked)}
              className="h-4 w-4 accent-amber"
            />
            <span>Фанатская игра / проект сообщества</span>
          </label>
          {err && <p className="text-xs font-semibold text-rose">{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormGame(null)}
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-muted hover:text-white"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-sky to-sky-dim px-5 py-2.5 text-sm font-extrabold text-[#0b132b] transition hover:brightness-110"
            >
              {editing ? "Сохранить изменения" : "Опубликовать игру"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   v4.0 — CostumeFormModal: список + форма костюмов
   ══════════════════════════════════════════════════════════════════════════ */
function CostumeFormModal({ onClose }: { onClose: () => void }) {
  const { costumes, saveCostume, deleteCostume } = useStore();
  const [editing, setEditing] = useState<ArkieCostume | null>(null);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [icon, setIcon] = useState("🎩");
  const [imageUrl, setImageUrl] = useState("");
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setEditing(null);
    setId("");
    setName("");
    setPrice(0);
    setIcon("🎩");
    setImageUrl("");
    setErr("");
  }
  function startEdit(c: ArkieCostume) {
    setEditing(c);
    setId(c.id);
    setName(c.name);
    setPrice(c.price);
    setIcon(c.icon);
    setImageUrl(c.imageUrl || "");
    setErr("");
  }
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1 * 1024 * 1024) {
      setErr("Файл слишком большой (максимум 1 МБ).");
      return;
    }
    fileToCostumeIcon(f)
      .then((dataUrl) => setImageUrl(dataUrl))
      .catch(() => setErr("Не удалось обработать изображение."));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const finalId = id.trim() ? slugifyId(id) : uid();
    if (!finalId) {
      setErr("Укажите ID (латиница/цифры/_).");
      return;
    }
    if (finalId === "default" && editing?.id !== "default") {
      setErr("ID 'default' зарезервирован.");
      return;
    }
    if (!name.trim()) {
      setErr("Укажите название костюма.");
      return;
    }
    saveCostume({
      id: finalId,
      name: name.trim(),
      price: Math.max(0, Math.round(Number(price) || 0)),
      icon: icon.trim() || "🎩",
      imageUrl: imageUrl.trim() || undefined,
    });
    resetForm();
  }

  return (
    <Modal open={true} onClose={onClose} title="👕 Костюмы Арки" wide>
      <div className="space-y-4">
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {costumes.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-lg">{c.icon}</span>
                <div className="min-w-0">
                  <div className="truncate font-bold text-white">{c.name}</div>
                  <div className="text-[10px] text-slate-400">
                    id: <span className="font-mono">{c.id}</span> · {c.price} 🪙
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(c)}
                  className="rounded-lg border border-sky/40 bg-sky/15 px-2 py-1 text-[11px] font-bold text-sky hover:bg-sky/25"
                >
                  ✏️
                </button>
                {c.id !== "default" && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Удалить костюм «${c.name}»?`)) deleteCostume(c.id);
                    }}
                    className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
            {editing ? `Редактирование: ${editing.id}` : "Новый костюм"}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">ID (slug, латиница/цифры/_)</label>
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="Пусто = авто-ID"
                disabled={Boolean(editing)}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky disabled:opacity-60"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Название</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Санта, Эльф..."
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Цена (🪙 CoreCoins)</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-amber/30 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-amber"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Иконка / эмодзи</label>
              <input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="🎩"
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Превью (URL или файл)</label>
            <div className="flex flex-wrap gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... или загрузите файл"
                className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
              >
                📁 Файл
              </button>
            </div>
            {imageUrl && (
              <div className="mt-2 h-16 w-16 overflow-hidden rounded-lg border border-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
          {err && <p className="text-xs font-semibold text-rose">{err}</p>}
          <div className="flex justify-end gap-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-muted hover:text-white"
              >
                Отмена
              </button>
            )}
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-purple-500 to-fuchsia-500 px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-110"
            >
              {editing ? "Сохранить" : "+ Добавить костюм"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   v4.0 — BackgroundFormModal: список + форма фонов меню
   ══════════════════════════════════════════════════════════════════════════ */
function BackgroundFormModal({ onClose }: { onClose: () => void }) {
  const { backgrounds, saveBackground, deleteBackground } = useStore();
  const [editing, setEditing] = useState<MenuBackground | null>(null);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setEditing(null);
    setId("");
    setName("");
    setPrice(0);
    setUrl("");
    setErr("");
  }
  function startEdit(b: MenuBackground) {
    setEditing(b);
    setId(b.id);
    setName(b.name);
    setPrice(b.price);
    setUrl(b.url);
    setErr("");
  }
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) {
      setErr("Файл слишком большой (максимум 3 МБ, будет сжат до ~300 КБ).");
      return;
    }
    fileToBackground(f)
      .then((dataUrl) => setUrl(dataUrl))
      .catch(() => setErr("Не удалось обработать изображение."));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const finalId = id.trim() ? slugifyId(id) : uid();
    if (!finalId) {
      setErr("Укажите ID.");
      return;
    }
    if (finalId === "default" && editing?.id !== "default") {
      setErr("ID 'default' зарезервирован.");
      return;
    }
    if (!name.trim()) {
      setErr("Укажите название фона.");
      return;
    }
    saveBackground({
      id: finalId,
      name: name.trim(),
      price: Math.max(0, Math.round(Number(price) || 0)),
      url: url.trim(),
    });
    resetForm();
  }

  return (
    <Modal open={true} onClose={onClose} title="🎨 Фоны меню" wide>
      <div className="space-y-4">
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {backgrounds.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {b.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.url} alt="" className="h-10 w-16 shrink-0 rounded object-cover" />
                ) : (
                  <div className="h-10 w-16 shrink-0 rounded bg-gradient-to-br from-sky/30 to-indigo-900" />
                )}
                <div className="min-w-0">
                  <div className="truncate font-bold text-white">{b.name}</div>
                  <div className="text-[10px] text-slate-400">
                    id: <span className="font-mono">{b.id}</span> · {b.price} 🪙
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(b)}
                  className="rounded-lg border border-sky/40 bg-sky/15 px-2 py-1 text-[11px] font-bold text-sky hover:bg-sky/25"
                >
                  ✏️
                </button>
                {b.id !== "default" && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Удалить фон «${b.name}»?`)) deleteBackground(b.id);
                    }}
                    className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-sky">
            {editing ? `Редактирование: ${editing.id}` : "Новый фон"}
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">ID (slug)</label>
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="Пусто = авто-ID"
                disabled={Boolean(editing)}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky disabled:opacity-60"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Название</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Зимняя аркада..."
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Цена (🪙)</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-amber/30 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-amber"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Изображение (URL или файл, сжимается до 1600×900 JPEG)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://... или загрузите файл"
                className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
              >
                📁 Файл
              </button>
            </div>
            {url && (
              <div className="mt-2 h-20 w-40 overflow-hidden rounded-lg border border-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
          {err && <p className="text-xs font-semibold text-rose">{err}</p>}
          <div className="flex justify-end gap-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-muted hover:text-white"
              >
                Отмена
              </button>
            )}
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-sky to-cyan-400 px-4 py-1.5 text-xs font-extrabold text-[#0b132b] hover:brightness-110"
            >
              {editing ? "Сохранить" : "+ Добавить фон"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   v4.0 — StickerFormModal: список + форма стикеров
   ══════════════════════════════════════════════════════════════════════════ */
function StickerFormModal({ onClose }: { onClose: () => void }) {
  const { stickers, saveSticker, deleteSticker } = useStore();
  const [editing, setEditing] = useState<Sticker | null>(null);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setEditing(null);
    setId("");
    setName("");
    setPrice(0);
    setUrl("");
    setErr("");
  }
  function startEdit(s: Sticker) {
    setEditing(s);
    setId(s.id);
    setName(s.name);
    setPrice(s.price);
    setUrl(s.url);
    setErr("");
  }
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1 * 1024 * 1024) {
      setErr("Файл слишком большой (максимум 1 МБ).");
      return;
    }
    fileToSticker(f)
      .then((dataUrl) => setUrl(dataUrl))
      .catch(() => setErr("Не удалось обработать изображение."));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const finalId = id.trim() ? slugifyId(id) : uid();
    if (!finalId) {
      setErr("Укажите ID.");
      return;
    }
    if (!name.trim()) {
      setErr("Укажите название стикера.");
      return;
    }
    if (!url.trim()) {
      setErr("Добавьте изображение или эмодзи в поле URL.");
      return;
    }
    saveSticker({
      id: finalId,
      name: name.trim(),
      price: Math.max(0, Math.round(Number(price) || 0)),
      url: url.trim(),
    });
    resetForm();
  }

  return (
    <Modal open={true} onClose={onClose} title="🏷️ Стикеры" wide>
      <div className="space-y-4">
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {stickers.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {s.url.startsWith("data:") || s.url.startsWith("http") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.url} alt="" className="h-10 w-10 shrink-0 rounded object-contain" />
                ) : (
                  <span className="text-2xl">{s.url}</span>
                )}
                <div className="min-w-0">
                  <div className="truncate font-bold text-white">{s.name}</div>
                  <div className="text-[10px] text-slate-400">
                    id: <span className="font-mono">{s.id}</span> · {s.price} 🪙
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  className="rounded-lg border border-sky/40 bg-sky/15 px-2 py-1 text-[11px] font-bold text-sky hover:bg-sky/25"
                >
                  ✏️
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Удалить стикер «${s.name}»?`)) deleteSticker(s.id);
                  }}
                  className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            {editing ? `Редактирование: ${editing.id}` : "Новый стикер"}
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">ID (slug)</label>
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="Пусто = авто-ID"
                disabled={Boolean(editing)}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky disabled:opacity-60"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Название</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Снежинка, подарок..."
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Цена (🪙)</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-amber/30 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-amber"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Изображение (URL / эмодзи / файл, сжимается до 256×256 PNG)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://... или ❄️"
                className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
              >
                📁 Файл
              </button>
            </div>
            {url && (
              <div className="mt-2 flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-slate-900">
                {url.startsWith("data:") || url.startsWith("http") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt="" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-3xl">{url}</span>
                )}
              </div>
            )}
          </div>
          {err && <p className="text-xs font-semibold text-rose">{err}</p>}
          <div className="flex justify-end gap-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-muted hover:text-white"
              >
                Отмена
              </button>
            )}
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-1.5 text-xs font-extrabold text-[#0b132b] hover:brightness-110"
            >
              {editing ? "Сохранить" : "+ Добавить стикер"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   v4.0 — AdminNewsModal: список + форма новостей
   ══════════════════════════════════════════════════════════════════════════ */
function AdminNewsModal({ onClose }: { onClose: () => void }) {
  const { news, addNews, deleteNews } = useStore();
  const customNews = news.filter((n) => "imageUrl" in n) as NewsItem[];
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [date, setDate] = useState(() => new Date().toLocaleDateString("ru-RU"));
  const [badge, setBadge] = useState("Новость");
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setId("");
    setTitle("");
    setText("");
    setImageUrl("");
    setDate(new Date().toLocaleDateString("ru-RU"));
    setBadge("Новость");
    setErr("");
  }
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setErr("Файл слишком большой (максимум 2 МБ).");
      return;
    }
    fileToNewsImage(f)
      .then((dataUrl) => setImageUrl(dataUrl))
      .catch(() => setErr("Не удалось обработать изображение."));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setErr("Укажите заголовок новости.");
      return;
    }
    if (!text.trim()) {
      setErr("Добавьте текст новости.");
      return;
    }
    const finalId = id.trim() ? slugifyId(id) : uid();
    addNews({
      id: finalId,
      title: title.trim(),
      text: text.trim(),
      imageUrl: imageUrl.trim(),
      date: date.trim() || new Date().toLocaleDateString("ru-RU"),
      badge: badge.trim() || "Новость",
    });
    resetForm();
  }

  return (
    <Modal open={true} onClose={onClose} title="📰 Новости платформы" wide>
      <div className="space-y-4">
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {customNews.length === 0 && (
            <p className="py-4 text-center text-xs text-slate-400">Пользовательских новостей пока нет.</p>
          )}
          {customNews.map((n) => (
            <div
              key={n.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {n.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.imageUrl} alt="" className="h-10 w-16 shrink-0 rounded object-cover" />
                )}
                <div className="min-w-0">
                  <div className="truncate font-bold text-white">{n.title}</div>
                  <div className="text-[10px] text-slate-400">
                    <span className="rounded bg-sky/20 px-1.5 py-0.5 font-bold text-sky">{n.badge}</span> · {n.date}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Удалить новость «${n.title}»?`)) deleteNews(n.id);
                }}
                className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/10 bg-[#0b132b]/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-300">Новая новость</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">ID (slug, опционально)</label>
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="Пусто = авто-ID"
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Бейдж</label>
              <input
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="v4.0 / Акция / Событие"
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Дата</label>
              <input
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Заголовок *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Зимний фестиваль открыт!"
              className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Текст *</label>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Описание новости..."
              className="w-full rounded-lg border border-white/10 bg-slate-900 p-3 text-xs text-white outline-none focus:border-sky"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Фото (URL или файл, сжимается до 1280×720 JPEG)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... или загрузите файл"
                className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
              >
                📁 Файл
              </button>
            </div>
            {imageUrl && (
              <div className="mt-2 h-20 w-36 overflow-hidden rounded-lg border border-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
          {err && <p className="text-xs font-semibold text-rose">{err}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-muted hover:text-white"
            >
              Очистить
            </button>
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-110"
            >
              + Опубликовать новость
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}