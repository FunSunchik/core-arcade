export type AppLanguage = "ru" | "en";

export interface SystemRequirements {
  os: string;
  processor: string;
  memory: string;
  graphics: string;
  storage: string;
}

export interface GameLanguageSupport {
  language: string;
  interface: boolean;
  audio: boolean;
  subtitles: boolean;
}

export const SUPPORTED_LANGUAGES: { code: string; ru: string; en: string; flag: string }[] = [
  { code: "ru", ru: "Русский", en: "Russian", flag: "🇷🇺" },
  { code: "en", ru: "English", en: "English", flag: "🇬🇧" },
  { code: "ja", ru: "Японский", en: "Japanese", flag: "🇯🇵" },
  { code: "zh", ru: "Китайский", en: "Chinese", flag: "🇨🇳" },
  { code: "de", ru: "Немецкий", en: "German", flag: "🇩🇪" },
  { code: "fr", ru: "Французский", en: "French", flag: "🇫🇷" },
  { code: "es", ru: "Испанский", en: "Spanish", flag: "🇪🇸" },
];

export interface Game {
  id: string;
  title: string;
  studio: string;
  genre: string;
  year: number;
  price: number;
  version?: string;
  changelog?: string;
  trailerUrl?: string;
  screenshots?: string[];
  description: string;
  playUrl: string;
  downloadUrl: string;
  cover: string;
  banner?: string;
  isFan: boolean;
  systemRequirements?: SystemRequirements;
  languages?: GameLanguageSupport[];
  createdAt: number;
}

/* ──────────────────────────────────────────────────────────────────────────
   v4.0 — CoreCoins, инвентарь, адвент-календарь
   ────────────────────────────────────────────────────────────────────────── */
export interface UserInventory {
  costumes: string[];
  backgrounds: string[];
  stickers: string[];
  equippedCostume: string | null;
  equippedBackground: string | null;
  placedStickers: { stickerId: string; x: number; y: number }[];
}

export interface User {
  id: string;
  nickname: string;
  email: string;
  passHash: string;
  createdAt: number;
  library: string[];
  playtime: Record<string, number>;
  // v4.0
  coreCoins: number;
  inventory: UserInventory;
  openedAdventDays: number[];
  // v5.0 — вручную разблокированные достижения (для Konami и других секретов)
  manualAchievements: string[];
}

export interface Review {
  id: string;
  gameId: string;
  userId: string;
  nickname: string;
  stars: number;
  text: string;
  createdAt: number;
}

export interface Idea {
  id: string;
  userId: string;
  nickname: string;
  text: string;
  createdAt: number;
}

export interface SupportTicket {
  id: string;
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
  status: "open" | "resolved";
  reply?: string;
  createdAt: number;
}

export interface Bundle {
  id: string;
  name: string;
  gameIds: string[];
  createdAt: number;
}

export interface PurchaseReceipt {
  id: string;
  items: { gameId: string; title: string; price: number }[];
  total: number;
  createdAt: number;
}

export interface AppSettings {
  country: string;
  region: string;
  language: AppLanguage;
  soundEnabled: boolean;
  pixelButtons: boolean;
  snowEnabled: boolean;
}

export interface PlatformNews {
  id: string;
  title: string;
  text: string;
  date: string;
  badge: string;
}

/* ──────────────────────────────────────────────────────────────────────────
   v4.0 — каталоги товаров (управляются через админку, хранятся в kv_store)
   ────────────────────────────────────────────────────────────────────────── */
export interface ArkieCostume {
  id: string;
  name: string;
  price: number; // в CoreCoins
  icon: string; // эмодзи или короткая подпись
  imageUrl?: string; // опциональная картинка-превью
}

export interface MenuBackground {
  id: string;
  name: string;
  price: number;
  url: string; // dataURL или внешний URL
}

export interface Sticker {
  id: string;
  name: string;
  price: number;
  url: string;
}

export interface NewsItem {
  id: string;
  title: string;
  text: string;
  imageUrl: string;
  date: string;
  badge: string;
}

export type UserPresenceStatus = "online" | "playing" | "sleep";
export type SoundEffect = "click" | "coin" | "jump" | "laser" | "chest" | "success" | "error";

export interface EmailJsSettings {
  publicKey: string;
  serviceId: string;
  templateId: string;
}

export interface PlayingSession {
  gameId: string;
  since: number;
}

