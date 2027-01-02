import { createHash, timingSafeEqual } from "node:crypto";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminLogin from "./AdminLogin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "관리자 로그인 · Snowlog",
  robots: { index: false, follow: false },
};

function slugMatches(input: string, expected: string) {
  const digest = (x: string) => createHash("sha256").update(x).digest();
  return (
    expected.length >= 8 &&
    timingSafeEqual(digest(input), digest(expected))
  );
}

export default async function OpsAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const expected = (process.env.ADMIN_SLUG || "").trim();
  if (!slugMatches(slug, expected)) {
    notFound();
  }
  return <AdminLogin slug={slug} />;
}
