import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type DbClient = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  db?: DbClient;
};

function createDb(): DbClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return new Proxy({} as DbClient, {
      get() {
        throw new Error("DATABASE_URL is not configured");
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
