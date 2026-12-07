import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const password = String(body?.password || "");
    const expected = process.env.ADMIN_PASSWORD || "CoreAdmin#2026!";
    if (password === expected) {
      return NextResponse.json({ ok: true, token: Buffer.from(expected).toString("base64") });
    }
    return NextResponse.json({ ok: false }, { status: 401 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}