import type { Metadata } from "next";
import AdminLogin from "./AdminLogin";

export const metadata: Metadata = {
  title: "관리자 로그인 · Snowlog",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminLogin />;
}
