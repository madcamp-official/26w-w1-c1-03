import { base, check, checkRateLimit, failure, isAdmin, json, readSession } from "./core.mjs";
import { checkAiServiceHealth, isAiServiceConfigured } from "./ai-client.mjs";
import { getTideDiagnostics } from "../src/lib/tide.mjs";
import { handleAuthGet, handleAuthWrite } from "./routes/auth.mjs";
import { handlePhotoGet } from "./routes/photos.mjs";
import { handleSharesGet, handleSharesWrite } from "./routes/shares.mjs";
import { handleBoardGet, handleBoardWrite } from "./routes/board.mjs";
import { handlePostsGet, handlePostsWrite } from "./routes/posts.mjs";
import { handleReportsGet, handleReportsWrite } from "./routes/reports.mjs";

export async function handleApi(req) {
  try {
    const url = new URL(req.url);
    const pathname = url.pathname;
    const method = req.method;

    // 내부 프로세스(127.0.0.1) 생존 확인용 /health
    if (method === "GET" && pathname === "/health") {
      return json({ ok: true, service: "snowlog-api" });
    }

    if (method === "GET" && pathname === "/api/health") {
      checkRateLimit("health", req, 30, 60000);
      const session = await readSession(req);
      // 익명 외부 요청에는 서버 내부 진단 정보(오류/업타임/AI 구성)를 노출하지 않습니다.
      if (!isAdmin(session.user)) {
        return json({ ok: true });
      }
      const aiHealthy = await checkAiServiceHealth();
      const { lastMarineError } = getTideDiagnostics();
      return json({
        ok: true,
        service: "snowlog-api",
        aiConfigured: isAiServiceConfigured(),
        aiService: aiHealthy,
        tideError: lastMarineError,
        uptime: Math.round(process.uptime()),
      });
    }

    if (!pathname.startsWith("/api/")) {
      return failure({ status: 404, message: "경로 없음" });
    }

    const path = pathname.slice(5);
    const params = Object.fromEntries(url.searchParams);
    const [kind, id, action, subId] = path.split("/");
    const session = await readSession(req);
    const ctx = { req, method, path, kind, id, action, subId, params, session };

    if (method === "GET") {
      if (path === "area") {
        checkRateLimit("area", req, 30, 60000);
      } else if (path === "places") {
        checkRateLimit("places", req, 30, 60000);
      } else if (path === "notifications") {
        checkRateLimit("notif", req, 60, 60000);
      } else if (kind === "shares") {
        checkRateLimit("shares-get", req, 40, 60000);
      } else if (kind === "forecast" || path === "countdown") {
        checkRateLimit("forecast-get", req, 45, 60000);
      } else if (kind === "posts" && id) {
        checkRateLimit("post-detail", req, 60, 60000);
      } else if (kind === "photo") {
        checkRateLimit("photo-get", req, 180, 60000);
      }
      const res =
        (await handleAuthGet(ctx)) ??
        (await handlePhotoGet(ctx)) ??
        (await handleSharesGet(ctx)) ??
        (await handleBoardGet(ctx)) ??
        (await handleReportsGet(ctx)) ??
        (await handlePostsGet(ctx));
      if (res) return res;
    } else {
      check(req.headers.get("origin") === base, "BASE_URL을 확인하세요", 403);
      if (method === "POST" && path === "guest") {
        checkRateLimit("guest", req, 8, 60000);
      } else if (method === "POST" && path === "auth/login") {
        checkRateLimit("local-login", req, 10, 600000);
      } else if (method === "POST" && path === "auth/register") {
        checkRateLimit("local-register", req, 6, 600000);
      } else if (method === "POST" && path === "me/password") {
        checkRateLimit("pw-change", req, 8, 600000);
      } else if (method === "POST" && path === "reports") {
        checkRateLimit("reports", req, 10, 600000);
      } else if (method === "POST" && path === "analyze") {
        checkRateLimit("ai-analyze-min", req, 6, 60000);
        checkRateLimit("ai-analyze-hr", req, 25, 3600000);
      } else if (method === "POST" && path === "posts") {
        checkRateLimit("post-create-min", req, 6, 60000);
        checkRateLimit("post-create-hr", req, 25, 3600000);
      } else if (method === "POST" && path === "shares") {
        checkRateLimit("shares-min", req, 8, 60000);
        checkRateLimit("shares-hr", req, 30, 3600000);
      } else {
        checkRateLimit("write", req, 60, 60000);
      }
      const res =
        (await handleAuthWrite(ctx)) ??
        (await handleSharesWrite(ctx)) ??
        (await handleBoardWrite(ctx)) ??
        (await handleReportsWrite(ctx)) ??
        (await handlePostsWrite(ctx));
      if (res) return res;
    }

    return failure({ status: 404, message: "경로 없음" });
  } catch (e) {
    return failure(e);
  }
}
