import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "눈사람 지도",
  description: "눈사람의 사진과 위치를 기록하고 함께 나누는 지도",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
