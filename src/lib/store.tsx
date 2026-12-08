"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ACHIEVEMENTS,
  ARKIE_JOKES,
  DEFAULT_SETTINGS,
  GAMES_LIST,
  MIN_REVIEW_SECONDS,
  PLATFORM_NEWS,
  uid,
  type AppSettings,
  type Bundle,
  type EmailJsSettings,
  type Game,
  type Idea,
  type PlatformNews,
  type PlayingSession,
  type PurchaseReceipt,
  type Review,
  type SoundEffect,
  type SupportTicket,
  type Toast,
  type User,
  type UserPresenceStatus,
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
  tickets: SupportTicket[];
  emailjs: EmailJsSettings;
  isAdmin: boolean;
  adminToken: string;
  playing: PlayingSession[];
  toasts: Toast[];
  unlockedAchievements: string[];

  // Навигация и модальные окна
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
  supportOpen: boolean;
  setSupportOpen: (v: boolean) => void;

  // Новые модальные окна и состояния v3.0
  cart: string[];
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  lastReceipt: PurchaseReceipt | null;
  clearReceipt: () => void;
  addToCart: (gameId: string) => void;
  removeFromCart: (gameId: string) => void;
  clearCart: () => void;
  checkoutCart: () => Result;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;

  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;

  newsOpen: boolean;
  setNewsOpen: (v: boolean) => void;
  news: PlatformNews[];
  unreadNewsCount: number;
  markNewsRead: () => void;

  presenceStatus: UserPresenceStatus;
  arkieJoke: string;
  nextArkieJoke: () => void;
  playSound: (effect?: SoundEffect) => void;

  // Уведомления
  pushToast: (t: Omit<Toast, "id">, ttl?: number) => void;
  dismissToast: (id: string) => void;

  // Управление играми
  saveGame: (d: GameDraft) => void;
  deleteGame: (id: string) => void;

  // Аккаунты и вход
  startRegistration: (nickname: string, email: string, password: string) => Promise<Result>;
  resendCode: () => Promise<Result>;
  verifyRegistration: (code: string) => Result;
  login: (email: string, password: string) => Promise<Result>;
  logout: () => void;

  // Скрытая панель управления
  adminLogin: (password: string) => Promise<boolean>;
  adminLogout: () => void;
  saveEmailjs: (s: EmailJsSettings) => void;

  // Запуск игр и библиотека
  startPlay: (game: Game) => void;
  stopPlay: (gameId: string) => void;
  addToLibrary: (gameId: string) => void;
  removeFromLibrary: (gameId: string) => void;
  resetProgress: (gameId: string) => void;
  secondsPlayed: (gameId: string) => number;

  // Отзывы, идеи, поддержка и наборы
  getRating: (gameId: string) => { avg: number | null; count: number };
  addReview: (gameId: string, stars: number, text: string) => Result;
  deleteReview: (id: string) => void;
  addIdea: (text: string) => Result;
  deleteIdea: (id: string) => void;
  sendTicket: (senderName: string, senderEmail: string, topic: string, message: string) => Result;
  replyTicket: (id: string, reply: string) => void;
  toggleTicketStatus: (id: string) => void;
  deleteTicket: (id: string) => void;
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
  tickets: "corearcade_tickets",
  emailjs: "corearcade_emailjs",
  adminToken: "corearcade_admin_token",
  cart: "corearcade_cart",
  settings: "corearcade_settings",
  readNews: "corearcade_read_news",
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

