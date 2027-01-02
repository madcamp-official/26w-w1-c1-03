import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { check, filename, one } from "../core.mjs";
import { illustrate, marker, thumbnail } from "../../src/lib/illustrate.mjs";

const sampleThumbCache = (globalThis.__snowlogSampleThumbs ??= new Map());
const thumbMemCache = (globalThis.__snowlogThumbMem ??= new Map());

async function getSampleThumb(file, variant) {
  const key = `${variant}:${file}`;
  const hit = sampleThumbCache.get(key);
  if (hit) return hit;
  const art = await illustrate(await readFile(file));
  const body = variant === "pin" ? await marker(art) : art;
  if (sampleThumbCache.size >= 32) {
    sampleThumbCache.delete(sampleThumbCache.keys().next().value);
  }
  sampleThumbCache.set(key, body);
  return body;
}

async function getCachedThumb(file, variant) {
  const key = `${variant}:${file}`;
  const hit = thumbMemCache.get(key);
  if (hit) {
    // LRU 갱신
    thumbMemCache.delete(key);
    thumbMemCache.set(key, hit);
    return hit;
  }
  const body = await thumbnail(file, variant);
  // 256KB 이하 작은 썸네일만 최대 48개까지 메모리에 캐시해 디스크 I/O 절감
  if (body.length <= 262144) {
    if (thumbMemCache.size >= 48) {
      thumbMemCache.delete(thumbMemCache.keys().next().value);
    }
    thumbMemCache.set(key, body);
  }
  return body;
}

function makeEtag(buf) {
  return `W/"${buf.length}-${createHash("sha1").update(buf).digest("base64url").slice(0, 12)}"`;
}

function respondImage(req, buf, headers) {
  const etag = makeEtag(buf);
  const resHeaders = { ...headers, ETag: etag };
  if (req?.headers?.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: resHeaders });
  }
  return new Response(buf, { headers: resHeaders });
}

export async function handlePhotoGet({ req, kind, id, action, params }) {
  if (kind !== "photo") return null;

  if (id === "share") {
    check(/^[a-z0-9]{6,20}$/.test(action || ""));
    const s = await one(
      "select sh.image_url, s.season from shares sh join snowmen s on s.id=sh.snowman_id where sh.code=$1",
      action,
    );
    check(s, "공유 이미지 없음", 404);
    const prefix = s.season === "summer" ? "sandlog" : "snowlog";
    const headers = {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    };
    if (params.download === "1") {
      headers["Content-Disposition"] =
        `attachment; filename="${prefix}-${action}.jpg"`;
    }
    const buf = await readFile(filename(s.image_url));
    return respondImage(req, buf, headers);
  }

  check(
    ["posts", "history", "art", "pin"].includes(id || "") &&
      /^\d{1,15}$/.test(action || ""),
    "사진 경로가 올바르지 않습니다",
    400,
  );

  const p = await one(
    "select image_url from photos where " +
      (id === "history"
        ? "status_log_id=$1"
        : "snowman_id=$1 and status_log_id is null") +
      " order by id desc limit 1",
    action,
  );
  check(p, "사진 없음", 404);
  const cacheControl =
    params.v || id === "history" || p.image_url.startsWith("/samples/")
      ? "public, max-age=86400, stale-while-revalidate=604800"
      : "public, max-age=300, stale-while-revalidate=3600";

  if (id === "art" || id === "pin") {
    const file = filename(p.image_url);
    const body = p.image_url.startsWith("/samples/")
      ? await getSampleThumb(file, id)
      : await getCachedThumb(file, id);
    return respondImage(req, body, {
      "Content-Type": id === "art" ? "image/jpeg" : "image/png",
      "Cache-Control": cacheControl,
    });
  }

  const buf = await readFile(filename(p.image_url));
  return respondImage(req, buf, {
    "Content-Type": "image/jpeg",
    "Cache-Control": cacheControl,
  });
}
