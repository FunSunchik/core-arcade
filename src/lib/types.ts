export type EraId = "ancient" | "medieval" | "xix" | "xx" | "xxi";

export interface Game {
  id: string;
  title: string;
  studio: string;
  genre: string;
  era: EraId | "";
  year: number;
  description: string;
  playUrl: string;
  downloadUrl: string;
  isFan: boolean;
  cover: string;
  createdAt: number;
}

export interface User {
  id: string;
  nickname: string;
  email: string;
  passHash: string;
  createdAt: number;
  library: string[];
  /** секунд, проведённых в каждой игре */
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

export type ToastKind = "mail" | "info" | "success" | "error";

export interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  text: string;
  code?: string;
}

export type ViewId = "store" | "library" | "timeline" | "bundles" | "feedback";

/** Начальный список игр — каталог намеренно пуст. */
export const GAMES_LIST: Game[] = [];

export const ADMIN_PASSWORD = "CoreAdmin#2026!";
export const MIN_REVIEW_SECONDS = 10 * 60;

export const STUDIOS = ["ХроноШар Games", "GalaxyBall Studio"];
export const THEMES = [
  "История",
  "Космос и Фантастика",
  "Аркады с физикой",
  "Экшен",
  "Фанатские пародии",
];

export const ERAS: { id: EraId; name: string; range: string; icon: string }[] = [
  { id: "ancient", name: "Древний мир", range: "до V века", icon: "🏺" },
  { id: "medieval", name: "Средневековье", range: "V — XV века", icon: "🏰" },
  { id: "xix", name: "XIX век", range: "1801 — 1900", icon: "🚂" },
  { id: "xx", name: "XX век", range: "1901 — 2000", icon: "✈️" },
  { id: "xxi", name: "XXI век", range: "2001 — наши дни", icon: "🛰️" },
];

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    try {
      return crypto.randomUUID();
    } catch {
      /* fallthrough */
    }
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export function formatMinutes(seconds: number): string {
  return String(Math.floor(seconds / 60));
}
