import { redirect } from "next/navigation";
import Link from "next/link";
import UserMenu from "@/components/UserMenu";
import MeClient from "@/components/MeClient";
import { readSessionFromCookies } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const session = await readSessionFromCookies();

  // 未登录直接送去授权，回来后会落在 /me
  if (!session) {
    redirect("/api/auth/login");
  }

  const u = session.user;

  return (
    <main style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: "rgba(255,255,255,.86)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div
          style={{
            maxWidth: 860,
            margin: "0 auto",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <Link
            href="/"
            style={{ fontSize: 15, color: "var(--ink-2)" }}
          >
            ← 返回热榜
          </Link>
          <UserMenu />
        </div>
      </header>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px 80px" }}>
        {/* 用户信息 */}
        <section
          style={{
            display: "flex",
            gap: 20,
            alignItems: "flex-start",
            paddingBottom: 28,
            borderBottom: "1px solid var(--line)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={u.avatarUrl || "/avatar-fallback.svg"}
            alt={u.fullname}
            width={88}
            height={88}
            style={{
              borderRadius: "50%",
              objectFit: "cover",
              flex: "0 0 88px",
              background: "var(--bg-2)",
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: 26, margin: "0 0 6px", fontWeight: 600 }}>
              {u.fullname}
            </h1>
            {u.headline && (
              <p style={{ margin: "0 0 8px", fontSize: 14, color: "var(--ink-2)" }}>
                {u.headline}
              </p>
            )}
            {u.description && (
              <p
                style={{
                  margin: "0 0 10px",
                  fontSize: 13,
                  color: "var(--ink-3)",
                  lineHeight: 1.65,
                }}
              >
                {u.description}
              </p>
            )}
            <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--ink-3)" }}>
              <span>UID {u.uid}</span>
              {u.url && (
                <a
                  href={u.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "var(--zh-blue)" }}
                >
                  知乎主页 ↗
                </a>
              )}
            </div>
          </div>
        </section>

        <MeClient />
      </div>
    </main>
  );
}
