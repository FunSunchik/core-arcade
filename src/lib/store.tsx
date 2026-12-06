"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ADMIN_PASSWORD,
  GAMES_LIST,
  MIN_REVIEW_SECONDS,
  uid,
  type Bundle,
  type EmailJsSettings,
  type Game,
  type Idea,
  type PlayingSession,
  type Review,
  type Toast,
  type User,
  type ViewId,
} from "./types";

type Result = { ok: boolean; error?: string };

export type GameDraft = Omit<Game, "id" | "createdAt"> & { id?: string };

interface Store {
  ready: boolean;
  games: Game[];
  users: User[];
  currentUser: User | null;
  reviews: Review[];
  ideas: Idea[];
  bundles: Bundle[];
  emailjs: EmailJsSettings;
  isAdmin: boolean;
  playing: PlayingSession[];
  toasts: Toast[];

  // UI
  view: ViewId;
  setView: (v: ViewId) => void;
  selectedGameId: string | null;
  openGame: (id: string | null) => void;
  authMode: "login" | "register" | null;
  setAuthMode: (m: "login" | "register" | null) => void;
  profileOpen: boolean;
  setProfileOpen: (v: boolean) => void;
  formGame: Game | "new" | null;
  setFormGame: (g: Game | "new" | null) => void;
  emailSettingsOpen: boolean;
  setEmailSettingsOpen: (v: boolean) => void;
  adminLoginOpen: boolean;
  setAdminLoginOpen: (v: boolean) => void;

  pushToast: (t: Omit<Toast, "id">, ttl?: number) => void;
  dismissToast: (id: string) => void;

  // игры
  saveGame: (d: GameDraft) => void;
  deleteGame: (id: string) => void;

  // аккаунты
  startRegistration: (nickname: string, email: string, password: string) => Promise<Result>;
  resendCode: () => Promise<Result>;
  verifyRegistration: (code: string) => Result;
  login: (email: string, password: string) => Promise<Result>;
  logout: () => void;

  // админ
  adminLogin: (password: string) => boolean;
  adminLogout: () => void;
  saveEmailjs: (s: EmailJsSettings) => void;

  // игра
  startPlay: (game: Game) => void;
  stopPlay: (gameId: string) => void;
  addToLibrary: (gameId: string) => void;
  removeFromLibrary: (gameId: string) => void;
  resetProgress: (gameId: string) => void;
  secondsPlayed: (gameId: string) => number;

  // отзывы
  getRating: (gameId: string) => { avg: number | null; count: number };
  addReview: (gameId: string, stars: number, text: string) => Result;
  deleteReview: (id: string) => void;
  addIdea: (text: string) => Result;
  deleteIdea: (id: string) => void;

  // наборы
  saveBundle: (name: string, gameIds: string[]) => Result;
  deleteBundle: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

const K = {
  games: "corearcade_games",
  users: "corearcade_users",
  session: "corearcade_session",
  reviews: "corearcade_reviews",
  ideas: "corearcade_ideas",
  bundles: "corearcade_bundles",
  emailjs: "corearcade_emailjs",
  admin: "corearcade_admin",
};

function read<T>(key: string, fallback: T, storage: Storage = localStorage): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function hashPassword(pw: string): Promise<string> {
  const salted = "corearcade::" + pw;
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salted));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    /* fallthrough */
  }
  let h = 5381;
  for (let i = 0; i < salted.length; i++) h = ((h << 5) + h + salted.charCodeAt(i)) | 0;
  return "djb2-" + (h >>> 0).toString(16);
}

function generateCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Pending {
  nickname: string;
  email: string;
  passHash: string;
  code: string;
  expires: number;
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [games, setGames] = useState<Game[]>(GAMES_LIST);
  const [users, setUsers] = useState<User[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [emailjs, setEmailjs] = useState<EmailJsSettings>({ publicKey: "", serviceId: "", templateId: "" });
  const [isAdmin, setIsAdmin] = useState(false);
  const [playing, setPlaying] = useState<PlayingSession[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [view, setView] = useState<ViewId>("store");
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [formGame, setFormGame] = useState<Game | "new" | null>(null);
  const [emailSettingsOpen, setEmailSettingsOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);

  const pending = useRef<Pending | null>(null);

  // ---------- загрузка из общей базы ----------
  useEffect(() => {
    let active = true;
    async function loadAll() {
      const localGames = read<Game[] | null>(K.games, null);
      const localUsers = read<User[]>(K.users, []);
      const localReviews = read<Review[]>(K.reviews, []);
      const localIdeas = read<Idea[]>(K.ideas, []);
      const localBundles = read<Bundle[]>(K.bundles, []);
      const localEmailjs = read<EmailJsSettings>(K.emailjs, { publicKey: "", serviceId: "", templateId: "" });

      setGames(localGames ?? GAMES_LIST);
      setUsers(localUsers);
      setSessionId(read<string | null>(K.session, null));
      setReviews(localReviews);
      setIdeas(localIdeas);
      setBundles(localBundles);
      setEmailjs(localEmailjs);
      setIsAdmin(read<boolean>(K.admin, false, sessionStorage));

      try {
        const res = await fetch("/api/sync", { cache: "no-store" });
        const json = await res.json();
        if (active && json?.ok && json.data) {
          const d = json.data;
          if (Array.isArray(d[K.games])) setGames(d[K.games]);
          if (Array.isArray(d[K.users])) setUsers(d[K.users]);
          if (Array.isArray(d[K.reviews])) setReviews(d[K.reviews]);
          if (Array.isArray(d[K.ideas])) setIdeas(d[K.ideas]);
          if (Array.isArray(d[K.bundles])) setBundles(d[K.bundles]);
          if (d[K.emailjs]) setEmailjs(d[K.emailjs]);
        }
      } catch {
        /* fallback to local */
      }
      if (active) setReady(true);
    }
    loadAll();
    return () => { active = false; };
  }, []);

  // ---------- сохранение в общую базу и localStorage ----------
  const toastRef = useRef<(t: Omit<Toast, "id">, ttl?: number) => void>(() => {});
  function persist(key: string, value: unknown, syncCloud = true) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore local quota */
    }
    if (syncCloud) {
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      }).catch(() => {});
    }
  }
  useEffect(() => { if (ready) persist(K.games, games, true); }, [games, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.users, users, true); }, [users, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.session, sessionId, false); }, [sessionId, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.reviews, reviews, true); }, [reviews, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.ideas, ideas, true); }, [ideas, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.bundles, bundles, true); }, [bundles, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) persist(K.emailjs, emailjs, true); }, [emailjs, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const currentUser = users.find((u) => u.id === sessionId) ?? null;
  const currentUserId = currentUser?.id ?? null;

  // ---------- учёт времени ----------
  const playingIds = playing.map((p) => p.gameId).join("|");
  useEffect(() => {
    if (!currentUserId || !playingIds) return;
    const ids = playingIds.split("|");
    let last = Date.now();
    const flush = () => {
      const now = Date.now();
      const delta = (now - last) / 1000;
      last = now;
      if (delta <= 0) return;
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== currentUserId) return u;
          const pt = { ...u.playtime };
          for (const g of ids) pt[g] = (pt[g] || 0) + delta;
          return { ...u, playtime: pt };
        }),
      );
    };
    const t = setInterval(flush, 5000);
    return () => {
      clearInterval(t);
      flush();
    };
  }, [playingIds, currentUserId]);

  // ---------- тосты ----------
  function dismissToast(id: string) {
    setToasts((t) => t.filter((x) => x.id !== id));
  }
  function pushToast(t: Omit<Toast, "id">, ttl?: number) {
    const id = uid();
    setToasts((prev) => [...prev, { ...t, id }]);
    const life = ttl ?? (t.kind === "mail" ? 180000 : 5500);
    setTimeout(() => dismissToast(id), life);
  }
  toastRef.current = pushToast;

  // ---------- игры ----------
  function saveGame(d: GameDraft) {
    if (d.id) {
      setGames((prev) => prev.map((g) => (g.id === d.id ? { ...g, ...d, id: g.id } : g)));
      pushToast({ kind: "success", title: "Игра обновлена", text: d.title });
    } else {
      const game: Game = { ...d, id: uid(), createdAt: Date.now() };
      setGames((prev) => [game, ...prev]);
      pushToast({ kind: "success", title: "Игра добавлена в каталог", text: d.title });
    }
  }

  function deleteGame(id: string) {
    setGames((prev) => prev.filter((g) => g.id !== id));
    setReviews((prev) => prev.filter((r) => r.gameId !== id));
    setBundles((prev) => prev.map((b) => ({ ...b, gameIds: b.gameIds.filter((x) => x !== id) })));
    setUsers((prev) =>
      prev.map((u) => {
        const pt = { ...u.playtime };
        delete pt[id];
        return { ...u, library: u.library.filter((x) => x !== id), playtime: pt };
      }),
    );
    setPlaying((p) => p.filter((s) => s.gameId !== id));
    setSelectedGameId((cur) => (cur === id ? null : cur));
    pushToast({ kind: "info", title: "Игра удалена", text: "Игра убрана из каталога." });
  }

  // ---------- аккаунты ----------
  async function sendCode(p: Pending): Promise<Result> {
    const { publicKey, serviceId, templateId } = emailjs;
    if (publicKey && serviceId && templateId) {
      try {
        const res = await fetch("https://emailjs.com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service_id: serviceId,
            template_id: templateId,
            user_id: publicKey,
            template_params: {
              to_email: p.email,
              email: p.email,
              to_name: p.nickname,
              name: p.nickname,
              code: p.code,
              passcode: p.code,
              message: `Ваш код подтверждения CoreArcade: ${p.code}`,
            },
          }),
        });
        if (res.ok) {
          pushToast({
            kind: "success",
            title: "Письмо отправлено",
            text: `Код подтверждения отправлен на ${p.email}. Проверьте входящие и папку «Спам».`,
          });
          return { ok: true };
        }
        const msg = await res.text().catch(() => "");
        pushToast({
          kind: "error",
          title: "EmailJS не принял запрос",
          text: `${msg || res.status}. Показываем код на экране.`,
        });
      } catch {
        pushToast({ kind: "error", title: "Не удалось связаться с EmailJS", text: "Показываем код на экране." });
      }
    }
    pushToast({
      kind: "mail",
      title: `Входящее письмо на ${p.email}`,
      text: `Ваш код подтверждения —`,
      code: p.code,
    });
    return { ok: true };
  }
