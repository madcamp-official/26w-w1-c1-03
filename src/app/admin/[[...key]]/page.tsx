import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminLogin from "./AdminLogin";

// 주소 열쇠(ADMIN_PATH)는 서버를 켤 때 읽어야 해서 미리 만들어 두지 않습니다.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Snowlog",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Props = { params: Promise<{ key?: string[] }> };

// ADMIN_PATH를 정하면 /admin/<ADMIN_PATH> 에서만 열리고, 비우면 /admin 에서 열립니다.
export default async function AdminPage({ params }: Props) {
  const key = ((await params).key ?? []).join("/");
  if (key !== (process.env.ADMIN_PATH || "")) notFound();
  return <AdminLogin addressKey={key} />;
}
