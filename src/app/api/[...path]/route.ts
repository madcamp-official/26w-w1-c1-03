import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  `http://${process.env.API_HOST || "127.0.0.1"}:${process.env.API_PORT || 4000}`
).replace(/\/$/, "");

const FORWARD_HEADERS = [
  "accept",
  "accept-language",
  "authorization",
  "content-length",
  "content-type",
  "cookie",
  "origin",
  "referer",
  "user-agent",
];

async function proxy(req: NextRequest) {
  const target = `${BACKEND_URL}${req.nextUrl.pathname}${req.nextUrl.search}`;
  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const value = req.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody && body && body.byteLength > 0 ? body : undefined,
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
