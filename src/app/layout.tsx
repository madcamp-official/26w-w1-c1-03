import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snowlog",
  description: "우리 동네 눈사람을 모으고 기록하는 아기자기한 겨울 지도",
};

// 아이폰 아래쪽 홈 막대와 메뉴가 겹치지 않게 안전 영역을 씁니다.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fffbf2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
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
