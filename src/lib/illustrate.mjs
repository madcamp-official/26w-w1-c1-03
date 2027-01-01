import { figure, palettes, validReference } from "./references.mjs";
import { landscape } from "./landscape.mjs";
import sharp from "sharp";
import { readFile, writeFile, unlink } from "node:fs/promises";

// Estimate horizontal snow spans at low resolution. Ignore the ground where
// the white region fills the entire frame. A few dark pixels (eyes, buttons)
// inside a snow span are allowed.
function silhouette(rgb, w, h) {
  const rows = [];
  for (let y = 0; y < h * 0.91; y++) {
    let best = null,
      score = 0,
      start = -1,
      end = -1;
    for (let x = 0; x <= w; x++) {
      const k = 3 * (y * w + x),
        r = rgb[k],
        g = rgb[k + 1],
        b = rgb[k + 2];
      if (
        x < w &&
        Math.min(r, g, b) > 148 &&
        Math.max(r, g, b) - Math.min(r, g, b) < 53
      ) {
        if (start < 0) start = x;
        end = x;
      }
      if (start >= 0 && (x - end > w * 0.035 || x === w)) {
        const width = end - start + 1,
          center = (start + end) / 2;
        const value = width - Math.abs(center - w / 2) * 0.85;
        if (
          width > w * 0.09 &&
          width < w * 0.85 &&
          start > 1 &&
          end < w - 2 &&
          value > score
        ) {
          best = { y, width, center };
          score = value;
        }
        start = -1;
      }
    }
    if (best) rows.push(best);
  }
  if (rows.length < h * 0.24) return null;
  const median = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const head = rows.slice(0, Math.ceil(rows.length * 0.38)),
    body = rows.slice(Math.floor(rows.length * 0.58));
  const top = median(head.map((r) => r.width)),
    bottom = median(body.map((r) => r.width));
  const x = median(head.map((r) => r.center)),
    base = median(body.map((r) => r.center));
  if (Math.abs(x - base) > w * 0.21 || top > bottom * 1.55) return null;
  return {
    lean: Math.round(((x - base) / w) * 90),
    radius: Math.round(Math.min(70, Math.max(44, (top / bottom) * 80))),
    wide: Math.round(Math.min(104, Math.max(62, (bottom / rows.length) * 120))),
  };
}
const shades = [
  "#223651",
  "#3f6080",
  "#658fa7",
  "#8cb4ce",
  "#aacfe8",
  "#c4def6",
  "#dbedff",
  "#eff8ff",
  "#ffffff",
];
function pigment(r, g, b) {
  const high = Math.max(r, g, b),
    low = Math.min(r, g, b);
  if (high - low < 42)
    return shades[Math.round(((r * 0.27 + g * 0.55 + b * 0.18) / 255) * 8)];
  if (high === r)
    return g > b * 1.4
      ? g > r * 0.72
        ? "#ffc245"
        : "#ff902c"
      : b > g * 1.5
        ? "#ec72a3"
        : "#f35d58";
  if (high === g) return b > r ? "#30aeaa" : "#62ac72";
  return r > g ? "#946ad9" : g > r * 1.5 ? "#4daada" : "#5673d2";
}

