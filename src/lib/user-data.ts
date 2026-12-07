import { callWithSecret } from "./zhihu";

/**
 * 用户数据 API：关注列表 + 创作列表。
 *
 * 关键：这两个接口代表「已授权的知乎用户」取数据，必须同时带：
 *   Authorization: Bearer <Access Secret>   ← 鉴权调用方
 *   X-OAuth-Token: <用户 OAuth access_token> ← 指明被代表的用户
 *   X-Request-Timestamp: <秒级时间戳>
 * 少了 X-OAuth-Token 就只会返回 Access Secret 所属账号的数据。
 */

export interface FolloweeItem {
  Fullname: string;
  UrlToken: string;
  Url: string;
  AvatarUrl: string;
  Headline: string;
  Gender: number; // 0 未知/保密, 1 女, 2 男
  FollowerCount: number;
}

export interface ContentItem {
  ContentType: string; // answer | article | zvideo | pin | question
  Url: string;
  CreatedAt: number; // 秒级
  LikeCount: number;
  CommentCount: number;
  FavoriteCount: number;
  Title: string;
  Summary: string;
}

export interface Paging {
  IsEnd: boolean;
  NextOffset?: number;
}

export interface Paged<T> {
  Items: T[];
  Paging: Paging;
}

export interface PagedResult<T> {
  ok: boolean;
  data?: Paged<T>;
  error?: string;
  /** 额度或频率被限时，上层可以提示用户稍后再试 */
  rateLimited?: boolean;
}

interface Envelope<T> {
  Code?: number;
  Message?: string;
  Data?: Paged<T>;
}

function interpret<T>(status: number, env: Envelope<T> | null): PagedResult<T> {
  if (status !== 200) {
    return { ok: false, error: `HTTP ${status}` };
  }
  if (!env) {
    return { ok: false, error: "响应不是合法 JSON" };
  }
  // Code 30001 = rate limit exceeded，属于可重试类错误
  if (env.Code === 30001) {
    return { ok: false, error: env.Message ?? "频率超限", rateLimited: true };
  }
  if (env.Code !== 0 || !env.Data) {
    return { ok: false, error: env.Message ?? `接口返回 Code ${env.Code}` };
  }
  return { ok: true, data: env.Data };
}

/** 关注的人 */
export async function fetchFollowees(
  oauthToken: string,
  offset = 0,
  limit = 20
): Promise<PagedResult<FolloweeItem>> {
  const res = await callWithSecret<Paged<FolloweeItem>>("/api/v1/user/followees", {
    query: { Offset: offset, Limit: Math.min(limit, 50) },
    oauthToken,
  });
  return interpret(res.status, res.body as Envelope<FolloweeItem> | null);
}

/** 创作内容（回答/文章/视频/想法/问题） */
export async function fetchContents(
  oauthToken: string,
  offset = 0,
  limit = 20
): Promise<PagedResult<ContentItem>> {
  const res = await callWithSecret<Paged<ContentItem>>("/api/v1/user/contents", {
    query: {
      Offset: offset,
      Limit: Math.min(limit, 50),
      ContentType: "all",
      SortField: "ts",
      SortOrder: "desc",
    },
    oauthToken,
  });
  return interpret(res.status, res.body as Envelope<ContentItem> | null);
}
