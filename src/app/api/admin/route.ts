import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");

    const legacyPassword = process.env.ADMIN_PASSWORD || "CoreAdmin#2026!";
    const expectedToken = Buffer.from(legacyPassword).toString("base64");

    // v4.0 — новый способ: username === "admin" && password === "2010"
    const newWayOk = username.toLowerCase() === "admin" && password === "2010";
    // v3.0 — старый способ: любой username, но пароль совпадает с ADMIN_PASSWORD
    const legacyWayOk = password === legacyPassword;

    if (newWayOk || legacyWayOk) {
      return NextResponse.json({ ok: true, token: expectedToken });
    }
    return NextResponse.json({ ok: false, error: "Invalid credentials" }, { status: 401 });
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
}