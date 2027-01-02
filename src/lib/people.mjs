import { grow } from "./erase.mjs";

// 사람이라고 이만큼 확신할 때만 지웁니다. 낮추면 눈사람을 사람으로 잘못 지울 수 있습니다.
const SURE = 0.5;
// 윤곽 모델은 자르는 틀이 조금만 달라져도 답이 바뀌어, 여러 틀로 본 값을 평균 냅니다.
const FRAMES = [0.05, 0.12, 0.2, 0.3];
// 배경일 확률이 이보다 낮으면 사람으로 봅니다.
const BACKGROUND = 0.6;
// 장화나 어두운 바지는 모델이 자주 놓칩니다. 눈 색이 아닌 곳은 이 값까지 사람으로 봅니다.
const DOUBT = 0.88;
// 군중 사진에서 너무 오래 걸리지 않게 확실한 사람부터 이만큼만 지웁니다.
const MOST = 8;

const sheet = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

// 사진 전체에서 사람이 보이면, 나눠서 한 번 더 살펴 겹쳐 선 사람까지 찾습니다.
// 처음부터 나눠 보면 눈사람만 있는 사진에서 눈사람을 사람으로 잘못 보는 일이 있습니다.
function findBoxes(photo, detector) {
  const { width: w, height: h } = photo;
  const look = (left, top, wide, tall) => {
    const part = sheet(wide, tall);
    part.getContext("2d").drawImage(photo, -left, -top);
    return detector
      .detect(part)
      .detections.filter(
        ({ categories: [c] }) => c.categoryName === "person" && c.score >= SURE,
      )
      .map(({ boundingBox: b }) => ({
        originX: b.originX + left,
        originY: b.originY + top,
        width: b.width,
        height: b.height,
      }));
  };
  const all = look(0, 0, w, h);
  if (!all.length) return [];
  const side = Math.round(Math.min(w, h) * 0.75),
    right = w - side,
    low = h - side;
  for (const [x, y] of [
    [0, 0],
    [right, 0],
    [0, low],
    [right, low],
    [right >> 1, low >> 1],
  ])
    all.push(...look(x, y, side, side));
  const shared = (a, b) =>
    Math.max(
      0,
      Math.min(a.originX + a.width, b.originX + b.width) -
        Math.max(a.originX, b.originX),
    ) *
    Math.max(
      0,
      Math.min(a.originY + a.height, b.originY + b.height) -
        Math.max(a.originY, b.originY),
    );
  // 큰 네모 안에 거의 다 들어가는 네모는 같은 사람으로 봅니다.
  const kept = [];
  for (const b of all.sort((a, b) => b.width * b.height - a.width * a.height))
    if (!kept.some((k) => shared(k, b) > 0.7 * b.width * b.height))
      kept.push(b);
  return kept;
}

// 사진에서 밝고 색이 옅은 곳은 눈으로 봅니다.
function snowy(photo) {
  const { width: w, height: h } = photo;
  const { data } = photo.getContext("2d").getImageData(0, 0, w, h);
  const bright = (i) => Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const some = [];
  for (let i = 0; i < w * h; i += 37) some.push(bright(i));
  const white = some.sort((a, b) => a - b)[Math.floor(some.length * 0.95)];
  return (i) => {
    const high = bright(i),
      low = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    return high > 0.55 * white && high - low < 0.3 * high;
  };
}

/**
 * 사진(canvas)에서 사람이 있는 곳을 1로 표시합니다. 사람이 없으면 null입니다.
 * 윤곽 모델만 쓰면 눈사람도 사람으로 보므로, 먼저 사람 찾기 모델이 짚은 자리 안에서만 윤곽을 땁니다.
 */
export function findPeople(photo, { detector, segmenter }) {
  const { width: w, height: h } = photo;
  const people = findBoxes(photo, detector);
  if (!people.length) return null;
  const snow = snowy(photo);
  const mask = new Uint8Array(w * h);
  for (const b of people.slice(0, MOST)) {
    const frame = (pad) => {
      const m = pad * Math.max(b.width, b.height);
      const left = Math.max(0, Math.floor(b.originX - m)),
        top = Math.max(0, Math.floor(b.originY - m)),
        right = Math.min(w, Math.ceil(b.originX + b.width + m)),
        bottom = Math.min(h, Math.ceil(b.originY + b.height + m));
      return { left, top, wide: right - left, tall: bottom - top };
    };
    const near = frame(0.12);
    if (near.wide < 2 || near.tall < 2) continue;
    const back = new Float32Array(near.wide * near.tall);
    for (const pad of FRAMES) {
      const { left, top, wide, tall } = frame(pad);
      const part = sheet(wide, tall);
      part.getContext("2d").drawImage(photo, -left, -top);
      const found = segmenter.segment(part);
      const [{ width, height }] = found.confidenceMasks,
        p = found.confidenceMasks[0].getAsFloat32Array();
      for (let y = 0; y < near.tall; y++)
        for (let x = 0; x < near.wide; x++) {
          const u = x + near.left - left,
            v = y + near.top - top;
          // 좁은 틀 밖은 배경으로 봅니다.
          const inside = u >= 0 && v >= 0 && u < wide && v < tall;
          back[y * near.wide + x] += inside
            ? p[
                Math.floor((v * height) / tall) * width +
                  Math.floor((u * width) / wide)
              ]
            : 1;
        }
      found.close();
    }
    for (let i = 0; i < back.length; i++) {
      const x = near.left + (i % near.wide),
        y = near.top + ((i / near.wide) | 0),
        o = y * w + x,
        p = back[i] / FRAMES.length;
      const inBox =
        x >= b.originX &&
        y >= b.originY &&
        x < b.originX + b.width &&
        y < b.originY + b.height;
      if (p < BACKGROUND || (p < DOUBT && inBox && !snow(o))) mask[o] = 1;
    }
  }
  if (!mask.some(Boolean)) return null;
  // 옷깃이나 머리카락이 테두리로 남지 않게 조금 넓힙니다.
  return grow(mask, w, h, Math.max(2, Math.round(Math.max(w, h) * 0.012)));
}
