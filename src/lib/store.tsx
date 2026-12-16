"use client";
import { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback, type ReactNode } from "react";
import { ACHIEVEMENTS, ADVENT_COMPENSATION, ADVENT_REWARDS, DEFAULT_SETTINGS, GAMES_LIST, PLATFORM_NEWS, uid, type AchievementDef, type AppLanguage, type AppSettings, type ArkieCostume, type Bundle, type EmailJsSettings, type Game, type Idea, type MenuBackground, type NewsItem, type PlatformNews, type PlayingSession, type PurchaseReceipt, type Review, type SoundEffect, type Sticker, type SupportTicket, type Toast, type ToastKind, type User, type UserInventory, type UserPresenceStatus, type ViewId } from "./types";
import { play8BitSound } from "./sfx";

function emptyInventory(): UserInventory {
  return { costumes: ["default"], backgrounds: ["default"], stickers: [], equippedCostume: null, equippedBackground: null, placedStickers: [] };
}

function migrateUser(u: User): User {
  return {
    ...u,
    coreCoins: typeof u.coreCoins === "number" ? u.coreCoins : 0,
    inventory: u.inventory ?? emptyInventory(),
    openedAdventDays: Array.isArray(u.openedAdventDays) ? u.openedAdventDays : [],
    manualAchievements: Array.isArray(u.manualAchievements) ? u.manualAchievements : [],
    frames: Array.isArray(u.frames) ? u.frames : ["default"],
    equippedFrame: u.equippedFrame ?? null,
    title: u.title ?? null,
    coreLibrary: Array.isArray(u.coreLibrary) ? u.coreLibrary : [],
    favoriteGameId: u.favoriteGameId ?? null,
  };
}

