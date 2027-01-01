import type { Metadata } from "next";
import { db } from "../../../lib/db";
import AppShell from "../../AppShell";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return { title: "Snowlog" };
  try {
    const { rows } = await db.query(
      "select id,name,intro,area,status,image from feed where id=$1",
      [+id],
    );
    const p = rows[0];
    if (!p) return { title: "Snowlog" };
    const title = `${p.name} · Snowlog`;
    const description =
      p.intro?.trim() || `${p.area}의 눈사람 · 현재 ${p.status}`;
    const base = process.env.BASE_URL || "http://localhost:3000";
    const image = p.image
      ? `${base}/api/photo/posts/${p.id}`
      : `${base}/pins/hello.png`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${base}/post/${p.id}`,
        images: [{ url: image, alt: p.name }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
      },
    };
  } catch {
    return { title: "Snowlog" };
  }
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const parsed = /^\d+$/.test(id) ? +id : null;
  return <AppShell initialId={parsed} />;
}
