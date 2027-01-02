import { PROMPT, RESPONSE_SCHEMA, normalize } from "../src/lib/snowmoji.mjs";
import { readSnowman, readSandcastle, matchVisit } from "../src/lib/gemini.mjs";

const WINTER_EXTRA = {
  size: { type: "INTEGER" },
  sun: { type: "NUMBER" },
  shape: { type: "STRING", enum: ["둥근형", "길쭉함"] },
  status: { type: "STRING", enum: ["생존 중", "녹는 중"] },
};

const WINTER_SCHEMA = {
  type: "object",
  properties: Object.fromEntries(
    Object.entries({ ...RESPONSE_SCHEMA.properties, ...WINTER_EXTRA }).map(
      ([k, v]) => [k, { ...v, type: v.type.toLowerCase() }],
    ),
  ),
  required: [...RESPONSE_SCHEMA.required, ...Object.keys(WINTER_EXTRA)],
};

const WINTER_PROMPT =
  PROMPT +
  `
- size는 눈사람의 추정 높이(cm, 1~500), sun은 양지면 1, 그늘이면 0.3입니다.
- shape은 몸의 형태, status는 녹은 정도입니다.`;

function aiServiceUrl() {
  return (process.env.AI_SERVICE_URL || "").trim().replace(/\/$/, "");
}

export function isAiServiceConfigured() {
  return Boolean(aiServiceUrl());
}

export async function checkAiServiceHealth() {
  const baseUrl = aiServiceUrl();
  if (!baseUrl) return false;
  try {
    const res = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function callPythonAi(path, body) {
  const baseUrl = aiServiceUrl();
  if (!baseUrl) return { fallback: true };
  const headers = { "Content-Type": "application/json" };
  const token = (process.env.AI_INTERNAL_TOKEN || "").trim();
  if (token) headers["X-Internal-Token"] = token;
  let res;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(22000),
    });
  } catch (err) {
    // Python AI 서버가 꺼져 있는 환경(단독 VM 등)에서는 Node Gemini 모듈로 무중단 폴백합니다.
    console.warn(
      `[snowlog-api] Python AI 서버 연결 실패(${err?.message || err}) -> 내장 Gemini 폴백`,
    );
    return { fallback: true };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `AI Service ${res.status}`);
  }
  return { fallback: false, data };
}

export async function analyzePhotoWithAi(base64, season = "winter") {
  const isSummer = season === "summer";
  const resp = await callPythonAi("/analyze", {
    imageBase64: base64,
    season: isSummer ? "summer" : "winter",
    ...(isSummer ? {} : { prompt: WINTER_PROMPT, schema: WINTER_SCHEMA }),
  });

  if (!resp.fallback) {
    if (!resp.data.found || !resp.data.result) return null;
    if (isSummer) return resp.data.result;
    const { size, sun, shape, status, rawTraits } = resp.data.result;
    return {
      size,
      sun,
      shape,
      status,
      traits: normalize(rawTraits || {}),
    };
  }

  const reader = isSummer ? readSandcastle : readSnowman;
  return await reader(base64, {
    key: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  });
}

export async function verifyVisitWithAi(
  originalBase64,
  freshBase64,
  subject = "눈사람",
) {
  const resp = await callPythonAi("/verify-visit", {
    originalBase64,
    freshBase64,
    subject,
  });

  if (!resp.fallback) {
    return resp.data.match === true;
  }

  return await matchVisit(originalBase64, freshBase64, {
    key: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    subject,
  });
}
