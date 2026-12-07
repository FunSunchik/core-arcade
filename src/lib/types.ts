export type EraId = "pre-wwi" | "wwi" | "revolution" | "interwar" | "wwii" | "coldwar";

export interface Era {
  id: EraId;
  name: string;
  range: string;
  color: string;
  Icon?: string
}

export interface Game {
  id: string;
  title: string;
  studio: string;
  genre: string;
  era: EraId | "";
  year: number;
  version?: string;
  changelog?: string;
  trailerUrl?: string;
  screenshots?: string[];
  description: string;
  playUrl: string;
  downloadUrl: string;
  cover: string;
  isFan: boolean;
  createdAt: number;
}

export interface User {
  id: string;
  nickname: string;
  email: string;
  passHash: string;
  createdAt: number;
  library: string[];
  playtime: Record<string, number>;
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

export type ViewId = "store" | "library" | "timeline" | "bundles" | "feedback";

export interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  check: (ctx: { user: User; games: Game[]; reviews: Review[]; ideas: Idea[]; bundles: Bundle[] }) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_step", icon: "🚀", title: "Первый шаг", desc: "Зарегистрировать аккаунт в CoreArcade", check: () => true },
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
];

export const ERAS: Era[] = [
  { id: "pre-wwi", name: "Эпоха до ПМВ", range: "1905–1914", color: "#38bdf8" },
  { id: "wwi", name: "Первая мировая война", range: "1914–1918", color: "#f59e0b" },
  { id: "revolution", name: "Революции и Гражданская война", range: "1917–1922", color: "#fb7185" },
  { id: "interwar", name: "Межвоенное время", range: "1922–1939", color: "#a78bfa" },
  { id: "wwii", name: "Вторая мировая война", range: "1939–1945", color: "#f97316" },
  { id: "coldwar", name: "Холодная война", range: "1946–1991", color: "#34d399" },
];

export const STUDIOS = ["ХроноШар Games", "GalaxyBall Studio", "Сообщество / Фанаты"];
export const THEMES = ["История", "Космос", "Аркады", "Стратегии"];
export const MIN_REVIEW_SECONDS = 600;

export const GAMES_LIST: Game[] = [];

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
