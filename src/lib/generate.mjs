import { character } from "./character.mjs";
import { execFile } from "node:child_process";
import { randomUUID, createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import sharp from "sharp";
import { marker } from "./illustrate.mjs";

const folder = resolve(
  /*turbopackIgnore: true*/ process.env.SNOWLOG_AI_DIR || ".snowlog-ai",
);
const python = join(
  folder,
  process.platform === "win32" ? "lite/Scripts/python.exe" : "lite/bin/python",
);
const script = resolve("scripts/cartoon.py");
const sheet = resolve("public/snowlog-styles.png");
export const ready = () =>
  [
    python,
    script,
    sheet,
    join(folder, "u2netp.onnx"),
    join(folder, "int8-prediction.tflite"),
    join(folder, "int8-transfer.tflite"),
  ].every((f) => existsSync(f));
let samples;
async function referencePixels() {
  if (!samples)
    samples = await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        sharp(sheet)
          .extract({
            left: (i % 3) * 144,
            top: Math.floor(i / 3) * 96,
            width: 144,
            height: 96,
          })
          .resize(256, 256, { fit: "fill" })
          .removeAlpha()
          .raw()
          .toBuffer(),
      ),
    );
  return samples;
}
function transfer(bytes, strength, mode) {
  return new Promise((ok, fail) => {
    const child = execFile(
      python,
      [script, folder, String(strength), mode],
      {
        windowsHide: true,
        encoding: "buffer",
        timeout: 20000,
        maxBuffer: 1024 * 1024,
      },
      (err, out) => (err ? fail(err) : ok(out)),
    );
    child.stdin.on("error", fail);
    child.stdin.end(bytes);
  });
}
// Flatten the scenery separately so the face is identical in both modes.
async function scenery(pixels, raw, strength) {
  const image = sharp(pixels, { raw });
  const radius = Math.max(1, Math.min(raw.width, raw.height) / 155);
  const smooth = await image.blur(radius).raw().toBuffer();
  const result = Buffer.alloc(pixels.length);
  const levels = 10 - strength / 14;
  const { width, height } = raw;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const k = (y * width + x) * 3;
      const luminance = (i) =>
        (smooth[i] + smooth[i + 1] * 2 + smooth[i + 2]) / 4;
      const l = luminance(k);
      const slope =
        Math.hypot(
          x ? l - luminance(k - 3) : 0,
          y ? l - luminance(k - 3 * width) : 0,
        ) * radius;
      const line = Math.min(0.85, Math.max(0, (slope - 14) / 27));
      const tone = (Math.round((l * levels) / 255) * 255) / levels;
      for (let c = 0; c < 3; c++) {
        const flat =
          0.86 * (tone + (smooth[k + c] - l) * 1.65) +
          0.14 * [125, 174, 246][c];
        result[k + c] = Math.max(
          0,
          Math.min(255, Math.round(flat * (1 - line) + [34, 43, 75][c] * line)),
        );
      }
    }
  return result;
}
export async function generate(photo, strength = 45, mode = "subject") {
  const { width, height } = await sharp(photo).metadata();
  const content = await sharp(photo)
    .resize(384, 384, { fit: "fill" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
  const output = await transfer(
    Buffer.concat([content, ...(await referencePixels())]),
    strength,
    mode,
  );
  const n = 384 * 384 * 3;
  const raw = { width, height, channels: 3 };
  const cartoon = await sharp(output.subarray(0, n), {
    raw: { width: 384, height: 384, channels: 3 },
  })
    .resize(width, height, { fit: "fill" })
    .raw()
    .toBuffer();
  const background =
    mode === "full" ? await scenery(cartoon, raw, strength) : null;
  let inked = false;
  {
    const mask = output.subarray(n);
    const area = mask.reduce((total, a) => total + (a > 127), 0) / mask.length;
    if (!Number.isFinite(area) || area < 0.01 || area > 0.96) {
      if (mode === "full") {
        const art = await sharp(background, { raw })
          .jpeg({ quality: 94 })
          .toBuffer();
        return { art, inked, pin: await marker(art) };
      }
      fail(
        "눈사람을 구분하기 어려워요. 사진 전체로 바꾸거나 가까이 찍어 주세요.",
        422,
      );
    }

    const matte = sharp(mask, { raw: { width: 320, height: 320, channels: 1 } })
      .resize(width, height, { fit: "fill" })
      .greyscale();
    const [alpha, soft, source] = await Promise.all([
      matte.clone().blur(0.6).raw().toBuffer(),
      matte
        .clone()
        .blur(Math.max(1.8, Math.min(width, height) * 0.01))
        .raw()
        .toBuffer(),
      sharp(photo).removeAlpha().toColourspace("srgb").raw().toBuffer(),
    ]);
    inked = !!(await character(alpha, source, cartoon, raw, strength));
    for (let i = 0; i < alpha.length; i++) {
      const a = alpha[i] / 255,
        edge =
          Math.min(1, Math.max(0, (0.31 - Math.abs(soft[i] / 255 - 0.5)) * 7)) *
          (inked ? 1 : Math.min(0.95, 0.25 + strength / 100));
      for (let j = 0; j < 3; j++) {
        const k = 3 * i + j;
        const color = (background ?? source)[k] * (1 - a) + cartoon[k] * a;
        cartoon[k] = Math.round(color * (1 - edge) + [25, 21, 40][j] * edge);
      }
    }
  }
  const art = await sharp(cartoon, { raw }).jpeg({ quality: 94 }).toBuffer();
  return { art, inked, pin: await marker(art) };
}
const jobs = (globalThis.snowlogProfiles ??= new Map());
const digest = (photo) => createHash("sha256").update(photo).digest("hex");
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
export function getProfile(uid, id, bytes) {
  const job = jobs.get(id);
  if (!job || job.uid !== uid)
    fail("프로필이 만료됐어요. 다시 시도해 주세요.", 404);
  if (job.digest !== digest(bytes)) fail("현재 사진으로 다시 그려 주세요.");
  return job.output;
}
let active = 0;
export async function startProfile(
  uid,
  bytes,
  strength = 45,
  mode = "subject",
) {
  if (!ready()) fail("이 서버에 그림 모델이 설치되지 않았어요.", 503);
  if (![25, 45, 70].includes(strength)) fail("변환 강도를 확인해 주세요.");
  if (!["subject", "full"].includes(mode)) fail("변환 영역을 확인해 주세요.");
  if (active >= 3) fail("변환 요청이 많아요. 잠시 후 다시 시도해 주세요.", 429);
  active++;
  try {
    const id = randomUUID(),
      output = await generate(bytes, strength, mode);
    if (jobs.size >= 96) jobs.delete(jobs.keys().next().value);
    jobs.set(id, { uid, digest: digest(bytes), output });
    setTimeout(() => jobs.delete(id), 3600000).unref();
    return {
      id,
      inked: output.inked,
      art: "data:image/jpeg;base64," + output.art.toString("base64"),
      pin: "data:image/png;base64," + output.pin.toString("base64"),
    };
  } finally {
    active--;
  }
}
