import { timingSafeEqual } from "node:crypto";
import dns from "node:dns";
import http from "node:http";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { handleApi } from "./router.mjs";
import { base, env } from "./core.mjs";
import { db } from "./db.mjs";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // ignore
}

const gzipAsync = promisify(gzip);

const HOST = env.API_HOST || "127.0.0.1";
const PORT = Number(env.API_PORT || 4000);
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set(
  [base, ...(env.CORS_ORIGIN ? env.CORS_ORIGIN.split(",") : [])]
    .map((s) => s.trim())
    .filter(Boolean),
);

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("파일이 너무 큽니다"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function hasValidInternalToken(req) {
  const expected = (env.API_INTERNAL_TOKEN || "").trim();
  if (!expected) return true;
  const raw = req.headers["x-snowlog-internal"];
  const provided = Array.isArray(raw) ? raw[0] : String(raw || "");
  const a = Buffer.from(expected);
  const b = Buffer.from(provided.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    );
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    res.setHeader("Access-Control-Max-Age", "600");
    res.statusCode = 204;
    res.end();
    return;
  }

  const reqPath = (req.url || "/").split("?")[0];
  if (reqPath !== "/health" && !hasValidInternalToken(req)) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "인증되지 않은 내부 요청입니다." }));
    return;
  }
  if (reqPath === "/health" || reqPath === "/api/health") {
    res.setHeader("x-snowlog-runtime", "separated");
  }

  try {
    const url = `http://${req.headers.host || `${HOST}:${PORT}`}${req.url || "/"}`;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }

    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    const body = hasBody ? await readBody(req) : undefined;
    const webReq = new Request(url, {
      method: req.method,
      headers,
      body: hasBody && body.length > 0 ? body : undefined,
    });

    const webRes = await handleApi(webReq);
    res.statusCode = webRes.status;

    const setCookies =
      typeof webRes.headers.getSetCookie === "function"
        ? webRes.headers.getSetCookie()
        : [];
    webRes.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") return;
      res.setHeader(key, value);
    });
    if (setCookies.length) {
      res.setHeader("Set-Cookie", setCookies);
    }

    const buf = Buffer.from(await webRes.arrayBuffer());
    const contentType = webRes.headers.get("content-type") || "";
    const acceptEnc = String(req.headers["accept-encoding"] || "");
    if (
      buf.length >= 1024 &&
      acceptEnc.includes("gzip") &&
      (contentType.includes("application/json") || contentType.startsWith("text/"))
    ) {
      const compressed = await gzipAsync(buf, { level: 6 });
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Length", String(compressed.length));
      const existingVary = res.getHeader("Vary");
      res.setHeader(
        "Vary",
        existingVary ? `${existingVary}, Accept-Encoding` : "Accept-Encoding",
      );
      res.end(compressed);
      return;
    }
    res.end(buf);
  } catch (e) {
    const status = e?.status || 500;
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        error: e?.status ? e.message : "백엔드 서버 처리 중 오류가 발생했습니다.",
      }),
    );
  }
});

// Slowloris 등 느린 연결 점유 방지
server.requestTimeout = 30000;
server.headersTimeout = 10000;
server.keepAliveTimeout = 5000;

server.listen(PORT, HOST, () => {
  console.log(`[snowlog-api] 백엔드 API 서버 실행 중: http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.end().catch(() => {}).finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
