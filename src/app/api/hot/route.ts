import { NextResponse } from "next/server";
import { fetchHotList } from "@/lib/hot";
import { cached, invalidate, cacheInfo } from "@/lib/cache";
import { HOT_CACHE_TTL_MS } from "@/lib/config";

const CACHE_KEY = "hot_list";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 20), 1), 30);
  const refresh = url.searchParams.get("refresh") === "1";

  if (refresh) invalidate(CACHE_KEY);

  try {
    const { value, hit } = await cached(CACHE_KEY, HOT_CACHE_TTL_MS, () => fetchHotList(limit));

    if (!value.ok || !value.data) {
      return NextResponse.json(
        { ok: false, error: value.error ?? "热榜获取失败", cached: false },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      cached: hit,
      ttlLeftMs: cacheInfo(CACHE_KEY)?.ttlLeftMs ?? 0,
      data: value.data,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // 额度耗尽或网络错误时如实上报，不做假数据兜底
    return NextResponse.json({ ok: false, error: msg, cached: false }, { status: 502 });
  }
}
