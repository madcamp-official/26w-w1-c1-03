import type { Metadata } from "next";
import { db } from "../../../lib/db";
import { NOSE_AT, noseOf } from "../../../lib/noses.mjs";
import AppShell from "../../AppShell";

type Props = {
  params: Promise<{ id: string }>;
};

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
  if (!/^\d+$/.test(id)) return { title: "Snowlog" };
  try {
    const { rows } = await db.query(
      "select id,name,intro,area,status,image,(select season from snowmen where id=feed.id) season,(select shore from snowmen where id=feed.id) shore from feed where id=$1",
      [+id],
    );
    const p = rows[0];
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
  } catch {
    return { title: "Snowlog" };
  }
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const parsed = /^\d+$/.test(id) ? +id : null;
  // 링크로 들어오면 글의 계절에 맞는 화면으로 엽니다.
  const season = parsed
    ? await db
        .query("select season from snowmen where id=$1", [parsed])
        .then(({ rows }) => rows[0]?.season ?? null)
        .catch(() => null)
    : null;
  return <AppShell initialId={parsed} initialSeason={season} />;
}
