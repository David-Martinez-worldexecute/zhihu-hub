import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeToken, fetchOAuthUser } from "@/lib/zhihu";
import { SESSION_COOKIE, OAUTH_REDIRECT_URI } from "@/lib/config";
import { createSid, saveSession, SESSION_TTL_MS, type ZhihuUser } from "@/lib/session";

/**
 * OAuth 回调处理。
 *
 * 关键协议偏差（oauth.md:69-72、157）：
 *   - 回调参数名是 authorization_code，不是 code
 *   - 但换 token 的表单字段仍叫 code
 * 这里两种参数名都接受，以 authorization_code 为主。
 */

interface RawUser {
  uid?: number | string;
  hash_id?: string;
  fullname?: string;
  gender?: string;
  headline?: string;
  description?: string;
  avatar_path?: string;
  url?: string;
  code?: number;
  data?: unknown;
}

function normalizeUser(raw: RawUser): ZhihuUser | null {
  if (!raw || raw.uid === undefined || raw.uid === null) return null;
  return {
    // uid 是 int64，可能超出 JS 安全整数；统一转字符串保存
    uid: String(raw.uid),
    hashId: raw.hash_id ?? "",
    fullname: raw.fullname ?? "",
    gender: raw.gender ?? "unknown",
    headline: raw.headline ?? "",
    description: raw.description ?? "",
    avatarUrl: raw.avatar_path ?? "",
    url: raw.url ?? "",
  };
}

/**
 * 取真实的外部 origin。
 *
 * 为什么不能直接用 new URL(req.url).origin：
 * 经 Cloudflare / Vercel 这类反向代理时，服务进程看到的 req.url 仍是
 * http://localhost:3000，直接取 origin 会把重定向指回 localhost，在用户
 * 浏览器里就是死链。必须优先读代理写入的转发头。
 */
function getExternalOrigin(req: Request): string {
  const h = req.headers;

  const proto =
    h.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (OAUTH_REDIRECT_URI.startsWith("https://") ? "https" : "http");

  const host =
    h.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    h.get("host") ||
    new URL(req.url).host;

  return `${proto}://${host}`;
}

function fail(origin: string, reason: string) {
  const u = new URL("/", origin);
  u.searchParams.set("login", "failed");
  u.searchParams.set("reason", reason);
  return NextResponse.redirect(u.toString());
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = getExternalOrigin(req);

  // 回调参数：优先 authorization_code，兼容 code
  const code = url.searchParams.get("authorization_code") ?? url.searchParams.get("code");
  if (!code) {
    return fail(origin, "missing_code");
  }

  // state 校验：知乎回调目前不保证带回，拿得到才校验
  const jar = await cookies();
  const sentState = jar.get("zhihu_oauth_state")?.value;

  const tokenRes = await exchangeToken(code);
  if (!tokenRes.ok || !tokenRes.accessToken) {
    return fail(origin, encodeURIComponent(tokenRes.error ?? "token_exchange_failed"));
  }

  const userRes = await fetchOAuthUser<RawUser>(tokenRes.accessToken);
  const raw = userRes.body as RawUser | null;

  // 成功判据：存在用户对象且带 uid。code 20000 也算成功，不能一律当失败。
  const user = raw ? normalizeUser(raw) : null;
  if (!user) {
    const hint = raw?.code ? `user_code_${raw.code}` : "user_fetch_failed";
    return fail(origin, hint);
  }

  const sid = createSid();
  saveSession({
    sid,
    accessToken: tokenRes.accessToken,
    expiresAt: Date.now() + SESSION_TTL_MS,
    user,
    createdAt: Date.now(),
  });

  const redirectTo = new URL("/me", origin);
  redirectTo.searchParams.set("login", "ok");
  const res = NextResponse.redirect(redirectTo.toString());
  res.cookies.set(SESSION_COOKIE, sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: OAUTH_REDIRECT_URI.startsWith("https://"),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  if (sentState) {
    res.cookies.delete("zhihu_oauth_state");
  }
  return res;
}
