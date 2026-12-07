"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface User {
  uid: string;
  fullname: string;
  avatarUrl: string;
  headline: string;
}

/**
 * 右上角用户区。
 *
 * 登录态来源只有 /api/auth/me——它只回用户对象，不回 token。
 * 未登录时显示「登录知乎」按钮，点击直接跳 /api/auth/login。
 */
export default function UserMenu() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (alive) setUser(d.user ?? null);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOpen(false);
    location.href = "/";
  }

  if (loading) {
    return <div style={{ width: 96, height: 34 }} aria-hidden />;
  }

  if (!user) {
    return (
      <a
        href="/api/auth/login"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          background: "var(--zh-blue)",
          color: "#fff",
          padding: "8px 16px",
          borderRadius: 999,
          fontSize: 14,
          fontWeight: 500,
        }}
      >
        登录知乎
      </a>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="打开用户菜单"
        aria-expanded={open}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "transparent",
          border: "1px solid var(--line)",
          borderRadius: 999,
          padding: "4px 12px 4px 4px",
        }}
      >
        {/* 头像用原生 img：知乎头像是外部 URL，dev 下 next/image 需要额外配置 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={user.avatarUrl || "/avatar-fallback.svg"}
          alt={user.fullname}
          width={28}
          height={28}
          style={{ borderRadius: "50%", objectFit: "cover", display: "block" }}
        />
        <span style={{ fontSize: 14, color: "var(--ink)" }}>{user.fullname}</span>
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            minWidth: 180,
            background: "#fff",
            border: "1px solid var(--line)",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0,0,0,.08)",
            overflow: "hidden",
            zIndex: 50,
          }}
        >
          <Link
            href="/me"
            onClick={() => setOpen(false)}
            style={{ display: "block", padding: "12px 16px", fontSize: 14 }}
          >
            个人主页
          </Link>
          <button
            onClick={logout}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              padding: "12px 16px",
              fontSize: 14,
              background: "transparent",
              border: "none",
              borderTop: "1px solid var(--line)",
              color: "var(--ink-2)",
            }}
          >
            退出登录
          </button>
        </div>
      )}
    </div>
  );
}
