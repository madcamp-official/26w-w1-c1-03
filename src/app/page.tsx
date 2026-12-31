import { db } from "@/lib/db";

// 새로고침할 때마다 DB 상태를 다시 확인합니다.
export const dynamic = "force-dynamic";

async function getDbStatus() {
  try {
    const { rows } = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM snowmen",
    );
    return { ok: true, message: `DB 연결됨 · 등록된 눈사람 ${rows[0].count}개` };
  } catch (error) {
    console.error(error);
    return {
      ok: false,
      message: "DB에 연결하지 못했어요. README의 실행 방법에서 db:start와 db:migrate를 확인해 주세요.",
    };
  }
}

export default async function Home() {
  const status = await getDbStatus();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-sky-50 p-6 text-center text-slate-800">
      <p className="text-6xl" aria-hidden>
        ☃️
      </p>
      <h1 className="text-3xl font-bold">눈사람 지도</h1>
      <p>개발 환경 확인용 첫 화면입니다.</p>
      <p
        className={`rounded-full px-4 py-2 text-sm ${
          status.ok ? "bg-sky-200 text-sky-950" : "bg-rose-100 text-rose-900"
        }`}
      >
        {status.message}
      </p>
    </main>
  );
}
