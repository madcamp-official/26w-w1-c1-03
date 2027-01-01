import type { Metadata } from "next";
import Link from "next/link";
import { db } from "../../../lib/db";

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

  if (!row) {
    return (
      <main
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          backgroundColor: "#fffbf2",
          backgroundImage: "radial-gradient(#e6dfd0 1.25px, transparent 1.25px)",
          backgroundSize: "20px 20px",
          color: "#1b1a1c",
        }}
      >
        <div
          style={{
            width: "min(92vw, 420px)",
            padding: 28,
            background: "#fff",
            border: "2.5px solid #1b1a1c",
            borderRadius: 24,
            boxShadow: "0 6px 0 #1b1a1c",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 10px" }}>
            공유된 폴라로이드를 찾을 수 없어요
          </h1>
          <p style={{ fontSize: 14, color: "#5d5c62", margin: "0 0 18px" }}>
            게시물이 삭제되었거나 주소가 잘못되었을 수 있어요.
          </p>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "11px 20px",
              background: "#f79a2e",
              color: "#1b1a1c",
              border: "2px solid #1b1a1c",
              borderRadius: 999,
              boxShadow: "0 3px 0 #1b1a1c",
              fontWeight: 800,
              textDecoration: "none",
            }}
          >
            Snowlog 홈으로 가기
          </Link>
        </div>
      </main>
    );
  }

  const isSummer = row.season === "summer";
  const brand = isSummer ? "Sandlog" : "Snowlog";
  const ground = isSummer ? "#f3fcfc" : "#fffbf2";
  const dot = isSummer ? "#cdeaf0" : "#e6dfd0";
  const accent = isSummer ? "#ff7f6e" : "#f79a2e";
  const imgSrc = `/api/photo/share/${row.code}`;
  const downloadSrc = `/api/photo/share/${row.code}?download=1`;
  const downloadName = `${brand.toLowerCase()}-${row.code}.jpg`;
  const subtitle =
    row.memo?.trim() ||
    row.intro?.trim() ||
    (isSummer ? `${row.area} 바닷가의 모래성` : `${row.area}의 눈사람`);

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px 40px",
        backgroundColor: ground,
        backgroundImage: `radial-gradient(${dot} 1.25px, transparent 1.25px)`,
        backgroundSize: "20px 20px",
        color: "#1b1a1c",
      }}
    >
      <div
        style={{
          width: "min(100%, 460px)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link href="/" aria-label={`${brand} 홈으로`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isSummer ? "/sand/logo.svg" : "/logo.svg"}
              alt={brand}
              style={{ height: 42, width: "auto", display: "block" }}
            />
          </Link>
          <Link
            href={`/post/${row.snowman_id}`}
            style={{
              padding: "7px 14px",
              background: "#fff",
              border: "2px solid #1b1a1c",
              borderRadius: 999,
              boxShadow: "0 2px 0 #1b1a1c",
              fontSize: 13,
              fontWeight: 800,
              color: "#1b1a1c",
              textDecoration: "none",
            }}
          >
            {isSummer ? "모래성 보러가기 →" : "눈사람 보러가기 →"}
          </Link>
        </div>

        <section
          style={{
            background: "#fff",
            border: "2.5px solid #1b1a1c",
            borderRadius: 24,
            boxShadow: "0 6px 0 #1b1a1c",
            overflow: "hidden",
          }}
        >
          <div style={{ background: isSummer ? "#e3f7fa" : "#eef8fa" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt={`${row.name} 폴라로이드`}
              style={{
                display: "block",
                width: "100%",
                height: "auto",
                aspectRatio: "760 / 960",
              }}
            />
          </div>

          <div
            style={{
              padding: "16px 18px 20px",
              borderTop: "2px solid #1b1a1c",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 800,
                  lineHeight: 1.25,
                }}
              >
                {row.name}
              </h1>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 14,
                  color: "#5d5c62",
                }}
              >
                {subtitle}
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 1fr",
                gap: 8,
              }}
            >
              <a
                href={downloadSrc}
                download={downloadName}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 14px",
                  background: accent,
                  color: "#1b1a1c",
                  border: "2px solid #1b1a1c",
                  borderRadius: 14,
                  boxShadow: "0 3px 0 #1b1a1c",
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                사진 저장하기
              </a>
              <Link
                href={`/post/${row.snowman_id}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 14px",
                  background: isSummer ? "#fbe6b0" : "#ffe58a",
                  color: "#1b1a1c",
                  border: "2px solid #1b1a1c",
                  borderRadius: 14,
                  boxShadow: "0 3px 0 #1b1a1c",
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                {isSummer ? "모래성 보기" : "눈사람 보기"}
              </Link>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 12,
                color: "#7b8089",
                textAlign: "center",
              }}
            >
              모바일에서는 위 폴라로이드 사진을 길게 눌러 바로 저장할 수도 있어요.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
