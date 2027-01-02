import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const mode = process.argv[2] === "start" ? "start" : "dev";
const extraWebArgs = process.argv.slice(3);

const apiHost = process.env.API_HOST || "127.0.0.1";
const apiPort = process.env.API_PORT || "4000";
const backendUrl =
  process.env.BACKEND_URL || `http://${apiHost}:${apiPort}`;

const envFlag = existsSync(resolve(".env")) ? ["--env-file=.env"] : [];
const apiArgs =
  mode === "dev"
    ? ["--watch", ...envFlag, "backend/server.mjs"]
    : [...envFlag, "backend/server.mjs"];

const childEnv = {
  ...process.env,
  API_HOST: apiHost,
  API_PORT: apiPort,
  BACKEND_URL: backendUrl,
  NODE_ENV: mode === "start" ? "production" : process.env.NODE_ENV || "development",
};

const apiProc = spawn(process.execPath, apiArgs, {
  stdio: "inherit",
  env: childEnv,
});

let webProc = null;
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (webProc && !webProc.killed) webProc.kill("SIGTERM");
  if (apiProc && !apiProc.killed) apiProc.kill("SIGTERM");
  setTimeout(() => process.exit(code), 300);
}

apiProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[stack] 백엔드 서버가 종료되었습니다 (code=${code})`);
    shutdown(code ?? 1);
  }
});

async function waitForHealth() {
  const healthUrl = `${backendUrl.replace(/\/$/, "")}/health`;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(healthUrl);
      if (r.ok) return;
    } catch {
      // retry until backend binds
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`백엔드 헬스체크 실패: ${healthUrl}`);
}

waitForHealth()
  .then(() => {
    const nextBin = resolve("node_modules/next/dist/bin/next");
    webProc = spawn(process.execPath, [nextBin, mode, ...extraWebArgs], {
      stdio: "inherit",
      env: childEnv,
    });
    webProc.on("exit", (code) => {
      if (!shuttingDown) {
        console.error(`[stack] 프론트엔드 서버가 종료되었습니다 (code=${code})`);
        shutdown(code ?? 1);
      }
    });
  })
  .catch((err) => {
    console.error("[stack]", err.message);
    shutdown(1);
  });

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
