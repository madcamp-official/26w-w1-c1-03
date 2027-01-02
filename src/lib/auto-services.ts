import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";

type BootState = {
  booted: boolean;
  apiProc: ChildProcess | null;
  aiProc: ChildProcess | null;
  stopping: boolean;
};

const g = globalThis as typeof globalThis & { __snowlogAutoBoot?: BootState };

function findPython(): string | null {
  const candidates =
    process.platform === "win32"
      ? ["python", "py", "python3"]
      : ["python3", "python"];
  for (const cmd of candidates) {
    const res = spawnSync(/*turbopackIgnore: true*/ cmd, ["--version"], {
      stdio: "ignore",
    });
    if (res.status === 0) return cmd;
  }
  return null;
}

async function isHealthy(url: string, timeoutMs = 450): Promise<boolean> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitHealthy(url: string, tries = 30): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    if (await isHealthy(url, 400)) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

export async function startSeparatedServices() {
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (
    process.argv.some(
      (a) => a === "build" || a === "lint" || a === "typegen" || a === "export",
    )
  ) {
    return;
  }
  if (process.env.DISABLE_AUTO_SERVICES === "1") return;

  if (g.__snowlogAutoBoot?.booted) return;
  const state: BootState = (g.__snowlogAutoBoot = {
    booted: true,
    apiProc: null,
    aiProc: null,
    stopping: false,
  });

  const apiHost = process.env.API_HOST || "127.0.0.1";
  const apiPort = process.env.API_PORT || "4000";
  const backendUrl = (
    process.env.BACKEND_URL || `http://${apiHost}:${apiPort}`
  ).replace(/\/$/, "");

  const aiHost = process.env.AI_HOST || "127.0.0.1";
  const aiPort = process.env.AI_PORT || "8000";
  const aiUrl = (
    process.env.AI_SERVICE_URL || `http://${aiHost}:${aiPort}`
  ).replace(/\/$/, "");

  // 이미 별도 백엔드(:4000)가 실행 중(예: npm start 또는 별도 systemd 서비스)이면 중복 기동하지 않습니다.
  if (await isHealthy(`${backendUrl}/health`)) {
    return;
  }

  const cleanup = () => {
    if (state.stopping) return;
    state.stopping = true;
    for (const proc of [state.apiProc, state.aiProc]) {
      if (proc && !proc.killed) {
        try {
          proc.kill("SIGTERM");
        } catch {
          // ignore already-exited child
        }
      }
    }
  };
  process.once("SIGTERM", cleanup);
  process.once("SIGINT", cleanup);
  process.once("exit", cleanup);

  const root = process.cwd();
  const aiScript = join(root, "ai-service", "server.py");
  const apiScript = join(root, "backend", "server.mjs");
  const envArgs = existsSync(join(root, ".env"))
    ? ["--env-file-if-exists=.env"]
    : [];

  let aiEnabled = await isHealthy(`${aiUrl}/health`);
  const pythonCmd =
    !aiEnabled &&
    process.env.DISABLE_AI_SERVICE !== "1" &&
    existsSync(aiScript)
      ? findPython()
      : null;

  // 내부 3계층 프로세스 간 통신 전용 1회성 비밀 토큰 자동 발급 (미설정 시)
  const apiInternalToken =
    (process.env.API_INTERNAL_TOKEN || "").trim() ||
    randomBytes(32).toString("hex");
  const aiInternalToken =
    (process.env.AI_INTERNAL_TOKEN || "").trim() ||
    randomBytes(32).toString("hex");
  process.env.API_INTERNAL_TOKEN = apiInternalToken;

  const childEnv: NodeJS.ProcessEnv = {
    ...process.env,
    API_HOST: apiHost,
    API_PORT: apiPort,
    BACKEND_URL: backendUrl,
    AI_HOST: aiHost,
    AI_PORT: aiPort,
    API_INTERNAL_TOKEN: apiInternalToken,
    AI_INTERNAL_TOKEN: aiInternalToken,
  };

  if (pythonCmd) {
    aiEnabled = true;
    childEnv.AI_SERVICE_URL = aiUrl;
    const spawnAi = (retriesLeft: number) => {
      if (state.stopping) return;
      const proc = spawn(/*turbopackIgnore: true*/ pythonCmd, [aiScript], {
        stdio: "inherit",
        env: childEnv,
      });
      state.aiProc = proc;
      proc.on("exit", (code) => {
        if (!state.stopping && code !== 0 && retriesLeft > 0) {
          setTimeout(() => spawnAi(retriesLeft - 1), 1500);
        }
      });
    };
    spawnAi(2);
  } else if (aiEnabled) {
    childEnv.AI_SERVICE_URL = aiUrl;
  }

  if (existsSync(apiScript)) {
    const spawnApi = (retriesLeft: number) => {
      if (state.stopping) return;
      const proc = spawn(
        /*turbopackIgnore: true*/ process.execPath,
        [...envArgs, apiScript],
        {
          stdio: "inherit",
          env: childEnv,
        },
      );
      state.apiProc = proc;
      proc.on("exit", (code) => {
        if (!state.stopping && code !== 0 && retriesLeft > 0) {
          setTimeout(() => spawnApi(retriesLeft - 1), 1500);
        }
      });
    };
    spawnApi(2);

    // 백엔드가 뜨는 즉시 backend-client 폴백 타이머를 풀어 :4000 HTTP 통신으로 전환합니다.
    void waitHealthy(`${backendUrl}/health`, 30).then(async (ok) => {
      if (!ok) return;
      const { resetBackendFallback } = await import("./backend-client");
      resetBackendFallback();
      console.log(
        `[snowlog-boot] 3계층 분리 서버 연결 완료 (API: ${backendUrl}, AI: ${aiEnabled ? aiUrl : "fallback"})`,
      );
    });
  }
}
