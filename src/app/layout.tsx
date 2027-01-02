import type { Metadata, Viewport } from "next";
import { Gaegu } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const gaegu = Gaegu({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-gaegu",
});

export const metadata: Metadata = {
  title: "Snowlog",
  description: "우리 동네 눈사람과 모래성을 모으고 기록하는 아기자기한 계절 지도",
  appleWebApp: {
    capable: true,
    title: "Snowlog",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon-snow.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon-snow.png", type: "image/png" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

// 아이폰 아래쪽 홈 막대와 메뉴가 겹치지 않게 안전 영역을 씁니다.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fffbf2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={gaegu.variable}>
      <head>
        <link
          rel="preconnect"
          href="https://tiles.openfreemap.org"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://api.open-meteo.com" />
      </head>
      <body className="antialiased">
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          style={{ position: "absolute" }}
        >
          <defs>
            <filter id="winter-tiles" colorInterpolationFilters="sRGB">
              <feColorMatrix
                type="matrix"
                values=".30 .54 .22 0 -.10
.17 .60 .21 0 .015
.13 .47 .27 0 .16
0 0 0 1 0"
              />
            </filter>
          </defs>
        </svg>
        {children}
      </body>
    </html>
  );
}
