// src/db/index.ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type DbClient = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  db?: DbClient;
};

function createDb(): DbClient {
  const url = process.env.DATABASE_URL;

  // 🟢 Локальный режим без Postgres — возвращаем Proxy-заглушку
  if (!url) {
    return new Proxy({} as DbClient, {
      get(_target, prop: string) {
        // Возвращаем функцию, которая всегда возвращает пустой массив или ничего
        if (prop === "select" || prop === "insert" || prop === "update" || prop === "delete") {
          return () => ({
            from: () => ({ where: () => Promise.resolve([]) }),
            values: () => Promise.resolve([]),
            set: () => ({ where: () => Promise.resolve([]) }),
          });
        }
        if (prop === "execute") {
          return () => Promise.resolve([]);
        }
        return undefined;
      },
    });
  }

  const sql = neon(url);
  return drizzle(sql, { schema });
}

export const db: DbClient = globalForDb.db ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}