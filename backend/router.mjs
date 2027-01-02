import { base, check, checkRateLimit, failure, json, readSession } from "./core.mjs";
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

    if (
      method === "GET" &&
      (pathname === "/health" || pathname === "/api/health")
    ) {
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
