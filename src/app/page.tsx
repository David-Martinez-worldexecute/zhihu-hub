import UserMenu from "@/components/UserMenu";
import HotList from "@/components/HotList";

export default function HomePage() {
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
          <a
            href="/"
            style={{
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              color: "var(--zh-blue)",
            }}
          >
            知乎热榜 Hub
          </a>
          <UserMenu />
        </div>
      </header>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px 80px" }}>
        <HotList />
      </div>
    </main>
  );
}
