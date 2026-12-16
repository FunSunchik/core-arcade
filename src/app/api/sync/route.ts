import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { kvStore } from "@/db/schema";

export const dynamic = "force-dynamic";

const PUBLIC_KEYS = new Set([
  "corearcade_games",
  "corearcade_users",
  "corearcade_reviews",
  "corearcade_ideas",
  "corearcade_bundles",
  "corearcade_emailjs",
  "corearcade_tickets",
  // v4.0 — каталоги товаров и новости (управляются через админку)
  "corearcade_costumes",
  "corearcade_backgrounds",
  "corearcade_stickers",
  "corearcade_news",
]);

// Ключи, изменение которых требует админ-токен
const ADMIN_KEYS = new Set([
  "corearcade_games",
  "corearcade_bundles",
  "corearcade_emailjs",
  "corearcade_costumes",
  "corearcade_backgrounds",
  "corearcade_stickers",
  "corearcade_news",
]);

export async function GET() {
  try {
    const rows = await db.select().from(kvStore);
    const data: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        data[r.key] = JSON.parse(r.value);
      } catch {
        /* ignore */
      }
    }
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const key = String(body?.key || "");
    if (!PUBLIC_KEYS.has(key)) {
      return NextResponse.json({ ok: false, error: "Invalid key" }, { status: 400 });
    }
    if (ADMIN_KEYS.has(key)) {
      const expected = Buffer.from(process.env.ADMIN_PASSWORD || "CoreAdmin#2026!").toString("base64");
      const token = req.headers.get("x-admin-token") || "";
      if (token !== expected) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
      }
    }
    const serialized = JSON.stringify(body.value);
    const existing = await db.select().from(kvStore).where(eq(kvStore.key, key));
    if (existing.length > 0) {
      await db.update(kvStore).set({ value: serialized }).where(eq(kvStore.key, key));
    } else {
      await db.insert(kvStore).values({ key, value: serialized });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
