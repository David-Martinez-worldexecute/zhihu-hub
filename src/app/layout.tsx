import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "知乎热榜 · Hub",
  description: "知乎热榜聚合与个人主页 — 基于知乎开放平台",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
