import type { Metadata } from "next";
import Link from "next/link";
import ShareActions from "./ShareActions";

type Props = {
  params: Promise<{ code: string }>;
  searchParams?: Promise<{ via?: string }>;
};

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  `http://${process.env.API_HOST || "127.0.0.1"}:${process.env.API_PORT || 4000}`
).replace(/\/$/, "");

type ShareRow = {
  code: string;
  snowman_id: number;
  memo?: string;
  name: string;
  intro?: string;
  area?: string;
  status: string;
  season?: "winter" | "summer";
};

async function findShare(code: string): Promise<ShareRow | null> {
  if (!/^[a-z0-9]{6,20}$/.test(code)) return null;
  try {
    const r = await fetch(`${BACKEND_URL}/api/shares/${code}`, {
      cache: "no-store",
    });
    if (!r.ok) return null;
    return (await r.json()) as ShareRow;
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

export default async function SharePage({ params, searchParams }: Props) {
  const { code } = await params;
  const sp = searchParams ? await searchParams : {};
  const viaInstagram = sp?.via === "ig";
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

            <ShareActions
              code={row.code}
              postId={row.snowman_id}
              name={row.name}
              subtitle={subtitle}
              brand={brand}
              isSummer={isSummer}
              accent={accent}
              imgSrc={imgSrc}
              downloadSrc={downloadSrc}
              downloadName={downloadName}
              viaInstagram={viaInstagram}
            />
            <p
              style={{
                margin: 0,
                fontSize: 12,
                color: "#7b8089",
                textAlign: "center",
              }}
            >
              안드로이드·아이폰 기본 브라우저(크롬·사파리)에서 누르면 인스타그램 스토리·DM으로 사진이 바로 열려요.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
