"use client";

import { useCallback, useEffect, useState } from "react";

interface HotItem {
  Title: string;
  Url: string;
  ThumbnailUrl: string;
  Summary: string;
}

interface HotResponse {
  ok: boolean;
  cached?: boolean;
  ttlLeftMs?: number;
  data?: { Total: number; Items: HotItem[] };
  error?: string;
}

export default function HotList() {
  const [items, setItems] = useState<HotItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cached, setCached] = useState(false);
  const [ttl, setTtl] = useState(0);

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/hot?limit=20${refresh ? "&refresh=1" : ""}`, {
        cache: "no-store",
      });
      const d: HotResponse = await r.json();
      if (!d.ok || !d.data) {
        setError(d.error ?? "获取热榜失败");
        setItems([]);
      } else {
        setItems(d.data.Items ?? []);
        setCached(Boolean(d.cached));
        setTtl(d.ttlLeftMs ?? 0);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  return (
    <section>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <h2 style={{ fontSize: 22, margin: 0, fontWeight: 600 }}>知乎热榜</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 12, color: "var(--ink-3)" }}>
            {cached
              ? `缓存命中 · 剩余 ${Math.ceil(ttl / 1000)}s`
              : "实时获取"}
          </span>
          <button
            onClick={() => void load(true)}
            disabled={loading}
            style={{
              fontSize: 13,
              padding: "6px 14px",
              borderRadius: 999,
              border: "1px solid var(--line)",
              background: "#fff",
              color: "var(--ink-2)",
              opacity: loading ? 0.5 : 1,
            }}
          >
            {loading ? "加载中…" : "刷新"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: 16,
            borderRadius: 10,
            background: "#fff4f4",
            border: "1px solid #ffd9d9",
            color: "#b42318",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          <strong>热榜暂时拿不到：</strong>
          {error}
          <div style={{ marginTop: 8, fontSize: 12, color: "#8a4b4b" }}>
            知乎热榜接口每日额度很小，额度用尽后需等到次日恢复。
          </div>
        </div>
      )}

      {loading && items.length === 0 && (
        <div style={{ display: "grid", gap: 14 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 74 }} />
          ))}
        </div>
      )}

      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2 }}>
        {items.map((it, idx) => (
          <li key={it.Url || idx}>
            <a
              href={it.Url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                gap: 14,
                padding: "14px 12px",
                borderRadius: 10,
              }}
              className="hot-row"
            >
              <span
                style={{
                  flex: "0 0 26px",
                  fontSize: 16,
                  fontWeight: 600,
                  color: idx < 3 ? "#ff6a00" : "var(--ink-3)",
                  lineHeight: "24px",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {idx + 1}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "block",
                    fontSize: 16,
                    fontWeight: 500,
                    lineHeight: 1.5,
                    color: "var(--ink)",
                  }}
                >
                  {it.Title}
                </span>
                {it.Summary && (
                  <span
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
                    {it.Summary}
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ol>

      {!loading && !error && items.length === 0 && (
        <p style={{ color: "var(--ink-3)", fontSize: 14 }}>热榜暂无数据。</p>
      )}
    </section>
  );
}
