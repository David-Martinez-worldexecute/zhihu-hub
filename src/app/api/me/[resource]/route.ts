import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/session";
import { fetchFollowees, fetchContents } from "@/lib/user-data";

export const dynamic = "force-dynamic";

/**
 * 用户资料页的数据接口。
 *
 * 支持两种资源：
 *   /api/me/followees?offset=0&limit=20
 *   /api/me/contents?offset=0&limit=20
 *
 * 都走 OAuth 身份（X-OAuth-Token），返回 Paging.NextOffset 供前端「加载更多」。
 */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ resource: string }> }
) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "未登录或会话已过期", code: "UNAUTHENTICATED" },
      { status: 401 }
    );
  }

  const { resource } = await ctx.params;
  const url = new URL(req.url);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 20), 1), 50);

  let result;
  if (resource === "followees") {
    result = await fetchFollowees(session.accessToken, offset, limit);
  } else if (resource === "contents") {
    result = await fetchContents(session.accessToken, offset, limit);
  } else {
    return NextResponse.json(
      { ok: false, error: `未知资源: ${resource}` },
      { status: 404 }
    );
  }

  if (!result.ok || !result.data) {
    return NextResponse.json(
      {
        ok: false,
        error: result.error ?? "接口调用失败",
        rateLimited: result.rateLimited ?? false,
      },
      { status: result.rateLimited ? 429 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    items: result.data.Items,
    paging: {
      isEnd: result.data.Paging?.IsEnd ?? true,
      nextOffset: result.data.Paging?.NextOffset ?? null,
    },
  });
}
