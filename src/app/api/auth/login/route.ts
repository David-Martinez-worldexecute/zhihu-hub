import { NextResponse } from "next/server";
import { OAUTH_APP_ID, OAUTH_REDIRECT_URI, ZHIHU } from "@/lib/config";
import { randomBytes } from "node:crypto";

/**
 * 发起知乎 OAuth 授权。
 *
 * 授权页协议（oauth.md）：
 *   GET https://openapi.zhihu.com/authorize
 *       ?redirect_uri={urlencoded}&app_id={app_id}&response_type=code
 *
 * 已知协议偏差：实测回调不返回 state（oauth.md 协议待确认项第 1 条）。
 * 仍然把 state 发出去并存进 HttpOnly cookie，回调时若能拿到就校验，
 * 拿不到就依赖同源回调 + 会话标识兜底，并在日志里记为待确认项。
 */
export async function GET() {
  const state = randomBytes(16).toString("base64url");

  const authorizeUrl = new URL(`${ZHIHU.openapi}/authorize`);
  authorizeUrl.searchParams.set("redirect_uri", OAUTH_REDIRECT_URI);
  authorizeUrl.searchParams.set("app_id", OAUTH_APP_ID);
  authorizeUrl.searchParams.set("response_type", "code");

  const res = NextResponse.redirect(authorizeUrl.toString());
  res.cookies.set("zhihu_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: OAUTH_REDIRECT_URI.startsWith("https://"),
    path: "/",
    maxAge: 10 * 60,
  });
  return res;
}