async function startRegistration(nickname: string, email: string, password: string): Promise<Result> {
    const nick = nickname.trim();
    const mail = email.trim().toLowerCase();
    if (nick.length < 2 || nick.length > 24) return { ok: false, error: "Никнейм должен содержать от 2 до 24 символов." };
    if (!EMAIL_RE.test(mail)) return { ok: false, error: "Введите корректный адрес электронной почты." };
    if (password.length < 6) return { ok: false, error: "Пароль должен содержать минимум 6 символов." };
    if (users.some((u) => u.email === mail)) return { ok: false, error: "Аккаунт с такой почтой уже существует. Войдите." };
    if (users.some((u) => u.nickname.toLowerCase() === nick.toLowerCase()))
      return { ok: false, error: "Этот никнейм уже занят." };
    const p: Pending = {
      nickname: nick,
      email: mail,
      passHash: await hashPassword(password),
      code: generateCode(),
      expires: Date.now() + 15 * 60 * 1000,
    };
    pending.current = p;
    return sendCode(p);
  }

  async function resendCode(): Promise<Result> {
    const p = pending.current;
    if (!p) return { ok: false, error: "Сначала заполните данные регистрации." };
    const np = { ...p, code: generateCode(), expires: Date.now() + 15 * 60 * 1000 };
    pending.current = np;
    return sendCode(np);
  }

  function verifyRegistration(code: string): Result {
    const p = pending.current;
    if (!p) return { ok: false, error: "Сессия регистрации истекла. Начните заново." };
    if (Date.now() > p.expires) return { ok: false, error: "Код устарел. Запросите новый." };
    if (code.trim() !== p.code) return { ok: false, error: "Неверный код подтверждения." };
    const user: User = {
      id: uid(),
      nickname: p.nickname,
      email: p.email,
      passHash: p.passHash,
      createdAt: Date.now(),
      library: [],
      playtime: {},
    };
    setUsers((prev) => [...prev, user]);
    setSessionId(user.id);
    pending.current = null;
    pushToast({ kind: "success", title: "Аккаунт активирован", text: `Добро пожаловать в CoreArcade, ${user.nickname}!` });
    return { ok: true };
  }

  async function login(email: string, password: string): Promise<Result> {
    const mail = email.trim().toLowerCase();
    const u = users.find((x) => x.email === mail);
    if (!u) return { ok: false, error: "Аккаунт с такой почтой не найден." };
    const h = await hashPassword(password);
    if (h !== u.passHash) return { ok: false, error: "Неверный пароль." };
    setSessionId(u.id);
    pushToast({ kind: "success", title: "С возвращением!", text: `Вы вошли как ${u.nickname}.` });
    return { ok: true };
  }

  function logout() {
    setPlaying([]);
    setSessionId(null);
    setProfileOpen(false);
    pushToast({ kind: "info", title: "Вы вышли из аккаунта", text: "До новых встреч!" });
  }

  // ---------- админ ----------
  function adminLogin(password: string): boolean {
    if (password !== ADMIN_PASSWORD) return false;
    setIsAdmin(true);
    try {
      sessionStorage.setItem(K.admin, "true");
    } catch {
      /* ignore */
    }
    pushToast({ kind: "success", title: "Режим администратора", text: "Панель администратора открыта." });
    return true;
  }
  function adminLogout() {
    setIsAdmin(false);
    try {
      sessionStorage.removeItem(K.admin);
    } catch {
      /* ignore */
    }
  }
  function saveEmailjs(s: EmailJsSettings) {
    setEmailjs({ publicKey: s.publicKey.trim(), serviceId: s.serviceId.trim(), templateId: s.templateId.trim() });
    pushToast({ kind: "success", title: "Настройки почты сохранены", text: "EmailJS будет использован для отправки кодов." });
  }

  // ---------- игра ----------
  function updateUser(fn: (u: User) => User) {
    if (!currentUserId) return;
    setUsers((prev) => prev.map((u) => (u.id === currentUserId ? fn(u) : u)));
  }