export type ToastKind = "info" | "success" | "error" | "mail";
export interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  text: string;
  code?: string;
}

export type ViewId = "store" | "library" | "bundles" | "feedback";

export interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  check: (ctx: { user: User; games: Game[]; reviews: Review[]; ideas: Idea[]; bundles: Bundle[] }) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_step", icon: "🌟", title: "Первый шаг", desc: "Зарегистрировать аккаунт в CoreArcade", check: () => true },
  { id: "collector_1", icon: "🎮", title: "Первая игра", desc: "Добавить 1 игру в свою библиотеку", check: ({ user }) => user.library.length >= 1 },
  { id: "collector_3", icon: "📚", title: "Коллекционер", desc: "Собрать 3 игры в библиотеке", check: ({ user }) => user.library.length >= 3 },
  { id: "collector_5", icon: "🏆", title: "Игровой магнат", desc: "Собрать 5 и больше игр в библиотеке", check: ({ user }) => user.library.length >= 5 },
  { id: "starter", icon: "▶️", title: "В деле!", desc: "Запустить любую игру хотя бы один раз", check: ({ user }) => Object.values(user.playtime).some((s) => s > 0) },
  { id: "time_10", icon: "⏱️", title: "Разминка", desc: "Наиграть 10 минут суммарно во всех играх", check: ({ user }) => Object.values(user.playtime).reduce((a, b) => a + b, 0) >= 600 },
  { id: "time_30", icon: "🔥", title: "Погружение", desc: "Провести в играх 30 минут", check: ({ user }) => Object.values(user.playtime).reduce((a, b) => a + b, 0) >= 1800 },
  { id: "time_60", icon: "⚡", title: "Часовой марафон", desc: "Наиграть 1 час (60 минут) на платформе", check: ({ user }) => Object.values(user.playtime).reduce((a, b) => a + b, 0) >= 3600 },
  { id: "time_180", icon: "👑", title: "Легенда CoreArcade", desc: "Провести в играх 3 часа (180 минут)", check: ({ user }) => Object.values(user.playtime).reduce((a, b) => a + b, 0) >= 10800 },
  { id: "critic_1", icon: "✍️", title: "Честный критик", desc: "Оставить свой первый отзыв об игре", check: ({ user, reviews }) => reviews.some((r) => r.userId === user.id) },
  { id: "critic_3", icon: "🌟", title: "Эксперт мнений", desc: "Написать 3 отзыва к разным играм", check: ({ user, reviews }) => reviews.filter((r) => r.userId === user.id).length >= 3 },
  { id: "five_star", icon: "💎", title: "Высший балл", desc: "Поставить игре оценку 5 звёзд", check: ({ user, reviews }) => reviews.some((r) => r.userId === user.id && r.stars === 5) },
  { id: "idea_maker", icon: "💡", title: "Генератор идей", desc: "Предложить идею для улучшения платформы", check: ({ user, ideas }) => ideas.some((i) => i.userId === user.id) },
  { id: "genre_explorer", icon: "🧭", title: "Исследователь жанров", desc: "Сыграть в игры 2 разных жанров", check: ({ user, games }) => new Set(games.filter((g) => (user.playtime[g.id] || 0) > 0).map((g) => g.genre)).size >= 2 },
  { id: "fan_supporter", icon: "💜", title: "Фанат сообщества", desc: "Запустить или добавить фанатскую игру", check: ({ user, games }) => games.some((g) => g.isFan && (user.library.includes(g.id) || (user.playtime[g.id] || 0) > 0)) },
  { id: "konami_master", icon: "🎮", title: "Знаток Konami", desc: "Ввести секретный код Konami: ↑↑↓↓←→←→BA", check: () => false },
];
export const STUDIOS = ["CoreArcade Studio", "GalaxyBall Studio", "Сообщество / Фанаты"];
export const GENRES = ["Аркады", "Экшен", "Приключения", "Космос", "Стратегии", "Головоломки"];
export const MIN_REVIEW_SECONDS = 600;
export const GAMES_LIST: Game[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  country: "Россия",
  region: "Москва / Европа",
  language: "ru",
  soundEnabled: true,
  pixelButtons: true,
  snowEnabled: true,
};