interface Store {
  ready: boolean; view: ViewId; currentUser: User | null; currentUserId: string | null;
  games: Game[]; reviews: Review[]; ideas: Idea[]; bundles: Bundle[]; news: PlatformNews[];
  tickets: SupportTicket[]; cart: string[]; lastReceipt: PurchaseReceipt | null;
  settings: AppSettings; emailjs: EmailJsSettings; playing: PlayingSession[];
  authMode: "login" | "register" | null; profileOpen: boolean; adminLoginOpen: boolean;
  emailSettingsOpen: boolean; supportOpen: boolean; formGame: "new" | Game | null;
  cartOpen: boolean; settingsOpen: boolean; searchOpen: boolean; newsOpen: boolean;
  isAdmin: boolean; adminToken: string; arkieJoke: string;
  costumes: ArkieCostume[]; backgrounds: MenuBackground[]; stickers: Sticker[];
  adventOpen: boolean; wardrobeOpen: boolean; menuDecorOpen: boolean; framesOpen: boolean;
  arkieMood: string; ambientSoundEnabled: boolean;
  frames: { id: string; name: string; price: number; iconUrl?: string }[];
  unreadNewsCount: number;
  setView: (v: ViewId) => void; openGame: (id: string | null) => void;
  setAuthMode: (m: "login" | "register" | null) => void; setProfileOpen: (v: boolean) => void;
  setAdminLoginOpen: (v: boolean) => void; setEmailSettingsOpen: (v: boolean) => void;
  setSupportOpen: (v: boolean) => void; setFormGame: (v: "new" | Game | null) => void;
  setCartOpen: (v: boolean) => void; setSettingsOpen: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void; setNewsOpen: (v: boolean) => void;
  setAdventOpen: (v: boolean) => void; setWardrobeOpen: (v: boolean) => void;
  setMenuDecorOpen: (v: boolean) => void; setFramesOpen: (v: boolean) => void;
  setArkieMood: (m: string) => void; setAmbientSoundEnabled: (v: boolean) => void;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  startRegistration: (nickname: string, email: string, password: string) => Promise<{ ok: boolean; error?: string; code?: string }>;
  verifyRegistration: (code: string) => { ok: boolean; error?: string };
  resendCode: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => void; adminLogin: (username: string, password: string) => Promise<boolean>;
  adminLogout: () => void; updateUser: (fn: (u: User) => User) => void;
  saveGame: (g: Partial<Game> & { id?: string }) => void; deleteGame: (id: string) => void;
  addToCart: (id: string) => void; removeFromCart: (id: string) => void; clearCart: () => void;
  checkoutCart: () => { ok: boolean; error?: string };
  addReview: (gameId: string, stars: number, text: string) => { ok: boolean; error?: string };
  addIdea: (text: string) => { ok: boolean; error?: string };
  sendTicket: (name: string, email: string, topic: string, message: string) => { ok: boolean; error?: string };
  updateSettings: (s: Partial<AppSettings>) => void; saveEmailjs: (e: EmailJsSettings) => void;
  openAdventDay: (day: number) => { ok: boolean; error?: string };
  saveCostume: (c: ArkieCostume) => void; deleteCostume: (id: string) => void;
  buyCostume: (id: string) => { ok: boolean; error?: string }; equipCostume: (id: string) => void;
  saveBackground: (b: MenuBackground) => void; deleteBackground: (id: string) => void;
  buyBackground: (id: string) => { ok: boolean; error?: string }; equipBackground: (id: string) => void;
  saveSticker: (s: Sticker) => void; deleteSticker: (id: string) => void;
  buySticker: (id: string) => { ok: boolean; error?: string };
  placeSticker: (id: string, x: number, y: number) => void;
  moveSticker: (id: string, x: number, y: number) => void; removeSticker: (id: string) => void;
  addNews: (n: NewsItem) => void; deleteNews: (id: string) => void; markNewsRead: () => void;
  unlockedAchievements: string[]; playSound: (s: SoundEffect) => void;
  toasts: Toast[]; pushToast: (t: Omit<Toast, "id">) => void; dismissToast: (id: string) => void;
  clearReceipt: () => void; presenceStatus: UserPresenceStatus; nextArkieJoke: () => void;
  buyFrame: (id: string, price: number) => { ok: boolean; error?: string };
  setEquippedFrame: (id: string | null) => void; setTitle: (text: string | null) => void;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<ViewId>("store");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [games, setGames] = useState<Game[]>(GAMES_LIST);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [news, setNews] = useState<PlatformNews[]>(PLATFORM_NEWS);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [cart, setCart] = useState<string[]>([]);
  const [lastReceipt, setLastReceipt] = useState<PurchaseReceipt | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [emailjs, setEmailjs] = useState<EmailJsSettings>({ publicKey: "", serviceId: "", templateId: "" });
  const [playing, setPlaying] = useState<PlayingSession[]>([]);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [emailSettingsOpen, setEmailSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [formGame, setFormGame] = useState<"new" | Game | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState("");
  const [arkieJoke, setArkieJoke] = useState("");
  const [costumes, setCostumes] = useState<ArkieCostume[]>([
    { id: "default", name: "Стандартный", price: 0, icon: "🤖" },
    { id: "santa", name: "Санта", price: 120, icon: "🎅" },
    { id: "elf", name: "Эльф", price: 90, icon: "🧝" },
    { id: "snowman", name: "Снеговик", price: 100, icon: "⛄" },
  ]);
  const [backgrounds, setBackgrounds] = useState<MenuBackground[]>([
    { id: "default", name: "Стандартный", price: 0, url: "" },
    { id: "winter_arcade", name: "Зимняя аркада", price: 150, url: "" },
    { id: "neon_cosmos", name: "Неоновый космос", price: 180, url: "" },
  ]);
  const [stickers, setStickers] = useState<Sticker[]>([
    { id: "snowflake", name: "Снежинка", price: 40, url: "❄️" },
    { id: "gift", name: "Подарок", price: 50, url: "🎁" },
    { id: "star", name: "Звезда", price: 45, url: "⭐" },
    { id: "fireworks", name: "Фейерверк", price: 60, url: "🎆" },
  ]);
  const [adventOpen, setAdventOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [menuDecorOpen, setMenuDecorOpen] = useState(false);
  const [framesOpen, setFramesOpen] = useState(false);
  const [arkieMood, setArkieMoodRaw] = useState<string>("happy");
  const arkieMoodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function setArkieMood(m: string) {
    setArkieMoodRaw(m);
    if (arkieMoodTimer.current) clearTimeout(arkieMoodTimer.current);
    arkieMoodTimer.current = setTimeout(() => setArkieMoodRaw("happy"), 4000);
  }
  const [frames, setFrames] = useState<{ id: string; name: string; price: number; iconUrl?: string }[]>([
    { id: "default", name: "Без рамки", price: 0 },
    { id: "bronze", name: "Бронзовая", price: 100, iconUrl: "🥉" },
    { id: "silver", name: "Серебряная", price: 250, iconUrl: "🥈" },
    { id: "gold", name: "Золотая", price: 500, iconUrl: "🥇" },
    { id: "legendary", name: "Легендарная", price: 1000, iconUrl: "💎" },
  ]);
  const [ambientSoundEnabled, setAmbientSoundEnabled] = useState(true);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  function pushToast(t: Omit<Toast, "id">) {
    const id = uid();
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), t.ttl ?? 4000);
  }
  function dismissToast(id: string) { setToasts((prev) => prev.filter((x) => x.id !== id)); }
  function playSound(s: SoundEffect) { if (settings.soundEnabled) play8BitSound(s); }
  function nextArkieJoke() {
    playSound("coin");
    const jokes = ["Я проверил все 64 бита в твоём браузере — ни один не потерялся!", "Почему инди-разработчик не пошёл спать? Он искал баг, который сам же и написал в 3 ночи.", "Нажми на меня ещё раз — заряжу твой FPS на +15% (но это не точно).", "Если долго смотреть на загрузку шейдеров, шейдеры начнут смотреть на тебя.", "Секретный факт: я работаю на чистом электричестве и двух чашках пиксельного кофе.", "Кто сказал, что 8 бит мало? В моё время на 8 битах спасали целые галактики!", "Попробуй нажать Ctrl+K, чтобы открыть гиперпространственный поиск игр!"];
    setArkieJoke(jokes[Math.floor(Math.random() * jokes.length)]);
  }

