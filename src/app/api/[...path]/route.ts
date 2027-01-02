import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 10 * 1024 * 1024;

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  `http://${process.env.API_HOST || "127.0.0.1"}:${process.env.API_PORT || 4000}`
).replace(/\/$/, "");

const FORWARD_HEADERS = [
  "accept",
  "accept-language",
  "authorization",
  "cf-connecting-ip",
  "content-type",
  "cookie",
  "if-none-match",
  "origin",
  "referer",
  "user-agent",
  "x-forwarded-for",
];

async function readBoundedBody(req: NextRequest): Promise<Uint8Array | undefined> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    throw Object.assign(new Error("파일이 너무 큽니다"), { status: 413 });
  }
  if (!req.body) return undefined;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw Object.assign(new Error("파일이 너무 큽니다"), { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (total === 0) return undefined;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function proxy(req: NextRequest) {
  const target = `${BACKEND_URL}${req.nextUrl.pathname}${req.nextUrl.search}`;
  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const value = req.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  let body: Uint8Array | undefined;
  if (hasBody) {
    try {
      body = await readBoundedBody(req);
    } catch (e: unknown) {
      const status = (e as { status?: number })?.status || 400;
      const msg = (e as { message?: string })?.message || "잘못된 요청입니다.";
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: body ? Buffer.from(body) : undefined,
      redirect: "manual",
      cache: "no-store",
    });

    const outHeaders = new Headers();
    const setCookies =
      typeof upstream.headers.getSetCookie === "function"
        ? upstream.headers.getSetCookie()
        : [];
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (
        lower === "set-cookie" ||
        lower === "transfer-encoding" ||
        lower === "connection" ||
        lower === "content-encoding"
      ) {
        return;
      }
      outHeaders.set(key, value);
    });
    for (const cookie of setCookies) {
      outHeaders.append("set-cookie", cookie);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    });
  } catch (e) {
    console.error("[proxy] 백엔드 API 연결 실패:", e);
    return new Response(
      JSON.stringify({
        error: "백엔드 API 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
      }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  }
}

export {
  proxy as GET,
  proxy as POST,
  proxy as PUT,
  proxy as DELETE,
  proxy as PATCH,
};
