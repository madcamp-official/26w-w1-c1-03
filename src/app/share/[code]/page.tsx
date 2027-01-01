import type { Metadata } from "next";
import { db } from "../../../lib/db";
import AppShell from "../../AppShell";

type Props = {
  params: Promise<{ code: string }>;
};

async function findShare(code: string) {
  if (!/^[a-z0-9]{6,20}$/.test(code)) return null;
  try {
    const { rows } = await db.query(
      `select sh.code, sh.snowman_id, sh.memo, f.name, f.intro, f.area, f.status, s.season
       from shares sh
       join feed f on f.id = sh.snowman_id
       join snowmen s on s.id = sh.snowman_id
       where sh.code = $1`,
      [code],
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const row = await findShare(code);
  if (!row) return { title: "Snowlog" };

  const summer = row.season === "summer";
  const brand = summer ? "Sandlog" : "Snowlog";
  const title = `${row.name} · ${brand}`;
  const description =
    row.memo?.trim() ||
    row.intro?.trim() ||
    (summer
      ? `${row.area} 바닷가의 모래성`
      : `${row.area}의 눈사람 · 현재 ${row.status}`);
  const base = process.env.BASE_URL || "http://localhost:3000";
  const image = `${base}/api/photo/share/${row.code}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${base}/share/${row.code}`,
      images: [{ url: image, width: 760, height: 960, alt: row.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function SharePage({ params }: Props) {
  const { code } = await params;
  const row = await findShare(code);
  return (
    <AppShell
      initialId={row ? Number(row.snowman_id) : null}
      initialSeason={row?.season ?? null}
    />
  );
}
