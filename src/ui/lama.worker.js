import * as ort from "onnxruntime-web/wasm";
import { areas, repaint, waves } from "../lib/lama.mjs";

// 계산이 몇 초 걸려 화면이 멈추지 않도록 따로 돌립니다.
const MODEL = "/models/lama-6bit.onnx.gz";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {
  wasm: new URL("onnxruntime-web/ort-wasm-simd-threaded.wasm", import.meta.url)
    .href,
};

async function download() {
  const res = await fetch(new URL(MODEL, self.location.origin));
  if (!res.ok) throw new Error("모델을 내려받지 못했어요 " + res.status);
  const total = Number(res.headers.get("content-length"));
  const parts = [];
  let got = 0;
  for (const reader = res.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (total) postMessage({ progress: Math.min(1, got / total) });
  }
  const file = new Blob(parts);
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  // 중간 서버가 이미 압축을 풀어 보냈으면 그대로 씁니다.
  const body =
    head[0] === 0x1f && head[1] === 0x8b
      ? new Response(file.stream().pipeThrough(new DecompressionStream("gzip")))
      : new Response(file);
  return new Uint8Array(await body.arrayBuffer());
}

const run = async ({ image, mask, size }) => {
  const feeds = {
    image: new ort.Tensor("float32", image, [1, 3, size, size]),
    mask: new ort.Tensor("float32", mask, [1, 1, size, size]),
  };
  for (const [name, { data, dims }] of Object.entries(waves(size / 8)))
    feeds[name] = new ort.Tensor("float32", data, dims);
  const { out } = await session.run(feeds);
  return out.data;
};

// 크게 그릴수록 선명하지만 느립니다. 작은 그림으로 기기 속도를 재서 크기를 정합니다.
const TRY = 128,
  SMALL = 256,
  LARGE = 512,
  BUDGET = 8000;
let session, pace;

async function open() {
  session = await ort.InferenceSession.create(await download(), {
    executionProviders: ["wasm"],
  });
  const start = performance.now();
  await run({
    image: new Float32Array(3 * TRY * TRY),
    mask: new Float32Array(TRY * TRY).fill(1),
    size: TRY,
  });
  pace = (performance.now() - start) / TRY ** 2;
}

onmessage = async ({ data: { data, width, height, mask } }) => {
  try {
    if (!pace) await open();
    const count = areas(mask, width, height).length;
    const side = Math.sqrt(BUDGET / count / pace);
    const most = Math.min(LARGE, Math.max(SMALL, Math.floor(side / 64) * 64));
    const filled = await repaint(data, width, height, mask, run, most);
    postMessage({ filled }, [filled.buffer]);
  } catch (e) {
    postMessage({ error: String(e?.message || e) });
  }
};