  function persist(key: string, value: unknown, syncCloud = true, token = "") {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
    if (!syncCloud) return;
    const adminKeys = new Set(["corearcade_games", "corearcade_bundles", "corearcade_emailjs", "corearcade_costumes", "corearcade_backgrounds", "corearcade_stickers", "corearcade_news"]);
    if (adminKeys.has(key) && !token) return;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["x-admin-token"] = token;
    fetch("/api/sync", { method: "POST", headers, body: JSON.stringify({ key, value }) }).catch(() => {});
  }

  function updateUser(fn: (u: User) => User) {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const next = migrateUser(fn(prev));
      persist(`corearcade_user_${next.id}`, next);
      return next;
    });
  }

  async function login(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
    const users: User[] = JSON.parse(localStorage.getItem("corearcade_users") || "[]");
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.passHash === btoa(password));
    if (!user) return { ok: false, error: "Неверная почта или пароль" };
    const migrated = migrateUser(user);
    setCurrentUser(migrated);
    setCurrentUserId(migrated.id);
    persist(`corearcade_current_user_id`, migrated.id);
    setArkieMood("wink");
    pushToast({ kind: "success", title: `Добро пожаловать, ${migrated.nickname}!`, text: "Ты снова в CoreArcade 🎮" });
    playSound("chest");
    return { ok: true };
  }

  const pending = useRef<{ nickname: string; email: string; passHash: string; code: string; createdAt: number } | null>(null);

  async function startRegistration(nickname: string, email: string, password: string): Promise<{ ok: boolean; error?: string; code?: string }> {
    const users: User[] = JSON.parse(localStorage.getItem("corearcade_users") || "[]");
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { ok: false, error: "Эта почта уже зарегистрирована" };
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    pending.current = { nickname, email, passHash: btoa(password), code, createdAt: Date.now() };
    pushToast({ kind: "mail", title: "📧 Код подтверждения", text: `Твой код: ${code} (в демо показан тут)`, code, ttl: 30000 });
    return { ok: true, code };
  }

  function verifyRegistration(code: string): { ok: boolean; error?: string } {
    if (!pending.current) return { ok: false, error: "Сначала начни регистрацию" };
    if (Date.now() - pending.current.createdAt > 600000) { pending.current = null; return { ok: false, error: "Код устарел (10 минут)" }; }
    if (pending.current.code !== code) return { ok: false, error: "Неверный код" };
    const newUser: User = migrateUser({ id: uid(), nickname: pending.current.nickname, email: pending.current.email, passHash: pending.current.passHash, createdAt: Date.now(), library: [], playtime: {}, coreCoins: 0, inventory: emptyInventory(), openedAdventDays: [], manualAchievements: [], frames: ["default"], equippedFrame: null, title: null, coreLibrary: [], favoriteGameId: null } as User);
    const users: User[] = JSON.parse(localStorage.getItem("corearcade_users") || "[]");
    users.push(newUser);
    persist("corearcade_users", users, false);
    setCurrentUser(newUser);
    setCurrentUserId(newUser.id);
    persist(`corearcade_current_user_id`, newUser.id);
    pending.current = null;
    setArkieMood("stars");
    pushToast({ kind: "success", title: `🎉 Привет, ${newUser.nickname}!`, text: "Аккаунт создан. Получи +30 CoreCoins за первый шаг!" });
    playSound("chest");
    return { ok: true };
  }

  async function resendCode(): Promise<{ ok: boolean; error?: string }> {
    if (!pending.current) return { ok: false, error: "Нет активной регистрации" };
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    pending.current = { ...pending.current, code, createdAt: Date.now() };
    pushToast({ kind: "mail", title: "📧 Новый код", text: `Твой код: ${code}`, code, ttl: 30000 });
    return { ok: true };
  }

  function logout() {
    setCurrentUser(null); setCurrentUserId(null);
    localStorage.removeItem("corearcade_current_user_id");
    setCart([]); setPlaying([]);
    setArkieMood("sleep");
    pushToast({ kind: "info", title: "👋 До встречи!", text: "Ты вышел из аккаунта" });
  }

  async function adminLogin(username: string, password: string): Promise<boolean> {
    if ((username === "admin" && password === "2010") || password === (process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "")) {
      setIsAdmin(true); setAdminToken(btoa(password));
      pushToast({ kind: "success", title: "🔐 Режим администратора", text: "Доступ разрешён" });
      playSound("chest");
      return true;
    }
    return false;
  }

  function adminLogout() { setIsAdmin(false); setAdminToken(""); pushToast({ kind: "info", title: "Админка закрыта", text: "До встречи!" }); }

  function saveGame(g: Partial<Game> & { id?: string }) {
    setGames((prev) => {
      if (g.id) {
        const idx = prev.findIndex((x) => x.id === g.id);
        if (idx >= 0) { const next = [...prev]; next[idx] = { ...prev[idx], ...g } as Game; persist("corearcade_games", next, true, adminToken); return next; }
      }
      const newGame: Game = { id: g.id || uid(), title: g.title || "Без названия", studio: g.studio || "Неизвестно", genre: g.genre || "Аркады", year: g.year || new Date().getFullYear(), price: g.price ?? 0, description: g.description || "", playUrl: g.playUrl || "", downloadUrl: g.downloadUrl || "", cover: g.cover || "", isFan: g.isFan || false, createdAt: Date.now(), version: g.version, changelog: g.changelog, trailerUrl: g.trailerUrl, screenshots: g.screenshots, banner: g.banner, systemRequirements: g.systemRequirements, languages: g.languages } as Game;
      const next = [...prev, newGame];
      persist("corearcade_games", next, true, adminToken);
      return next;
    });
  }

  function deleteGame(id: string) {
    setGames((prev) => { const next = prev.filter((g) => g.id !== id); persist("corearcade_games", next, true, adminToken); return next; });
  }

  function addToCart(id: string) { setCart((prev) => (prev.includes(id) ? prev : [...prev, id])); playSound("coin"); }
  function removeFromCart(id: string) { setCart((prev) => prev.filter((x) => x !== id)); }
  function clearCart() { setCart([]); }

  function checkoutCart(): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    if (cart.length === 0) return { ok: false, error: "Корзина пуста" };
    const cartGames = cart.map((id) => games.find((g) => g.id === id)).filter((g): g is Game => Boolean(g));
    const total = cartGames.reduce((sum, g) => sum + (g.price || 0), 0);
    const receipt: PurchaseReceipt = { id: uid(), items: cartGames.map((g) => ({ gameId: g.id, title: g.title, price: g.price || 0 })), total, createdAt: Date.now() };
    updateUser((u) => ({ ...u, library: Array.from(new Set([...u.library, ...cart.map((id) => id)])) }));
    setLastReceipt(receipt); setCart([]);
    setArkieMood("stars");
    pushToast({ kind: "success", title: "🎉 Покупка оформлена!", text: `${cartGames.length} игр добавлено в библиотеку` });
    playSound("chest");
    return { ok: true };
  }

  function clearReceipt() { setLastReceipt(null); }

  function addReview(gameId: string, stars: number, text: string): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    if (!text.trim()) return { ok: false, error: "Напиши текст отзыва" };
    if (stars < 1 || stars > 5) return { ok: false, error: "Оценка от 1 до 5" };
    if (reviews.find((r) => r.gameId === gameId && r.userId === currentUser.id)) return { ok: false, error: "Ты уже оставлял отзыв на эту игру" };
    const review: Review = { id: uid(), gameId, userId: currentUser.id, nickname: currentUser.nickname, stars, text: text.trim(), createdAt: Date.now() };
    setReviews((prev) => { const next = [...prev, review]; persist("corearcade_reviews", next); return next; });
    pushToast({ kind: "success", title: "✍️ Отзыв опубликован", text: "Спасибо за мнение!" });
    playSound("coin");
    return { ok: true };
  }

  function addIdea(text: string): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    if (!text.trim()) return { ok: false, error: "Напиши идею" };
    const idea: Idea = { id: uid(), userId: currentUser.id, nickname: currentUser.nickname, text: text.trim(), createdAt: Date.now() };
    setIdeas((prev) => { const next = [...prev, idea]; persist("corearcade_ideas", next); return next; });
    pushToast({ kind: "success", title: "💡 Идея отправлена", text: "Спасибо за предложение!" });
    playSound("coin");
    return { ok: true };
  }

  function sendTicket(name: string, email: string, topic: string, message: string): { ok: boolean; error?: string } {
    if (!message.trim()) return { ok: false, error: "Напиши сообщение" };
    const ticket: SupportTicket = { id: uid(), senderName: name || currentUser?.nickname || "Аноним", senderEmail: email || currentUser?.email || "", topic, message: message.trim(), status: "open", createdAt: Date.now() };
    setTickets((prev) => { const next = [...prev, ticket]; persist("corearcade_tickets", next); return next; });
    pushToast({ kind: "success", title: "📩 Обращение отправлено", text: "Мы ответим в ближайшее время" });
    playSound("coin");
    return { ok: true };
  }

  function updateSettings(s: Partial<AppSettings>) {
    setSettings((prev) => { const next = { ...prev, ...s }; persist("corearcade_settings", next, false); return next; });
  }

  function saveEmailjs(e: EmailJsSettings) { setEmailjs(e); persist("corearcade_emailjs", e, true, adminToken); }
  /* ── Адвент ── */
  function openAdventDay(day: number): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    if (day < 15 || day > 31) return { ok: false, error: "День вне диапазона" };
    const now = new Date();
    if (now.getMonth() !== 11) return { ok: false, error: "Адвент доступен только в декабре" };
    if (now.getDate() < day) return { ok: false, error: "Этот день ещё не наступил" };
    if (currentUser.openedAdventDays.includes(day)) return { ok: false, error: "Уже открыто" };
    const reward = ADVENT_REWARDS[day];
    if (!reward) return { ok: false, error: "Награда не найдена" };
    let coinsBonus = reward.amount || 0;
    const itemsMsg: string[] = [];
    if (reward.type === "costume" && reward.itemId) {
      const costume = costumes.find((c) => c.id === reward.itemId);
      if (costume) {
        updateUser((u) => ({
          ...u,
          inventory: { ...u.inventory, costumes: Array.from(new Set([...u.inventory.costumes, reward.itemId!])) },
          openedAdventDays: [...u.openedAdventDays, day],
          coreCoins: u.coreCoins + coinsBonus,
        }));
        itemsMsg.push(`костюм «${costume.name}»`);
      } else {
        coinsBonus += ADVENT_COMPENSATION.costume;
        updateUser((u) => ({ ...u, openedAdventDays: [...u.openedAdventDays, day], coreCoins: u.coreCoins + coinsBonus }));
        itemsMsg.push(`компенсация ${ADVENT_COMPENSATION.costume} 🪙`);
      }
    } else if (reward.type === "background" && reward.itemId) {
      const bg = backgrounds.find((b) => b.id === reward.itemId);
      if (bg) {
        updateUser((u) => ({
          ...u,
          inventory: { ...u.inventory, backgrounds: Array.from(new Set([...u.inventory.backgrounds, reward.itemId!])) },
          openedAdventDays: [...u.openedAdventDays, day],
          coreCoins: u.coreCoins + coinsBonus,
        }));
        itemsMsg.push(`фон «${bg.name}»`);
      } else {
        coinsBonus += ADVENT_COMPENSATION.background;
        updateUser((u) => ({ ...u, openedAdventDays: [...u.openedAdventDays, day], coreCoins: u.coreCoins + coinsBonus }));
      }
    } else if (reward.type === "sticker" && reward.itemId) {
      const st = stickers.find((s) => s.id === reward.itemId);
      if (st) {
        updateUser((u) => ({
          ...u,
          inventory: { ...u.inventory, stickers: Array.from(new Set([...u.inventory.stickers, reward.itemId!])) },
          openedAdventDays: [...u.openedAdventDays, day],
          coreCoins: u.coreCoins + coinsBonus,
        }));
        itemsMsg.push(`стикер «${st.name}»`);
      } else {
        coinsBonus += ADVENT_COMPENSATION.sticker;
        updateUser((u) => ({ ...u, openedAdventDays: [...u.openedAdventDays, day], coreCoins: u.coreCoins + coinsBonus }));
      }
    } else {
      updateUser((u) => ({ ...u, openedAdventDays: [...u.openedAdventDays, day], coreCoins: u.coreCoins + coinsBonus }));
    }
    if (reward.bonusItemType && reward.bonusItemId) {
      const bonusSt = stickers.find((s) => s.id === reward.bonusItemId);
      if (bonusSt) {
        updateUser((u) => ({
          ...u,
          inventory: { ...u.inventory, stickers: Array.from(new Set([...u.inventory.stickers, reward.bonusItemId!])) },
        }));
        itemsMsg.push(`бонус: стикер «${bonusSt.name}»`);
      }
    }
    if (reward.bonusCoins) {
      updateUser((u) => ({ ...u, coreCoins: u.coreCoins + (reward.bonusCoins || 0) }));
      coinsBonus += reward.bonusCoins;
    }
    setArkieMood("wink");
    pushToast({
      kind: "success",
      title: `🎄 ${day} декабря открыто!`,
      text: `+${coinsBonus} 🪙${itemsMsg.length ? " · " + itemsMsg.join(", ") : ""}`,
      ttl: 6000,
    });
    playSound("chest");
    return { ok: true };
  }

  /* ── Каталог v4.0 ── */
  function saveCostume(c: ArkieCostume) {
    setCostumes((prev) => {
      const idx = prev.findIndex((x) => x.id === c.id);
      const next = idx >= 0 ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c];
      persist("corearcade_costumes", next, true, adminToken);
      return next;
    });
  }
  function deleteCostume(id: string) {
    if (id === "default") return;
    setCostumes((prev) => {
      const next = prev.filter((c) => c.id !== id);
      persist("corearcade_costumes", next, true, adminToken);
      return next;
    });
  }
  function buyCostume(id: string): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    const c = costumes.find((x) => x.id === id);
    if (!c) return { ok: false, error: "Костюм не найден" };
    if (currentUser.inventory.costumes.includes(id)) return { ok: false, error: "Уже куплен" };
    if (currentUser.coreCoins < c.price) return { ok: false, error: `Не хватает ${c.price - currentUser.coreCoins} 🪙` };
    updateUser((u) => ({
      ...u,
      coreCoins: u.coreCoins - c.price,
      inventory: { ...u.inventory, costumes: [...u.inventory.costumes, id] },
    }));
    setArkieMood("stars");
    pushToast({ kind: "success", title: `👕 Куплен: ${c.name}`, text: "Теперь в гардеробе" });
    playSound("chest");
    return { ok: true };
  }
  function equipCostume(id: string) {
    updateUser((u) => ({ ...u, inventory: { ...u.inventory, equippedCostume: id } }));
    playSound("click");
  }

  function saveBackground(b: MenuBackground) {
    setBackgrounds((prev) => {
      const idx = prev.findIndex((x) => x.id === b.id);
      const next = idx >= 0 ? prev.map((x) => (x.id === b.id ? b : x)) : [...prev, b];
      persist("corearcade_backgrounds", next, true, adminToken);
      return next;
    });
  }
  function deleteBackground(id: string) {
    if (id === "default") return;
    setBackgrounds((prev) => {
      const next = prev.filter((b) => b.id !== id);
      persist("corearcade_backgrounds", next, true, adminToken);
      return next;
    });
  }
  function buyBackground(id: string): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    const b = backgrounds.find((x) => x.id === id);
    if (!b) return { ok: false, error: "Фон не найден" };
    if (currentUser.inventory.backgrounds.includes(id)) return { ok: false, error: "Уже куплен" };
    if (currentUser.coreCoins < b.price) return { ok: false, error: `Не хватает ${b.price - currentUser.coreCoins} 🪙` };
    updateUser((u) => ({
      ...u,
      coreCoins: u.coreCoins - b.price,
      inventory: { ...u.inventory, backgrounds: [...u.inventory.backgrounds, id] },
    }));
    setArkieMood("stars");
    pushToast({ kind: "success", title: `🎨 Куплен: ${b.name}`, text: "Примени в оформлении меню" });
    playSound("chest");
    return { ok: true };
  }
  function equipBackground(id: string) {
    updateUser((u) => ({ ...u, inventory: { ...u.inventory, equippedBackground: id } }));
    playSound("click");
  }

  function saveSticker(s: Sticker) {
    setStickers((prev) => {
      const idx = prev.findIndex((x) => x.id === s.id);
      const next = idx >= 0 ? prev.map((x) => (x.id === s.id ? s : x)) : [...prev, s];
      persist("corearcade_stickers", next, true, adminToken);
      return next;
    });
  }
  function deleteSticker(id: string) {
    setStickers((prev) => {
      const next = prev.filter((s) => s.id !== id);
      persist("corearcade_stickers", next, true, adminToken);
      return next;
    });
  }
  function buySticker(id: string): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    const s = stickers.find((x) => x.id === id);
    if (!s) return { ok: false, error: "Стикер не найден" };
    if (currentUser.inventory.stickers.includes(id)) return { ok: false, error: "Уже куплен" };
    if (currentUser.coreCoins < s.price) return { ok: false, error: `Не хватает ${s.price - currentUser.coreCoins} 🪙` };
    updateUser((u) => ({
      ...u,
      coreCoins: u.coreCoins - s.price,
      inventory: { ...u.inventory, stickers: [...u.inventory.stickers, id] },
    }));
    setArkieMood("stars");
    pushToast({ kind: "success", title: `🏷️ Куплен: ${s.name}`, text: "Размести в оформлении меню" });
    playSound("chest");
    return { ok: true };
  }
  function placeSticker(id: string, x: number, y: number) {
    updateUser((u) => {
      if (u.inventory.placedStickers.some((p) => p.stickerId === id)) return u;
      return { ...u, inventory: { ...u.inventory, placedStickers: [...u.inventory.placedStickers, { stickerId: id, x, y }] } };
    });
  }
  function moveSticker(id: string, x: number, y: number) {
    updateUser((u) => ({
      ...u,
      inventory: {
        ...u.inventory,
        placedStickers: u.inventory.placedStickers.map((p) => (p.stickerId === id ? { ...p, x, y } : p)),
      },
    }));
  }
  function removeSticker(id: string) {
    updateUser((u) => ({
      ...u,
      inventory: { ...u.inventory, placedStickers: u.inventory.placedStickers.filter((p) => p.stickerId !== id) },
    }));
  }

  /* ── Новости ── */
  function addNews(n: NewsItem) {
    setNews((prev) => {
      const custom: PlatformNews = { id: n.id, badge: n.badge, date: n.date, title: n.title, text: n.text };
      const next = [custom, ...prev];
      persist("corearcade_news", next, true, adminToken);
      return next;
    });
  }
  function deleteNews(id: string) {
    setNews((prev) => {
      const next = prev.filter((n) => n.id !== id);
      persist("corearcade_news", next, true, adminToken);
      return next;
    });
  }
  function markNewsRead() {
    localStorage.setItem("corearcade_news_read", Date.now().toString());
  }
  const unreadNewsCount = useMemo(() => {
    const lastRead = Number(typeof window !== "undefined" ? localStorage.getItem("corearcade_news_read") || "0" : "0");
    return news.filter((n) => {
      const d = new Date(n.date).getTime();
      return !isNaN(d) && d > lastRead;
    }).length;
  }, [news]);

  /* ── Достижения ── */
  const unlockedAchievements = useMemo(() => {
    if (!currentUser) return [];
    return ACHIEVEMENTS.filter((a) => {
      if (currentUser.manualAchievements?.includes(a.id)) return true;
      try {
        return a.check({ user: currentUser, games, reviews, ideas, bundles });
      } catch {
        return false;
      }
    }).map((a) => a.id);
  }, [currentUser, games, reviews, ideas, bundles]);

  const prevAchievementsRef = useRef<string[]>([]);
  useEffect(() => {
    if (!currentUserId) {
      prevAchievementsRef.current = unlockedAchievements;
      return;
    }
    const prev = new Set(prevAchievementsRef.current);
    const fresh = unlockedAchievements.filter((id) => !prev.has(id));
    if (fresh.length > 0 && prev.size > 0) {
      const bonus = fresh.length * 30;
      updateUser((u) => ({ ...u, coreCoins: u.coreCoins + bonus }));
      const titles = fresh.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title).filter(Boolean).join(", ");
      pushToast({ kind: "success", title: `🏆 +${bonus} CoreCoins`, text: `Новое достижение: ${titles}`, ttl: 6000 });
      setArkieMood("cool");
      playSound("chest");
    }
    prevAchievementsRef.current = unlockedAchievements;
  }, [unlockedAchievements.join("|"), currentUserId]);

  /* ── Konami Code (фича 8) ── */
  const konamiSequence = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  const konamiIndexRef = useRef(0);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) return;
      const expected = konamiSequence[konamiIndexRef.current];
      const pressed = e.key.toLowerCase();
      if (pressed === expected || e.key === expected) {
        konamiIndexRef.current++;
        if (konamiIndexRef.current === konamiSequence.length) {
          konamiIndexRef.current = 0;
          if (currentUserId) {
            const alreadyUnlocked = unlockedAchievements.includes("konami_master");
            if (!alreadyUnlocked) {
              updateUser((u) => ({
                ...u,
                coreCoins: u.coreCoins + 100,
                manualAchievements: [...(u.manualAchievements || []), "konami_master"],
              }));
              pushToast({ kind: "success", title: "🎮 Секретный код Konami!", text: "+100 CoreCoins и достижение «Знаток Konami»", ttl: 8000 });
              setArkieMood("cool");
              playSound("chest");
            } else {
              updateUser((u) => ({ ...u, coreCoins: u.coreCoins + 100 }));
              pushToast({ kind: "info", title: "🎮 Konami Code", text: "Уже получал! Но вот бонус: +100 🪙" });
              playSound("coin");
            }
          } else {
            pushToast({ kind: "info", title: "🎮 Konami Code", text: "Войди в аккаунт, чтобы получить награду" });
          }
        }
      } else {
        konamiIndexRef.current = 0;
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentUserId, unlockedAchievements]);

  /* ── Звуки окружения (фича 15) ── */
  useEffect(() => {
    if (!ambientSoundEnabled) {
      if (ambientAudioRef.current) {
        ambientAudioRef.current.pause();
        ambientAudioRef.current = null;
      }
      return;
    }
    // Заглушка: в будущем здесь будут реальные audio-файлы
    // const sound = settings.snowEnabled ? AMBIENT_SOUNDS.wind : settings.sakuraEnabled ? AMBIENT_SOUNDS.birds : null;
  }, [settings.snowEnabled, settings.sakuraEnabled, ambientSoundEnabled]);

  /* ── Рамки (фича 13) ── */
  function buyFrame(id: string, price: number): { ok: boolean; error?: string } {
    if (!currentUser) return { ok: false, error: "Войди в аккаунт" };
    const f = frames.find((x) => x.id === id);
    if (!f) return { ok: false, error: "Рамка не найдена" };
    if (currentUser.frames?.includes(id)) return { ok: false, error: "Уже куплена" };
    if (currentUser.coreCoins < price) return { ok: false, error: `Не хватает ${price - currentUser.coreCoins} 🪙` };
    updateUser((u) => ({ ...u, coreCoins: u.coreCoins - price, frames: [...(u.frames || []), id] }));
    setArkieMood("stars");
    pushToast({ kind: "success", title: `🖼️ Куплена: ${f.name}`, text: "Теперь в коллекции рамок" });
    playSound("chest");
    return { ok: true };
  }
  function setEquippedFrame(id: string | null) {
    updateUser((u) => ({ ...u, equippedFrame: id }));
    playSound("click");
  }
  function setTitle(text: string | null) {
    updateUser((u) => ({ ...u, title: text }));
    playSound("click");
  }

  /* ── Присутствие ── */
  const presenceStatus: UserPresenceStatus = playing.length > 0 ? "playing" : "online";

 /* ── Загрузка данных ── */
