import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/bagel-fat-one";
import "./globals.css";

export const metadata: Metadata = {
  title: "눈사람 지도",
  description: "눈사람의 사진과 위치를 기록하고 함께 나누는 지도",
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
