import { PROMPT, RESPONSE_SCHEMA, normalize } from "./snowmoji.mjs";

const extra = {
  size: { type: "INTEGER" },
  sun: { type: "NUMBER" },
  shape: { type: "STRING", enum: ["둥근형", "길쭉함"] },
  status: { type: "STRING", enum: ["생존 중", "녹는 중"] },
};
const schema = {
  type: "object",
  properties: Object.fromEntries(
    Object.entries({ ...RESPONSE_SCHEMA.properties, ...extra }).map(
      ([k, v]) => [k, { ...v, type: v.type.toLowerCase() }],
    ),
  ),
  required: [...RESPONSE_SCHEMA.required, ...Object.keys(extra)],
};
const question =
  PROMPT +
  `
- size는 눈사람의 추정 높이(cm, 1~500), sun은 양지면 1, 그늘이면 0.3입니다.
- shape은 몸의 형태, status는 녹은 정도입니다.`;

// 한 번의 요청으로 캐릭터 특징과 융해 계산에 쓸 값을 함께 읽습니다.
// 눈사람이 없으면 null, 읽지 못하면 예외를 냅니다.
export async function readSnowman(data, { key, model, request = fetch }) {
  const r = await request(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: question },
              { inline_data: { mime_type: "image/jpeg", data } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
        },
      }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!r.ok) throw Error("Gemini " + r.status);
  const a = JSON.parse(
    (await r.json()).candidates[0].content.parts.find(
      (x) => x.text && !x.thought,
    ).text,
  );
  if (a.isSnowman !== true) return null;
  return {
    size: Math.min(500, Math.max(1, Math.round(Number(a.size)) || 50)),
    sun: a.sun == 1 ? 1 : 0.3,
    shape: a.shape === "길쭉함" ? a.shape : "둥근형",
    status: a.status === "녹는 중" ? a.status : "생존 중",
    traits: normalize(a),
  };
}
