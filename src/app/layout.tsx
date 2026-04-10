import type { Metadata } from "next";
import "./globals.css";

import type { Viewport } from "next";

export const metadata: Metadata = {
  title: "古書閣 — Goseorak | Rare Book Auction Gallery",
  description:
    "한국의 가장 귀중한 고서 12점을 3D 가상 갤러리에서 감상하고 실시간 경매에 참여하세요.",
  keywords: ["고서", "경매", "갤러리", "메타버스", "직지", "훈민정음", "한국 문화유산"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,300&family=Noto+Serif+KR:wght@300;400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-full flex flex-col"
        style={{
          fontFamily: "'Noto Serif KR', serif",
          background: '#080604',
          color: '#e8dcc8',
        }}
      >
        {children}
      </body>
    </html>
  );
}