function startPlay(game: Game) {
    if (!game.playUrl) {
      pushToast({ kind: "error", title: "Ссылка не задана", text: "Для этой игры администратор ещё не указал ссылку на запуск." });
      return;
    }
    window.open(game.playUrl, "_blank", "noopener,noreferrer");
    if (!currentUserId) {
      pushToast({
        kind: "info",
        title: "Время не учитывается",
        text: "Войдите в аккаунт, чтобы время в игре засчитывалось и открывало доступ к отзывам.",
      });
      return;
    }
    setPlaying((p) => (p.some((s) => s.gameId === game.id) ? p : [...p, { gameId: game.id, since: Date.now() }]));
    pushToast({ kind: "info", title: "Таймер запущен", text: `Учёт времени в «${game.title}» включён.` });
  }
  function stopPlay(gameId: string) {
    setPlaying((p) => p.filter((s) => s.gameId !== gameId));
  }
  function addToLibrary(gameId: string) {
    updateUser((u) => (u.library.includes(gameId) ? u : { ...u, library: [...u.library, gameId] }));
  }
  function removeFromLibrary(gameId: string) {
    updateUser((u) => ({ ...u, library: u.library.filter((x) => x !== gameId) }));
    stopPlay(gameId);
    pushToast({ kind: "info", title: "Удалено с устройства", text: "Игра убрана из вашей библиотеки." });
  }
  function resetProgress(gameId: string) {
    updateUser((u) => {
      const pt = { ...u.playtime };
      delete pt[gameId];
      return { ...u, playtime: pt };
    });
    stopPlay(gameId);
    pushToast({ kind: "info", title: "Прогресс сброшен", text: "Счётчик наигранного времени обнулён." });
  }
  function secondsPlayed(gameId: string): number {
    return currentUser?.playtime[gameId] ?? 0;
  }

  // ---------- отзывы ----------
  function getRating(gameId: string) {
    const rs = reviews.filter((r) => r.gameId === gameId);
    if (!rs.length) return { avg: null, count: 0 };
    const avg = rs.reduce((s, r) => s + r.stars, 0) / rs.length;
    return { avg, count: rs.length };
}

  function addReview(gameId: string, stars: number, text: string): Result {
    if (!currentUser) return { ok: false, error: "Войдите в аккаунт, чтобы оставить отзыв." };
    if (secondsPlayed(gameId) < MIN_REVIEW_SECONDS)
      return { ok: false, error: "Нужно наиграть минимум 10 минут." };
    if (stars < 1 || stars > 5) return { ok: false, error: "Поставьте оценку от 1 до 5 звёзд." };
    const body = text.trim();
    if (body.length < 3) return { ok: false, error: "Напишите хотя бы пару слов об игре." };
    setReviews((prev) => {
      const existing = prev.find((r) => r.gameId === gameId && r.userId === currentUser.id);
      if (existing) {
        return prev.map((r) => (r.id === existing.id ? { ...r, stars, text: body, createdAt: Date.now() } : r));
      }
      return [
        { id: uid(), gameId, userId: currentUser.id, nickname: currentUser.nickname, stars, text: body, createdAt: Date.now() },
        ...prev,
      ];
    });
    pushToast({ kind: "success", title: "Отзыв опубликован", text: "Рейтинг игры пересчитан автоматически." });
    return { ok: true };
  }
  function deleteReview(id: string) {
    setReviews((prev) => prev.filter((r) => r.id !== id));
  }
  function addIdea(text: string): Result {
    if (!currentUser) return { ok: false, error: "Войдите в аккаунт, чтобы предложить идею." };
    const body = text.trim();
    if (body.length < 5) return { ok: false, error: "Опишите идею подробнее." };
    setIdeas((prev) => [{ id: uid(), userId: currentUser.id, nickname: currentUser.nickname, text: body, createdAt: Date.now() }, ...prev]);
    return { ok: true };
  }
  function deleteIdea(id: string) {
    setIdeas((prev) => prev.filter((i) => i.id !== id));
  }

  // ---------- наборы ----------
  function saveBundle(name: string, gameIds: string[]): Result {
    if (!name.trim()) return { ok: false, error: "Введите название набора." };
    if (gameIds.length < 2) return { ok: false, error: "Выберите минимум две игры." };
    setBundles((prev) => [{ id: uid(), name: name.trim(), gameIds, createdAt: Date.now() }, ...prev]);
    pushToast({ kind: "success", title: "Набор создан", text: name.trim() });
    return { ok: true };
  }
  function deleteBundle(id: string) {
    setBundles((prev) => prev.filter((b) => b.id !== id));
  }

  const value: Store = {
    ready, games, users, currentUser, reviews, ideas, bundles, emailjs, isAdmin, playing, toasts,
    view, setView,
    selectedGameId, openGame: setSelectedGameId,
    authMode, setAuthMode, profileOpen, setProfileOpen,
    formGame, setFormGame, emailSettingsOpen, setEmailSettingsOpen,
    adminLoginOpen, setAdminLoginOpen,
    pushToast, dismissToast,
    saveGame, deleteGame,
    startRegistration, resendCode, verifyRegistration, login, logout,
    adminLogin, adminLogout, saveEmailjs,
    startPlay, stopPlay, addToLibrary, removeFromLibrary, resetProgress, secondsPlayed,
    getRating, addReview, deleteReview, addIdea, deleteIdea,
    saveBundle, deleteBundle,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
