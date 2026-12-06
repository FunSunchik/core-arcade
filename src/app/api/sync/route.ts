import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { kvStore } from "@/db/schema";

const ALLOWED_KEYS = new Set([
  "corearcade_games",
  "corearcade_users",
  "corearcade_reviews",
  "corearcade_ideas",
  "corearcade_bundles",
  "corearcade_emailjs",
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
    if (!ALLOWED_KEYS.has(key)) {
      return NextResponse.json({ ok: false, error: "Invalid key" }, { status: 400 });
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