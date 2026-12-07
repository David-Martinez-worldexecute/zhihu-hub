"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Paging {
  isEnd: boolean;
  nextOffset: number | null;
}

interface ApiResult<T> {
  ok: boolean;
  items?: T[];
  paging?: Paging;
  error?: string;
  rateLimited?: boolean;
  code?: string;
}

interface FolloweeItem {
  Fullname: string;
  Url: string;
  AvatarUrl: string;
  Headline: string;
  FollowerCount: number;
}

interface ContentItem {
  ContentType: string;
  Url: string;
  CreatedAt: number;
  LikeCount: number;
  CommentCount: number;
  FavoriteCount: number;
  Title: string;
  Summary: string;
}

const TYPE_LABEL: Record<string, string> = {
  answer: "回答",
  article: "文章",
  zvideo: "视频",
  pin: "想法",
  question: "问题",
};

function formatDate(sec: number): string {
  if (!sec) return "";
  const d = new Date(sec * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * 通用分页列表：关注的人 / 创作内容共用一套加载逻辑。
 * 按 NextOffset 翻页，IsEnd=true 时停止。
 */
function PagedSection<T>({
  title,
  endpoint,
  emptyText,
  renderItem,
}: {
  title: string;
  endpoint: string;
  emptyText: string;
  renderItem: (item: T, index: number) => React.ReactNode;
}) {
  const [items, setItems] = useState<T[]>([]);
  const [offset, setOffset] = useState(0);
  const [isEnd, setIsEnd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(
    async (nextOffset: number, append: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`${endpoint}?offset=${nextOffset}&limit=20`, {
          cache: "no-store",
        });
        const d: ApiResult<T> = await r.json();
        if (!d.ok) {
          setError(d.error ?? "加载失败");
          return;
        }
        const incoming = d.items ?? [];
        setItems((prev) => (append ? [...prev, ...incoming] : incoming));
        setIsEnd(d.paging?.isEnd ?? true);
        setOffset(d.paging?.nextOffset ?? nextOffset + incoming.length);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    },
    [endpoint]
  );

  useEffect(() => {
    if (loadedOnce.current) return;
    loadedOnce.current = true;
    void load(0, false);
  }, [load]);

  return (
    <section style={{ marginTop: 40 }}>
      <h2
        style={{
          fontSize: 18,
          fontWeight: 600,
          margin: "0 0 16px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        {title}
        <span style={{ fontSize: 13, fontWeight: 400, color: "var(--ink-3)" }}>
          已加载 {items.length}
        </span>
      </h2>

      {error && (
        <div
          role="alert"
          style={{
            padding: 14,
            borderRadius: 10,
            background: "#fff4f4",
            border: "1px solid #ffd9d9",
            color: "#b42318",
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          {error}
        </div>
      )}

      {loading && items.length === 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 56 }} />
          ))}
        </div>
      )}

      <div style={{ display: "grid", gap: 2 }}>
        {items.map((it, i) => (
          <div key={i}>{renderItem(it, i)}</div>
        ))}
      </div>

      {!loading && !error && items.length === 0 && (
        <p style={{ color: "var(--ink-3)", fontSize: 14 }}>{emptyText}</p>
      )}

      {!isEnd && items.length > 0 && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button
            onClick={() => void load(offset, true)}
            disabled={loading}
            style={{
              padding: "10px 26px",
              borderRadius: 999,
              border: "1px solid var(--line)",
              background: "#fff",
              fontSize: 14,
              color: "var(--ink-2)",
              opacity: loading ? 0.5 : 1,
            }}
          >
            {loading ? "加载中…" : "加载更多"}
          </button>
        </div>
      )}

      {isEnd && items.length > 0 && (
        <p
          style={{
            textAlign: "center",
            marginTop: 20,
            fontSize: 13,
            color: "var(--ink-3)",
          }}
        >
          已经到底了
        </p>
      )}
    </section>
  );
}

export default function MeClient() {
  return (
    <>
      <PagedSection<FolloweeItem>
        title="关注的人"
        endpoint="/api/me/followees"
        emptyText="还没有关注任何人，或该账号未公开关注列表。"
        renderItem={(u) => (
          <a
            href={u.Url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 10px",
              borderRadius: 10,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={u.AvatarUrl}
              alt={u.Fullname}
              width={40}
              height={40}
              style={{
                borderRadius: "50%",
                objectFit: "cover",
                flex: "0 0 40px",
                background: "var(--bg-2)",
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 500 }}>{u.Fullname}</div>
              <div
                style={{
                  fontSize: 13,
                  color: "var(--ink-3)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {u.Headline || " "}
              </div>
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-3)", flex: "0 0 auto" }}>
              {u.FollowerCount} 关注者
            </div>
          </a>
        )}
      />

      <PagedSection<ContentItem>
        title="创作"
        endpoint="/api/me/contents"
        emptyText="还没有公开的创作内容。"
        renderItem={(c) => (
          <a
            href={c.Url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "block", padding: "14px 10px", borderRadius: 10 }}
          >
            <div
              style={{
                fontSize: 12,
                color: "var(--zh-blue)",
                marginBottom: 4,
              }}
            >
              {TYPE_LABEL[c.ContentType] ?? c.ContentType} · {formatDate(c.CreatedAt)}
            </div>
            <div style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.5 }}>
              {c.Title}
            </div>
            {c.Summary && (
              <div
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  marginTop: 4,
                  fontSize: 13,
                  color: "var(--ink-3)",
                  lineHeight: 1.55,
                }}
              >
                {c.Summary}
              </div>
            )}
            <div
              style={{
                marginTop: 8,
                fontSize: 12,
                color: "var(--ink-3)",
                display: "flex",
                gap: 16,
              }}
            >
              <span>{c.LikeCount} 赞</span>
              <span>{c.CommentCount} 评论</span>
              <span>{c.FavoriteCount} 收藏</span>
            </div>
          </a>
        )}
      />
    </>
  );
}