useEffect(() => {
  const load = async () => {
    try {
      const res = await fetch("/api/sync");
      if (res.ok) {
        const { data } = await res.json();
        if (data.corearcade_games && Array.isArray(data.corearcade_games)) setGames(data.corearcade_games);
        if (data.corearcade_reviews && Array.isArray(data.corearcade_reviews)) setReviews(data.corearcade_reviews);
        if (data.corearcade_ideas && Array.isArray(data.corearcade_ideas)) setIdeas(data.corearcade_ideas);
        if (data.corearcade_bundles && Array.isArray(data.corearcade_bundles)) setBundles(data.corearcade_bundles);
        if (data.corearcade_news && Array.isArray(data.corearcade_news)) setNews(data.corearcade_news);
        if (data.corearcade_tickets && Array.isArray(data.corearcade_tickets)) setTickets(data.corearcade_tickets);
        if (data.corearcade_emailjs && typeof data.corearcade_emailjs === "object") setEmailjs(data.corearcade_emailjs);
        if (data.corearcade_costumes && Array.isArray(data.corearcade_costumes)) setCostumes(data.corearcade_costumes);
        if (data.corearcade_backgrounds && Array.isArray(data.corearcade_backgrounds)) setBackgrounds(data.corearcade_backgrounds);
        if (data.corearcade_stickers && Array.isArray(data.corearcade_stickers)) setStickers(data.corearcade_stickers);
      }
    } catch { /* ignore */ }
    const savedUserId = localStorage.getItem("corearcade_current_user_id");
    const savedSettings = localStorage.getItem("corearcade_settings");
    if (savedSettings) {
      try { setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) }); } catch { /* ignore */ }
    }
    if (savedUserId) {
      const users: User[] = JSON.parse(localStorage.getItem("corearcade_users") || "[]");
      const user = users.find((u) => u.id === savedUserId);
      if (user) { setCurrentUser(migrateUser(user)); setCurrentUserId(user.id); }
    }
    setReady(true);
  };
  load();
}, []);
  /* ── Горячие клавиши ── */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  /* ── Значение контекста ── */
  const value: Store = {
    ready, view, currentUser, currentUserId, games, reviews, ideas, bundles, news, tickets, cart, lastReceipt, settings, emailjs, playing,
    authMode, profileOpen, adminLoginOpen, emailSettingsOpen, supportOpen, formGame, cartOpen, settingsOpen, searchOpen, newsOpen,
    isAdmin, adminToken, arkieJoke, costumes, backgrounds, stickers,
    adventOpen, wardrobeOpen, menuDecorOpen, framesOpen,
    arkieMood, ambientSoundEnabled, frames, unreadNewsCount,
    setView, openGame: (id) => { if (id) setPlaying([{ gameId: id, since: Date.now() }]); else setPlaying([]); },
    setAuthMode, setProfileOpen, setAdminLoginOpen, setEmailSettingsOpen, setSupportOpen, setFormGame, setCartOpen, setSettingsOpen, setSearchOpen, setNewsOpen,
    setAdventOpen, setWardrobeOpen, setMenuDecorOpen, setFramesOpen, setArkieMood, setAmbientSoundEnabled,
    login, startRegistration, verifyRegistration, resendCode, logout, adminLogin, adminLogout,
    updateUser, saveGame, deleteGame, addToCart, removeFromCart, clearCart, checkoutCart,
    addReview, addIdea, sendTicket, updateSettings, saveEmailjs, openAdventDay,
    saveCostume, deleteCostume, buyCostume, equipCostume,
    saveBackground, deleteBackground, buyBackground, equipBackground,
    saveSticker, deleteSticker, buySticker, placeSticker, moveSticker, removeSticker,
    addNews, deleteNews, markNewsRead, unlockedAchievements, playSound, toasts, pushToast, dismissToast, clearReceipt,
    presenceStatus, nextArkieJoke,
    buyFrame, setEquippedFrame, setTitle,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

const StoreContext = createContext<Store | null>(null);
export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
