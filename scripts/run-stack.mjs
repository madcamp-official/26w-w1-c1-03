import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const mode = process.argv[2] === "start" ? "start" : "dev";
const extraWebArgs = process.argv.slice(3);

const apiHost = process.env.API_HOST || "127.0.0.1";
const apiPort = process.env.API_PORT || "4000";
const backendUrl =
  process.env.BACKEND_URL || `http://${apiHost}:${apiPort}`;

const aiHost = process.env.AI_HOST || "127.0.0.1";
const aiPort = process.env.AI_PORT || "8000";
const defaultAiUrl = `http://${aiHost}:${aiPort}`;

function findPython() {
  for (const cmd of process.platform === "win32"
    ? ["python", "py", "python3"]
    : ["python3", "python"]) {
    const res = spawnSync(cmd, ["--version"], { stdio: "ignore" });
    if (res.status === 0) return cmd;
  }
  return null;
}

const pythonCmd =
  process.env.DISABLE_AI_SERVICE === "1" ? null : findPython();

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
  AI_HOST: aiHost,
  AI_PORT: aiPort,
  ...(pythonCmd
    ? { AI_SERVICE_URL: process.env.AI_SERVICE_URL || defaultAiUrl }
    : {}),
  NODE_ENV:
    mode === "start" ? "production" : process.env.NODE_ENV || "development",
};

let aiProc = null;
let apiProc = null;
let webProc = null;
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const p of [webProc, apiProc, aiProc]) {
    if (p && !p.killed) p.kill("SIGTERM");
  }
  setTimeout(() => process.exit(code), 300);
}

async function waitForHealth(url, label) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {
      // retry until service binds
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  console.warn(`[stack] ${label} 헬스체크 대기 시간 초과: ${url}`);
  return false;
}

async function boot() {
  if (pythonCmd && existsSync(resolve("ai-service/server.py"))) {
    aiProc = spawn(pythonCmd, ["ai-service/server.py"], {
      stdio: "inherit",
      env: childEnv,
    });
    aiProc.on("exit", (code) => {
      if (!shuttingDown) {
        console.warn(
          `[stack] Python AI 서버가 종료되었습니다 (code=${code}) — 백엔드 내장 폴백으로 계속 실행합니다.`,
        );
      }
    });
    await waitForHealth(
      `${(childEnv.AI_SERVICE_URL || defaultAiUrl).replace(/\/$/, "")}/health`,
      "Python AI 서버",
    );
  }

  apiProc = spawn(process.execPath, apiArgs, {
    stdio: "inherit",
    env: childEnv,
  });
  apiProc.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[stack] 백엔드 서버가 종료되었습니다 (code=${code})`);
      shutdown(code ?? 1);
    }
  });

  const apiReady = await waitForHealth(
    `${backendUrl.replace(/\/$/, "")}/health`,
    "백엔드 API 서버",
  );
  if (!apiReady) {
    shutdown(1);
    return;
  }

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
}

boot().catch((err) => {
  console.error("[stack]", err.message);
  shutdown(1);
});

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
