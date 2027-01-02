import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { base, check, clean, filename, json, one, photo, q } from "../core.mjs";

let lastPruneAt = 0;
const MAX_SHARES_KEEP = 500;
const SHARE_TTL_DAYS = 30;

// 로컬 디스크 용량 고갈 방지를 위해 오래되거나 상한을 넘긴 공유 스냅샷을 백그라운드 정리합니다.
async function pruneOldShares() {
  const now = Date.now();
  if (now - lastPruneAt < 300000) return;
  lastPruneAt = now;
  try {
    const oldRows = await q(
      `delete from shares
       where created_at < now() - ($1::int * interval '1 day')
          or code in (
            select code from shares order by created_at desc offset $2
          )
       returning image_url`,
      SHARE_TTL_DAYS,
      MAX_SHARES_KEEP,
    );
    await Promise.all(
      oldRows
        .map((r) => r.image_url)
        .filter((u) => u && !u.startsWith("/samples/"))
        .map((u) => unlink(filename(u)).catch(() => {})),
    );
  } catch {
    // 정리 실패가 공유 응답을 막지 않도록 무시합니다.
  }
}

export async function handleSharesGet({ kind, id }) {
  if (kind !== "shares" || !id) return null;
  check(/^[a-z0-9]{6,20}$/.test(id), "공유 코드가 올바르지 않습니다", 400);
  const row = await one(
    `select sh.code, sh.snowman_id, sh.memo, f.name, f.intro, f.area, f.status, s.season
     from shares sh
     join feed f on f.id = sh.snowman_id
     join snowmen s on s.id = sh.snowman_id
     where sh.code = $1`,
    id,
  );
  check(row, "공유된 폴라로이드를 찾을 수 없습니다", 404);
  return json(row);
}

export async function handleSharesWrite({ req, method, path }) {
  if (method !== "POST" || path !== "shares") return null;
  check(
    Number(req.headers.get("content-length") || 0) < 9000000,
    "파일이 너무 큽니다",
    413,
  );
  const b = await req.json();
  check(
    typeof b?.image === "string" && b.image.length <= 4500000,
    "공유 이미지 크기가 너무 큽니다",
    413,
  );
  const postId = Number(b.postId);
  check(Number.isSafeInteger(postId) && postId > 0);
  const exists = await one("select id from snowmen where id=$1", postId);
  check(exists, "존재하지 않는 게시물입니다", 404);
  const bytes = await photo(b.image);
  check(bytes.length <= 2 * 1024 * 1024, "공유 이미지 크기가 너무 큽니다", 413);
  const fileId = randomUUID();
  const imageUrl = "/api/photo/" + fileId;
  await mkdir(".uploads", { recursive: true });
  await writeFile(".uploads/" + fileId + ".jpg", bytes);
  // 64비트 암호학적 난수(16자리 소문자 hex)로 예측/열거 불가능한 공유 코드 발급
  const code = randomBytes(8).toString("hex");
  await q(
    "insert into shares(code,snowman_id,image_url,memo) values($1,$2,$3,$4)",
    code,
    postId,
    imageUrl,
    clean(b.memo, 100),
  );
  void pruneOldShares();
  return json({
    code,
    url: base + "/share/" + code,
    imageUrl: base + "/api/photo/share/" + code,
  });
}
