import { handleApi } from "../../backend/router.mjs";

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  `http://${process.env.API_HOST || "127.0.0.1"}:${process.env.API_PORT || 4000}`
).replace(/\/$/, "");

// 단독 `next start` 환경(KCloud 기존 systemd 등)에서 :4000 프로세스가 없을 때
// 매 요청마다 연결 실패 로그가 쌓이지 않도록 짧은 재시도 간격을 둡니다.
let fallbackUntil = 0;

export function resetBackendFallback() {
  fallbackUntil = 0;
}

export function getBackendUrl() {
  return BACKEND_URL;
}

export async function forwardToBackend(
  pathname: string,
  search: string,
  init: {
    method: string;
    headers: Headers;
    body?: Uint8Array;
  },
): Promise<Response> {
  const target = `${BACKEND_URL}${pathname}${search}`;
  const now = Date.now();

  if (now >= fallbackUntil) {
    try {
      const forwardHeaders = new Headers(init.headers);
      const internalToken = (process.env.API_INTERNAL_TOKEN || "").trim();
      if (internalToken) {
        forwardHeaders.set("x-snowlog-internal", internalToken);
      }
      const upstream = await fetch(target, {
        method: init.method,
        headers: forwardHeaders,
        body: init.body ? Buffer.from(init.body) : undefined,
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
    } catch {
      fallbackUntil = Date.now() + 15000;
    }
  }

  // :4000 백엔드 프로세스가 아직 별도로 기동되지 않은 환경에서는 동일한 backend/router.mjs를 인프로세스로 폴백 실행합니다.
  const webReq = new Request(target, {
    method: init.method,
    headers: init.headers,
    body: init.body ? Buffer.from(init.body) : undefined,
  });
  const res = await handleApi(webReq);
  const outHeaders = new Headers(res.headers);
  outHeaders.set("x-snowlog-runtime", "in-process");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: outHeaders,
  });
}

export async function fetchBackendJson<T>(path: string): Promise<T | null> {
  try {
    const res = await forwardToBackend(path, "", {
      method: "GET",
      headers: new Headers({ accept: "application/json" }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
