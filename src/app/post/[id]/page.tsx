import type { Metadata } from "next";
import { NOSE_AT, noseOf } from "../../../lib/noses.mjs";
import AppShell from "../../AppShell";

type Props = {
  params: Promise<{ id: string }>;
};

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  `http://${process.env.API_HOST || "127.0.0.1"}:${process.env.API_PORT || 4000}`
).replace(/\/$/, "");

type PostMeta = {
  id: number;
  name: string;
  intro?: string;
  area?: string;
  status: string;
  image?: boolean;
  season?: "winter" | "summer";
  shore?: { face?: string; nose?: string };
};

async function fetchPost(id: string): Promise<PostMeta | null> {
  if (!/^\d+$/.test(id)) return null;
  try {
    const r = await fetch(`${BACKEND_URL}/api/posts/${id}`, {
      cache: "no-store",
    });
    if (!r.ok) return null;
    return (await r.json()) as PostMeta;
  } catch {
    return null;
  }
}

// 사진이 없는 모래성은 고른 캐릭터와 코를 미리보기 그림으로 씁니다.
function sandPin(p: {
  status: string;
  shore?: { face?: string; nose?: string };
}) {
  const face =
    p.status === "사라짐"
      ? "gone"
      : p.status === "녹는 중"
        ? "melting"
        : p.shore?.face && p.shore.face in NOSE_AT
          ? p.shore.face
          : "hello";
  return `/sand/pins/${face}-${noseOf(p.shore?.nose)}.png`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await fetchPost(id);
  if (!p) return { title: "Snowlog" };

  const summer = p.season === "summer";
  const title = `${p.name} · ${summer ? "Sandlog" : "Snowlog"}`;
  const description =
    p.intro?.trim() ||
    (summer
      ? `${p.area} 바닷가의 모래성`
      : `${p.area}의 눈사람 · 현재 ${p.status}`);
  const base = process.env.BASE_URL || "http://localhost:3000";
  const image = p.image
    ? `${base}/api/photo/posts/${p.id}`
    : `${base}${summer ? sandPin(p) : "/pins/hello.png"}`;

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
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const parsed = /^\d+$/.test(id) ? +id : null;
  const post = parsed ? await fetchPost(id) : null;
  const season = post?.season ?? null;
  return <AppShell initialId={parsed} initialSeason={season} />;
}