export const ARKIE_JOKES: string[] = [
  "Почему геймеры не боятся сквозняков? Потому что они умеют закрывать все окна комбинацией Alt + F4!",
  "Я спросил у босса последнего уровня, как дела. Он ответил: «У меня всё по фазам!»",
  "Самая сложная миссия в любой игре — лечь спать вовремя перед школой или работой.",
  "Если в игре долго не попадаются враги, но вдруг на земле лежат аптечки и патроны — пора сохраняться!",
  "Настоящий спидраннер даже чай заваривает за 14.2 секунды без использования багов.",
  "Почему пиксельный герой всегда в хорошем настроении? Потому что у него жизнь состоит из сплошных кубиков счастья!",
  "Мой любимый жанр спорта — перепрыгивать через лаву, когда до чекпоинта остался один пиксель.",
  "Совет от Арки: если уровень не проходится с десятого раза, сделай перерыв на вкусный бутерброд — это +50 к реакции!",
];

export const PLATFORM_NEWS: PlatformNews[] = [
  {
    id: "v3-reboot",
    badge: "v3.0",
    date: "Декабрь",
    title: "Большая перезагрузка CoreArcade v3.0!",
    text: "Добавлены корзина и чеки покупок, вертикальные постеры игр, 8-bit звуки кликов, статусы игроков, быстрый поиск Ctrl+K и настройки.",
  },
  {
    id: "winter-teaser",
    badge: "v4.0",
    date: "15 декабря",
    title: "🎄 Зимний фестиваль и Адвент-календарь!",
    text: "Снег, валюта CoreCoins, гардероб костюмов для Арки, стикеры, фоны меню и ежедневные подарки с 15 по 31 декабря!",
  },
  {
    id: "launchers-soon",
    badge: "Лаунчер",
    date: "В разработке",
    title: "Приложения для Windows (.exe) и Android (.apk)",
    text: "Скоро вы сможете скачать нативный клиент CoreArcade на компьютер и телефон с облачными сохранениями.",
  },
];

/* ──────────────────────────────────────────────────────────────────────────
   v4.0 — Адвент-календарь: награды за каждый день 15..31 декабря.
   Тип награды: "coins" | "costume" | "background" | "sticker"
   Если costume/background/sticker не найден в каталоге — выдаются монеты-компенсация.
   ────────────────────────────────────────────────────────────────────────── */
export type AdventRewardType = "coins" | "costume" | "background" | "sticker";
export interface AdventReward {
  type: AdventRewardType;
  amount?: number; // для coins
  itemId?: string; // id костюма/фона/стикера
  bonusCoins?: number; // доп. монеты (например, 150 + sticker "star")
  bonusItemId?: string;
  bonusItemType?: Exclude<AdventRewardType, "coins">;
}

export const ADVENT_REWARDS: Record<number, AdventReward> = {
  15: { type: "coins", amount: 50, bonusItemType: "sticker", bonusItemId: "snowflake", bonusCoins: 0 },
  16: { type: "coins", amount: 30 },
  17: { type: "coins", amount: 40 },
  18: { type: "costume", itemId: "elf" },
  19: { type: "coins", amount: 50 },
  20: { type: "background", itemId: "winter_arcade" },
  21: { type: "coins", amount: 75 },
  22: { type: "sticker", itemId: "gift" },
  23: { type: "coins", amount: 60 },
  24: { type: "costume", itemId: "snowman" },
  25: { type: "coins", amount: 150, bonusItemType: "sticker", bonusItemId: "star" },
  26: { type: "coins", amount: 50 },
  27: { type: "coins", amount: 60 },
  28: { type: "background", itemId: "neon_cosmos" },
  29: { type: "coins", amount: 80 },
  30: { type: "costume", itemId: "santa" },
  31: { type: "coins", amount: 200, bonusItemType: "sticker", bonusItemId: "fireworks" },
};

// Компенсация в монетах, если товара нет в каталоге
export const ADVENT_COMPENSATION: Record<Exclude<AdventRewardType, "coins">, number> = {
  costume: 60,
  background: 80,
  sticker: 40,
};

export function formatPrice(price?: number, language: AppLanguage = "ru"): string {
  const val = typeof price === "number" && !Number.isNaN(price) ? Math.max(0, Math.round(price)) : 0;
  if (val === 0) return language === "en" ? "Free" : "Бесплатно";
  return `${val} ₽`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function formatMinutes(seconds: number): string {
  return (seconds / 60).toFixed(1).replace(".0", "");
}