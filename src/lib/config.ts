/**
 * 知乎开放平台配置中心
 *
 * 所有凭证一律从环境变量读取，仓库中不含任何真实密钥。
 * 本地开发把真值写进 .env.local（已被 .gitignore 排除）；
 * 部署平台则在平台的环境变量设置里填入同名变量。
 *
 * 缺失必需变量时在服务端启动阶段就抛错，而不是带着空字符串去请求——
 * 否则会得到一个像「鉴权失败」的模糊错误，掩盖真实原因。
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) {
    throw new Error(
      `缺少必需的环境变量 ${name}。请参考 .env.example 在 .env.local 中配置。`
    );
  }
  return v.trim();
}

function optional(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : fallback;
}

/** 开放平台 Access Secret —— 用户数据接口的 Authorization */
export const ACCESS_SECRET = required("ZHIHU_ACCESS_SECRET");

/** OAuth 应用 ID（非机密，可在前端公开） */
export const OAUTH_APP_ID = required("ZHIHU_OAUTH_APP_ID");

/** OAuth 应用密钥 —— 仅服务端使用，用于换取 access_token */
export const OAUTH_APP_KEY = required("ZHIHU_OAUTH_APP_KEY");

/**
 * 回调地址必须与赛事页面登记值逐字符一致（协议/域名/端口/路径/尾斜杠）。
 * 本地默认 3000 端口；部署后改成公网地址。
 */
export const OAUTH_REDIRECT_URI = optional(
  "ZHIHU_OAUTH_REDIRECT_URI",
  "http://localhost:3000/api/auth/callback"
);

/** 会话 Cookie 名。浏览器只持有这个随机标识，OAuth token 留在服务端。 */
export const SESSION_COOKIE = "zhihu_hub_sid";

/** 知乎各接口的基地址 */
export const ZHIHU = {
  /** 热榜、用户数据 API（需要 Access Secret） */
  developer: "https://developer.zhihu.com",
  /** OAuth 授权页、换 token、授权用户基础信息 */
  openapi: "https://openapi.zhihu.com",
} as const;

/** 热榜接口额度只有 2 次/日，缓存必须足够长 */
export const HOT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 分钟

/** 用户数据（关注/创作）额度较宽，但仍做短缓存 */
export const USER_DATA_TTL_MS = 60 * 1000; // 1 分钟