function nearest(color) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const target = rgb(color);
  const distances = palettes.map(([, , scarf]) =>
    rgb(scarf).reduce((sum, c, j) => sum + (c - target[j]) ** 2, 0),
  );
  return distances.indexOf(Math.min(...distances));
}
export async function illustrate(input, reference = null) {
  return (await renderProfile(input, reference)).art;
}
export async function renderProfile(input, reference = null) {
  if (reference !== null && !validReference(reference))
    throw new RangeError("Unknown illustration");

  const {
    data,
    info: { width: w, height: h },
  } = await sharp(input)
    .resize(360, 360, { fit: "inside" })
    .removeAlpha()
    .toColourspace("srgb")
    .blur(1.1)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pose = silhouette(data, w, h);
  let light = 0,
    balance = 0,
    warmth = 0;
  const colors = new Map();
  // Use only aggregate features, never the photo pixels, in public artwork.
  const hats = new Map();
  for (let n = 0; n < data.length; n += 3) {
    const r = data[n],
      g = data[n + 1],
      b = data[n + 2],
      ink = pigment(r, g, b);
    const x = ((n / 3) % w) / w,
      y = n / 3 / w / h;
    if (x > 0.38 && x < 0.62 && y > 0.32 && y < 0.63 && !shades.includes(ink))
      colors.set(
        ink,
        (colors.get(ink) || 0) +
          Math.max(0, Math.max(r, g, b) - Math.min(r, g, b) - 45),
      );
    const l = (r + 2 * g + b) / 4;
    light += l;
    balance += (x - 0.5) * l;
    warmth += r - b;
    if (
      y < 0.32 &&
      x > 0.4 &&
      x < 0.6 &&
      Math.min(r, g, b) < 120 &&
      !shades.includes(ink)
    )
      hats.set(
        ink,
        (hats.get(ink) || 0) +
          Math.max(0, Math.max(r, g, b) - Math.min(r, g, b) - 45),
      );
  }
  const accent = [...colors].sort((a, b) => b[1] - a[1])[0]?.[0];
  const flakes = Array.from(
    { length: 46 },
    (_, i) =>
      `<circle cx="${(i * 137) % 480}" cy="${(i * i * 31) % 304}" r="${(i % 4) + 1}" opacity=".75" fill="white"/>`,
  ).join("");
  const svg = (body) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 480 320">${body}${flakes}</svg>`,
    );
  const count = w * h,
    brightness = light / count;
  const { lean, radius, wide } = pose || {
    lean: Math.round(12 * Math.tanh(balance / count / 6)),
    radius: Math.round(50 + brightness * 0.07),
    wide: Math.round(70 + brightness * 0.09),
  };
  const hat = [...hats].sort((a, b) => b[1] - a[1])[0]?.[0];
  const index =
    reference ??
    (accent
      ? nearest(accent)
      : brightness < 90
        ? 4
        : warmth / count > 12
          ? 3
          : hat
            ? nearest(hat)
            : 0);
  const [sky, tree] = palettes[index];
  const background = await landscape(input, tree);
  const art = await sharp(background)
    .composite([
      {
        input: svg(`
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fff"/></linearGradient>
 <radialGradient id="b${index}" cx=".35" cy=".3" r=".7"><stop stop-color="white"/><stop offset=".7" stop-color="#f8fcff"/><stop offset="1" stop-color="#c4def6"/></radialGradient></defs>
 <rect width="480" height="320" fill="url(#sky)" opacity=".32"/>

 <path d="M0 272Q76 258 213 269T480 266V320H0" fill="#f0f9ff"/>
 <ellipse cx="240" cy="287" rx="120" ry="15" fill="#cee5f7"/>
 ${figure(index, { lean, radius, wide, hat: reference == null ? hat : undefined, accent })}`),
      },
    ])
    .jpeg({ quality: 91 })
    .toBuffer();
  return { art, index };
}
export async function marker(input) {
  const { width, height } = await sharp(input).metadata();
  const side = Math.min(width, height);
  return sharp(input)
    .extract({
      width: side,
      height: side,
      left: Math.round((width - side) / 2),
      top: Math.round((height - side) * 0.18),
    })
    .resize(128, 128)
    .composite([
      {
        input: Buffer.from(
          '<svg width="128" height="128"><circle cx="64" cy="64" r="60" stroke="white" stroke-width="6" fill="transparent"/><circle cx="64" cy="64" r="57" fill="white"/></svg>',
        ),
        blend: "dest-in",
      },
      {
        input: Buffer.from(
          '<svg width="128" height="128"><circle cx="64" cy="64" r="60" stroke="white" stroke-width="6" fill="none"/></svg>',
        ),
      },
    ])
    .png()
    .toBuffer();
}
const variants = ["art", "pin", "ref2.art", "ref2.pin", "ai.art", "ai.pin"];
export async function clearFiles(file) {
  await pending.get(file)?.catch(() => {});
  await Promise.allSettled(
    [file, ...variants.map((v) => file + "." + v)].map((f) => unlink(f)),
  );
}
const pending = new Map();
export async function thumbnail(file, type, reference = null) {
  try {
    return await readFile(file + (type === "pin" ? ".ai.pin" : ".ai.art"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  const path = file + (type === "pin" ? ".ref2.pin" : ".ref2.art");
  try {
    return await readFile(path);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  if (!pending.has(file))
    pending.set(
      file,
      (async () => {
        const art = await illustrate(await readFile(file), reference);
        const pin = await marker(art);
        await writeFile(file + ".ref2.art", art);
        await writeFile(file + ".ref2.pin", pin);
        return { art, pin };
      })().finally(() => pending.delete(file)),
    );
  return (await pending.get(file))[type];
}
