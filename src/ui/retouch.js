import { fill } from "../lib/erase.mjs";
import { findShadows } from "../lib/shadow.mjs";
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

let painter, rest;
// 지운 자리를 AI로 그려 넣습니다. 쓰고 나서 1분이 지나면 메모리를 돌려줍니다.
function paint(data, width, height, mask, progress) {
  clearTimeout(rest);
  painter ??= new Worker(new URL("./lama.worker.js", import.meta.url), {
    type: "module",
  });
  const worker = painter;
  const close = () => {
    worker.terminate();
    if (painter === worker) painter = undefined;
  };
  return new Promise((done, fail) => {
    worker.onmessage = ({ data: m }) => {
      if (m.progress !== undefined) return progress?.(m.progress);
      if (m.filled) {
        rest = setTimeout(close, 60000);
        return done(m.filled);
      }
      close();
      fail(new Error(m.error));
    };
    worker.onerror = (e) => {
      close();
      fail(new Error(e.message || "그리기 도구를 열지 못했어요"));
    };
    worker.postMessage({ data, width, height, mask });
  });
}

/** mask가 1인 곳을 주변에 어울리게 채운 새 사진을 만듭니다. */
export async function eraseMask(photo, mask, progress) {
  if (!mask?.some(Boolean)) return photo;
  const c = await toCanvas(photo),
    g = c.getContext("2d");
  const { data } = g.getImageData(0, 0, c.width, c.height);
  // 오래된 브라우저나 메모리가 모자란 기기에서는 주변 조각을 베껴 채우는 방식으로 대신합니다.
  const filled = await paint(data, c.width, c.height, mask, progress).catch(
    (e) => {
      console.warn("AI 채우기 대신 기본 채우기를 씁니다:", e.message);
      return fill(data, c.width, c.height, mask);
    },
  );
  g.putImageData(new ImageData(filled, c.width, c.height), 0, 0);
  return c.toDataURL("image/jpeg", 0.87);
}

/** 사람을 찾아 지웁니다. 사람이 없으면 mask가 null이고 사진은 그대로입니다. */
export async function erasePeople(photo, progress) {
  tools ??= load();
  let ready;
  try {
    ready = await tools;
  } catch (e) {
    tools = undefined;
    throw e;
  }
  const view = await toCanvas(photo);
  const mask = findPeople(view, ready);
  if (mask) {
    const { width: w, height: h } = view;
    const { data } = view.getContext("2d").getImageData(0, 0, w, h);
    const shadow = findShadows(data, w, h, mask);
    for (let i = 0; i < mask.length; i++) mask[i] ||= shadow[i];
  }
  return { mask, photo: await eraseMask(photo, mask, progress) };
}
