import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/config";
import { deleteSession, readSessionFromCookies } from "@/lib/session";

/** 退出登录：清理服务端会话与浏览器 cookie */
export async function POST() {
  const session = await readSessionFromCookies();
  if (session) deleteSession(session.sid);

  const jar = await cookies();
  jar.delete(SESSION_COOKIE);

  return NextResponse.json({ ok: true });
}
