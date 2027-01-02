import { fill } from "../lib/erase.mjs";
import { findPeople } from "../lib/people.mjs";

// 사진에서 사람을 지우는 보정. 사진은 기기 밖으로 나가지 않고, 모델 파일만 내려받습니다.
const MODELS = "https://storage.googleapis.com/mediapipe-models/";
const KEY = "snowlog:erase-people";

export function wantsErase() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}
export function rememberErase(on) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // 저장하지 못하면 이번 등록에서만 기억합니다.
  }
}

let tools;
async function load() {
  const { ImageSegmenter, ObjectDetector } =
    await import("@mediapipe/tasks-vision");
  const files = {
    wasmLoaderPath: new URL(
      "@mediapipe/tasks-vision/vision_wasm_internal.js",
      import.meta.url,
    ).href,
    wasmBinaryPath: new URL(
      "@mediapipe/tasks-vision/vision_wasm_internal.wasm",
      import.meta.url,
    ).href,
  };
  const options = (path) => ({
    baseOptions: { modelAssetPath: MODELS + path, delegate: "CPU" },
    runningMode: "IMAGE",
  });
  const detector = await ObjectDetector.createFromOptions(files, {
    ...options(
      "object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite",
    ),
    categoryAllowlist: ["person"],
  });
  const segmenter = await ImageSegmenter.createFromOptions(files, {
    ...options(
      "image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite",
    ),
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
  return { detector, segmenter };
}

export async function toCanvas(photo) {
  const img = new Image();
  img.src = photo;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0);
  return c;
}

/** mask가 1인 곳을 주변 모습으로 채운 새 사진을 만듭니다. */
export async function eraseMask(photo, mask) {
  if (!mask?.some(Boolean)) return photo;
  const c = await toCanvas(photo),
    g = c.getContext("2d");
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const filled = await fill(data, c.width, c.height, mask);
  g.putImageData(new ImageData(filled, c.width, c.height), 0, 0);
  return c.toDataURL("image/jpeg", 0.87);
}

/** 사람을 찾아 지웁니다. 사람이 없으면 mask가 null이고 사진은 그대로입니다. */
export async function erasePeople(photo) {
  tools ??= load();
  let ready;
  try {
    ready = await tools;
  } catch (e) {
    tools = undefined;
    throw e;
  }
  const mask = findPeople(await toCanvas(photo), ready);
  return { mask, photo: await eraseMask(photo, mask) };
}