// 8-bit синтезатор на Web Audio API без внешних файлов
function trigger8BitSound(effect: SoundEffect) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freqStart: number, freqEnd: number, duration: number, type: OscillatorType = "square", delay = 0, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + delay + duration);
      }
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration);
    };

    switch (effect) {
      case "coin":
        playTone(987.77, 987.77, 0.07, "square", 0, 0.07);
        playTone(1318.51, 1318.51, 0.22, "square", 0.07, 0.07);
        break;
      case "jump":
        playTone(220, 620, 0.16, "square", 0, 0.07);
        break;
      case "laser":
        playTone(880, 140, 0.14, "sawtooth", 0, 0.07);
        break;
      case "chest":
        playTone(523.25, 523.25, 0.08, "triangle", 0, 0.09);
        playTone(659.25, 659.25, 0.08, "triangle", 0.08, 0.09);
        playTone(783.99, 783.99, 0.08, "triangle", 0.16, 0.09);
        playTone(1046.5, 1046.5, 0.25, "triangle", 0.24, 0.09);
        break;
      case "success":
        playTone(587.33, 587.33, 0.09, "square", 0, 0.06);
        playTone(880, 880, 0.18, "square", 0.09, 0.06);
        break;
      case "error":
        playTone(200, 110, 0.22, "sawtooth", 0, 0.07);
        break;
      case "click":
      default:
        playTone(520, 680, 0.05, "square", 0, 0.045);
        break;
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    /* ignore audio errors */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [games, setGames] = useState<Game[]>(GAMES_LIST);
  const [users, setUsers] = useState<User[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [emailjs, setEmailjs] = useState<EmailJsSettings>({ publicKey: "", serviceId: "", templateId: "" });
  const [adminToken, setAdminToken] = useState("");
  const [playing, setPlaying] = useState<PlayingSession[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Навигация и модальные окна
  const [view, setView] = useState<ViewId>("store");
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [formGame, setFormGame] = useState<Game | "new" | null>(null);
  const [emailSettingsOpen, setEmailSettingsOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  // Новые состояния v3.0
  const [cart, setCart] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<PurchaseReceipt | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [readNewsIds, setReadNewsIds] = useState<string[]>([]);
  const [isSleeping, setIsSleeping] = useState(false);
  const [jokeIndex, setJokeIndex] = useState(0);

  const pending = useRef<Pending | null>(null);
  const isAdmin = Boolean(adminToken);

  const playSound = useCallback(
    (effect: SoundEffect = "click") => {
      if (!settings.soundEnabled) return;
      trigger8BitSound(effect);
    },
    [settings.soundEnabled],
  );

  useEffect(() => {
    let active = true;
    async function loadAll() {
      const localGames = read<Game[] | null>(K.games, null);
      const localUsers = read<User[]>(K.users, []);
      const localReviews = read<Review[]>(K.reviews, []);
      const localIdeas = read<Idea[]>(K.ideas, []);
      const localBundles = read<Bundle[]>(K.bundles, []);
      const localTickets = read<SupportTicket[]>(K.tickets, []);
      const localEmailjs = read<EmailJsSettings>(K.emailjs, { publicKey: "", serviceId: "", templateId: "" });

      setGames((localGames ?? GAMES_LIST).map((g) => ({ ...g, price: typeof g.price === "number" ? g.price : 0 })));
      setUsers(localUsers);
      setSessionId(read<string | null>(K.session, null));
      setReviews(localReviews);
      setIdeas(localIdeas);
      setBundles(localBundles);
      setTickets(localTickets);
      setEmailjs(localEmailjs);
      setAdminToken(read<string>(K.adminToken, "", sessionStorage));
      setCart(read<string[]>(K.cart, []));
      setSettings({ ...DEFAULT_SETTINGS, ...read<Partial<AppSettings>>(K.settings, {}) });
      setReadNewsIds(read<string[]>(K.readNews, []));
      setJokeIndex(Math.floor(Math.random() * ARKIE_JOKES.length));

      try {
        const res = await fetch("/api/sync", { cache: "no-store" });
        const json = await res.json();
        if (active && json?.ok && json.data) {
          const d = json.data;
          if (Array.isArray(d[K.games])) {
            setGames(d[K.games].map((g: Game) => ({ ...g, price: typeof g.price === "number" ? g.price : 0 })));
          }
          if (Array.isArray(d[K.users])) setUsers(d[K.users]);
          if (Array.isArray(d[K.reviews])) setReviews(d[K.reviews]);
          if (Array.isArray(d[K.ideas])) setIdeas(d[K.ideas]);
          if (Array.isArray(d[K.bundles])) setBundles(d[K.bundles]);
          if (Array.isArray(d[K.tickets])) setTickets(d[K.tickets]);
          if (d[K.emailjs]) setEmailjs(d[K.emailjs]);
        }
      } catch {
        /* fallback */
      }
      if (active) setReady(true);
    }
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  // Глобальные горячие клавиши: Ctrl+K (поиск) и Ctrl+Shift+A (скрытый вход в панель управления)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setAdminLoginOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Отслеживание бездействия для статуса «Спит 💤» (3 минуты без активности)
  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout>;
    const resetIdle = () => {
      setIsSleeping(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setIsSleeping(true), 3 * 60 * 1000);
    };
    resetIdle();
    const events = ["mousemove", "keydown", "click", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    return () => {
      clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, []);

  const toastRef = useRef<(t: Omit<Toast, "id">, ttl?: number) => void>(() => {});

  function persist(key: string, value: unknown, syncCloud = true, token = "") {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
    if (syncCloud) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["x-admin-token"] = token;
      fetch("/api/sync", {
        method: "POST",
        headers,
        body: JSON.stringify({ key, value }),
      }).catch(() => {});
    }
  }

  useEffect(() => { if (ready) persist(K.games, games, true, adminToken); }, [games, ready, adminToken]);
  useEffect(() => { if (ready) persist(K.users, users, true); }, [users, ready]);
  useEffect(() => { if (ready) persist(K.session, sessionId, false); }, [sessionId, ready]);
  useEffect(() => { if (ready) persist(K.reviews, reviews, true); }, [reviews, ready]);
  useEffect(() => { if (ready) persist(K.ideas, ideas, true); }, [ideas, ready]);
  useEffect(() => { if (ready) persist(K.bundles, bundles, true, adminToken); }, [bundles, ready, adminToken]);
  useEffect(() => { if (ready) persist(K.tickets, tickets, true); }, [tickets, ready]);
  useEffect(() => { if (ready) persist(K.emailjs, emailjs, true, adminToken); }, [emailjs, ready, adminToken]);
  useEffect(() => { if (ready) persist(K.cart, cart, false); }, [cart, ready]);
  useEffect(() => { if (ready) persist(K.settings, settings, false); }, [settings, ready]);
  useEffect(() => { if (ready) persist(K.readNews, readNewsIds, false); }, [readNewsIds, ready]);

  const currentUser = users.find((u) => u.id === sessionId) ?? null;
  const currentUserId = currentUser?.id ?? null;

  const unlockedAchievements = currentUser
    ? ACHIEVEMENTS.filter((a) => a.check({ user: currentUser, games, reviews, ideas, bundles })).map((a) => a.id)
    : [];

  const presenceStatus: UserPresenceStatus =
    playing.length > 0 ? "playing" : isSleeping ? "sleep" : "online";

  const unreadNewsCount = PLATFORM_NEWS.filter((n) => !readNewsIds.includes(n.id)).length;

  function markNewsRead() {
    setReadNewsIds(PLATFORM_NEWS.map((n) => n.id));
  }

  function nextArkieJoke() {
    playSound("jump");
    setJokeIndex((prev) => (prev + 1) % ARKIE_JOKES.length);
  }

  function updateSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
  }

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

  // Корзина и оформление покупки -> чек -> библиотека
  function addToCart(gameId: string) {
    if (currentUser?.library.includes(gameId)) {
      pushToast({ kind: "info", title: "Уже в библиотеке", text: "Эта игра уже есть в вашей коллекции." });
      return;
    }
    if (cart.includes(gameId)) {
      setCartOpen(true);
      return;
    }
    playSound("coin");
    setCart((prev) => [...prev, gameId]);
    const game = games.find((g) => g.id === gameId);
    pushToast({ kind: "success", title: "Добавлено в корзину", text: game ? `«${game.title}» в корзине.` : "Игра добавлена в корзину." });
  }

  function removeFromCart(gameId: string) {
    playSound("click");
    setCart((prev) => prev.filter((id) => id !== gameId));
  }

  function clearCart() {
    setCart([]);
  }

  function clearReceipt() {
    setLastReceipt(null);
  }

  function checkoutCart(): Result {
    if (!currentUser) {
      setCartOpen(false);
      setAuthMode("login");
      return { ok: false, error: "Войдите в аккаунт, чтобы оформить покупку." };
    }
    const itemsToBuy = cart
      .map((id) => games.find((g) => g.id === id))
      .filter((g): g is Game => Boolean(g) && !currentUser.library.includes(g!.id));

    if (!itemsToBuy.length) {
      setCart([]);
      return { ok: false, error: "Корзина пуста или все игры уже в библиотеке." };
    }

    const total = itemsToBuy.reduce((sum, g) => sum + (g.price || 0), 0);
    const receipt: PurchaseReceipt = {
      id: uid().toUpperCase(),
      items: itemsToBuy.map((g) => ({ gameId: g.id, title: g.title, price: g.price || 0 })),
      total,
      createdAt: Date.now(),
    };

    updateUser((u) => ({
      ...u,
      library: Array.from(new Set([...u.library, ...itemsToBuy.map((g) => g.id)])),
    }));

    setCart([]);
    setLastReceipt(receipt);
    playSound("chest");
    pushToast({
      kind: "success",
      title: "Покупка подтверждена!",
      text: `Игры добавлены в вашу библиотеку (${itemsToBuy.length} шт.).`,
    });
    return { ok: true };
  }

  function saveGame(d: GameDraft) {
    const normalized: GameDraft = {
      ...d,
      price: typeof d.price === "number" && !Number.isNaN(d.price) ? Math.max(0, Math.round(d.price)) : 0,
    };
    if (normalized.id) {
      setGames((prev) => prev.map((g) => (g.id === normalized.id ? { ...g, ...normalized, id: g.id } : g)));
      pushToast({ kind: "success", title: "Игра обновлена", text: normalized.title });
    } else {
      const game: Game = { ...normalized, id: uid(), createdAt: Date.now() };
      setGames((prev) => [game, ...prev]);
      pushToast({ kind: "success", title: "Игра добавлена в каталог", text: normalized.title });
    }
  }

  function deleteGame(id: string) {
    setGames((prev) => prev.filter((g) => g.id !== id));
    setReviews((prev) => prev.filter((r) => r.gameId !== id));
    setBundles((prev) => prev.map((b) => ({ ...b, gameIds: b.gameIds.filter((x) => x !== id) })));
    setCart((prev) => prev.filter((x) => x !== id));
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

  async function sendCode(p: Pending): Promise<Result> {
    const { publicKey, serviceId, templateId } = emailjs;
    if (publicKey && serviceId && templateId) {
      try {
        const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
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
      text: "Ваш код подтверждения —",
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
    playSound("success");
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
    playSound("success");
    pushToast({ kind: "success", title: "С возвращением!", text: `Вы вошли как ${u.nickname}.` });
    return { ok: true };
  }

  function logout() {
    setPlaying([]);
    setSessionId(null);
    setProfileOpen(false);
    pushToast({ kind: "info", title: "Вы вышли из аккаунта", text: "До новых встреч!" });
  }

  async function adminLogin(password: string): Promise<boolean> {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (json?.ok && json.token) {
        setAdminToken(json.token);
        try {
          sessionStorage.setItem(K.adminToken, JSON.stringify(json.token));
        } catch {
          /* ignore */
        }
        playSound("success");
        pushToast({ kind: "success", title: "Доступ открыт", text: "Расширенное управление платформой активировано." });
        return true;
      }
    } catch {
      /* ignore */
    }
    playSound("error");
    return false;
  }

  function adminLogout() {
    setAdminToken("");
    try {
      sessionStorage.removeItem(K.adminToken);
    } catch {
      /* ignore */
    }
  }

  function saveEmailjs(s: EmailJsSettings) {
    setEmailjs({ publicKey: s.publicKey.trim(), serviceId: s.serviceId.trim(), templateId: s.templateId.trim() });
    pushToast({ kind: "success", title: "Настройки почты сохранены", text: "EmailJS будет использован для отправки кодов." });
  }

  function updateUser(fn: (u: User) => User) {
    if (!currentUserId) return;
    setUsers((prev) => prev.map((u) => (u.id === currentUserId ? fn(u) : u)));
  }

  function startPlay(game: Game) {
    if (!game.playUrl) {
      playSound("error");
      pushToast({ kind: "error", title: "Ссылка не задана", text: "Для этой игры ещё не указана ссылка на запуск." });
      return;
    }
    playSound("laser");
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
    pushToast({ kind: "info", title: "Удалено из библиотеки", text: "Игра убрана из вашей коллекции." });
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
    playSound("success");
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
    playSound("success");
    return { ok: true };
  }

  function deleteIdea(id: string) {
    setIdeas((prev) => prev.filter((i) => i.id !== id));
  }

  function sendTicket(senderName: string, senderEmail: string, topic: string, message: string): Result {
    const name = (currentUser?.nickname || senderName).trim();
    const mail = (currentUser?.email || senderEmail).trim();
    const body = message.trim();
    if (name.length < 2) return { ok: false, error: "Укажите ваше имя или никнейм." };
    if (body.length < 5) return { ok: false, error: "Опишите ваш вопрос или проблему подробнее." };
    const ticket: SupportTicket = {
      id: uid(),
      senderName: name,
      senderEmail: mail || "не указана",
      topic: topic || "Общий вопрос",
      message: body,
      status: "open",
      createdAt: Date.now(),
    };
    setTickets((prev) => [ticket, ...prev]);
    playSound("success");
    pushToast({ kind: "success", title: "Обращение отправлено", text: "Ваше сообщение передано в службу поддержки CoreArcade." });
    return { ok: true };
  }

  function replyTicket(id: string, reply: string) {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, reply: reply.trim(), status: "resolved" } : t)),
    );
    pushToast({ kind: "success", title: "Ответ сохранён", text: "Обращение отмечено как решённое." });
  }

  function toggleTicketStatus(id: string) {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === "open" ? "resolved" : "open" } : t)),
    );
  }

  function deleteTicket(id: string) {
    setTickets((prev) => prev.filter((t) => t.id !== id));
  }

  function saveBundle(name: string, gameIds: string[]): Result {
    if (!name.trim()) return { ok: false, error: "Введите название набора." };
    if (gameIds.length < 2) return { ok: false, error: "Выберите минимум две игры." };
    setBundles((prev) => [{ id: uid(), name: name.trim(), gameIds, createdAt: Date.now() }, ...prev]);
    playSound("success");
    pushToast({ kind: "success", title: "Набор создан", text: name.trim() });
    return { ok: true };
  }

  function deleteBundle(id: string) {
    setBundles((prev) => prev.filter((b) => b.id !== id));
  }

  const value: Store = {
    ready,
    games,
    users,
    currentUser,
    reviews,
    ideas,
    bundles,
    tickets,
    emailjs,
    isAdmin,
    adminToken,
    playing,
    toasts,
    unlockedAchievements,
    view,
    setView,
    selectedGameId,
    openGame: setSelectedGameId,
    authMode,
    setAuthMode,
    profileOpen,
    setProfileOpen,
    formGame,
    setFormGame,
    emailSettingsOpen,
    setEmailSettingsOpen,
    adminLoginOpen,
    setAdminLoginOpen,
    supportOpen,
    setSupportOpen,
    cart,
    cartOpen,
    setCartOpen,
    lastReceipt,
    clearReceipt,
    addToCart,
    removeFromCart,
    clearCart,
    checkoutCart,
    settings,
    updateSettings,
    settingsOpen,
    setSettingsOpen,
    searchOpen,
    setSearchOpen,
    newsOpen,
    setNewsOpen,
    news: PLATFORM_NEWS,
    unreadNewsCount,
    markNewsRead,
    presenceStatus,
    arkieJoke: ARKIE_JOKES[jokeIndex] || ARKIE_JOKES[0],
    nextArkieJoke,
    playSound,
    pushToast,
    dismissToast,
    saveGame,
    deleteGame,
    startRegistration,
    resendCode,
    verifyRegistration,
    login,
    logout,
    adminLogin,
    adminLogout,
    saveEmailjs,
    startPlay,
    stopPlay,
    addToLibrary,
    removeFromLibrary,
    resetProgress,
    secondsPlayed,
    getRating,
    addReview,
    deleteReview,
    addIdea,
    deleteIdea,
    sendTicket,
    replyTicket,
    toggleTicketStatus,
    deleteTicket,
    saveBundle,
    deleteBundle,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
