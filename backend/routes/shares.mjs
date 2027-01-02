import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { base, check, clean, json, one, photo, q } from "../core.mjs";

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
  const code = randomBytes(8)
    .toString("base64url")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase()
    .slice(0, 10);
  await q(
    "insert into shares(code,snowman_id,image_url,memo) values($1,$2,$3,$4)",
    code,
    postId,
    imageUrl,
    clean(b.memo, 100),
  );
  return json({
    code,
    url: base + "/share/" + code,
    imageUrl: base + "/api/photo/share/" + code,
  });
}
