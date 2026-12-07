import { SESSION_COOKIE } from "./config";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";

/**
 * 应用会话存储。
 *
 * 设计要点（按 hackathon-oauth.md「应用会话」一节）：
 *   - 浏览器只持有随机会话标识，放在 HttpOnly Cookie 里
 *   - OAuth access_token 只留在服务端
 *   - 单进程 Demo 用内存 Map 足够；多实例部署要换共享存储
 *
 * 注意：Next.js dev 模式热重载会重建模块，所以把 Map 挂到 globalThis 上，
 * 否则每次改代码登录态就丢了。
 */

export interface ZhihuUser {
  uid: string; // 必须用字符串——int64 超出 JS 安全整数
  hashId: string;
  fullname: string;
  gender: string;
  headline: string;
  description: string;
  avatarUrl: string;
  url: string;
}

export interface AppSession {
  sid: string;
  accessToken: string;
  expiresAt: number; // 毫秒
  user: ZhihuUser;
  createdAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __zhihuHubSessions: Map<string, AppSession> | undefined;
}

const store: Map<string, AppSession> =
  globalThis.__zhihuHubSessions ?? (globalThis.__zhihuHubSessions = new Map());

export function createSid(): string {
  return randomBytes(24).toString("base64url");
}

export function saveSession(session: AppSession): void {
  store.set(session.sid, session);
}

/** 读取并顺带清理过期会话 */
export function getSession(sid: string | undefined): AppSession | null {
  if (!sid) return null;
  const s = store.get(sid);
  if (!s) return null;
  if (Date.now() >= s.expiresAt) {
    store.delete(sid);
    return null;
  }
  return s;
}

export function deleteSession(sid: string | undefined): void {
  if (sid) store.delete(sid);
}

/** 从 Next 的 cookie() 读取当前会话；服务端组件与路由处理器都能用 */
export async function readSessionFromCookies(): Promise<AppSession | null> {
  const jar = await cookies();
  return getSession(jar.get(SESSION_COOKIE)?.value);
}

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 小时
