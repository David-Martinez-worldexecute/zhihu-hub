import { ZHIHU } from "./config";

/**
 * 知乎接口响应包封。
 * 注意：知乎不同接口的 code 判定不一致——
 *   - 用户数据 API / 热榜：Code === 0 表示成功
 *   - OAuth 的 /user：code 20000 也表示成功
 * 所以这里不统一按 code 判断，由各调用方按接口语义检查。
 */
export interface ZhihuEnvelope<T> {
  Code?: number;
  Message?: string;
  Data?: T;
  code?: number;
  message?: string;
  data?: T;
}

export interface HttpResult<T> {
  status: number;
  body: ZhihuEnvelope<T> | T | null;
  raw: string;
}

/** 秒级时间戳，所有用户数据 API 必须携带 */
export function nowTimestamp(): string {
  return String(Math.floor(Date.now() / 1000));
}

/**
 * 用 Access Secret 调用开放平台接口。
 * 这是「调用方身份」——即使代表别的用户，也必须带。
 */
export async function callWithSecret<T>(
  path: string,
  opts: {
    query?: Record<string, string | number>;
    oauthToken?: string;
    timeoutMs?: number;
  } = {}
): Promise<HttpResult<T>> {
  const { ACCESS_SECRET } = await import("./config");
  const url = new URL(path, ZHIHU.developer);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    url.searchParams.set(k, String(v));
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${ACCESS_SECRET}`,
    "X-Request-Timestamp": nowTimestamp(),
    "Content-Type": "application/json",
  };

  // 代表已授权用户访问时，额外带上 OAuth token
  if (opts.oauthToken) {
    headers["X-OAuth-Token"] = opts.oauthToken;
  }

  const res = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
  });
  const raw = await res.text();
  let body: ZhihuEnvelope<T> | null = null;
  try {
    body = JSON.parse(raw) as ZhihuEnvelope<T>;
  } catch {
    body = null;
  }
  return { status: res.status, body, raw };
}

/**
 * 用 OAuth access_token 取授权用户基础信息。
 * 这个接口只需要 Bearer token，不需要 Access Secret、X-OAuth-Token 或时间戳。
 */
export async function fetchOAuthUser<T>(accessToken: string): Promise<HttpResult<T>> {
  const res = await fetch(`${ZHIHU.openapi}/user`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const raw = await res.text();
  let body: T | null = null;
  try {
    body = JSON.parse(raw) as T;
  } catch {
    body = null;
  }
  return { status: res.status, body, raw };
}

/**
 * 用 authorization code 换取 OAuth access_token。
 * 注意协议偏差（见 oauth.md）：
 *   回调参数名是 authorization_code，但表单字段名仍是 code。
 */
export async function exchangeToken(code: string): Promise<{
  ok: boolean;
  accessToken?: string;
  expiresIn?: number;
  raw: string;
  error?: string;
}> {
  const { OAUTH_APP_ID, OAUTH_APP_KEY, OAUTH_REDIRECT_URI } = await import("./config");
  const form = new URLSearchParams({
    app_id: OAUTH_APP_ID,
    app_key: OAUTH_APP_KEY,
    grant_type: "authorization_code",
    redirect_uri: OAUTH_REDIRECT_URI,
    code,
  });

  const res = await fetch(`${ZHIHU.openapi}/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const raw = await res.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, raw, error: "响应不是合法 JSON" };
  }

  // 成功判据是「存在 access_token」，不靠 code 字段——20000 也算成功
  if (parsed?.access_token) {
    return {
      ok: true,
      accessToken: parsed.access_token,
      expiresIn: parsed.expires_in,
      raw,
    };
  }
  return {
    ok: false,
    raw,
    error: parsed?.message ?? parsed?.error_description ?? parsed?.code ?? "换取 token 失败",
  };
}
