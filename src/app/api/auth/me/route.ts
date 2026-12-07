import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/session";

export const dynamic = "force-dynamic";

/** 给右上角头像用的轻量接口：只返回当前会话用户，不含 token */
export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: true, user: null });
  }
  return NextResponse.json({ ok: true, user: session.user });
}
