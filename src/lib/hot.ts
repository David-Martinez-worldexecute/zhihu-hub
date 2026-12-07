import { callWithSecret } from "@/lib/zhihu";

export interface HotItem {
  Title: string;
  Url: string;
  ThumbnailUrl: string;
  Summary: string;
}

export interface HotListResult {
  Total: number;
  Items: HotItem[];
}

/**
 * 拉热榜。
 * 实测要点：
 *   - 查询参数名必须是大写 `Limit`，小写会失败
 *   - 返回 Code === 0 才是成功
 *   - 额度 2 次/日，调用方必须走缓存
 */
export async function fetchHotList(limit = 20): Promise<{
  ok: boolean;
  data?: HotListResult;
  error?: string;
}> {
  const res = await callWithSecret<HotListResult>("/api/v1/content/hot_list", {
    query: { Limit: limit },
  });

  if (res.status !== 200) {
    return { ok: false, error: `HTTP ${res.status}` };
  }

  const env = res.body as { Code?: number; Message?: string; Data?: HotListResult } | null;
  if (!env || env.Code !== 0 || !env.Data) {
    return { ok: false, error: env?.Message ?? "热榜返回结构异常" };
  }

  return { ok: true, data: env.Data };
}
