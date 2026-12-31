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
export async function illustrate(input) {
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
  const accent = [...colors].sort((a, b) => b[1] - a[1])[0]?.[0] || "#f16e52";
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
  const hat = [...hats].sort((a, b) => b[1] - a[1])[0]?.[0] || accent;
  const sky =
    brightness < 90
      ? "#999edb"
      : warmth / count > 12
        ? "#ffbdaf"
        : warmth / count < -24
          ? "#9bcfe9"
          : "#addced";
  const background = await landscape(input);
  return sharp(background)
    .composite([
      {
        input: svg(`
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fff"/></linearGradient>
 <radialGradient id="snow" cx=".35" cy=".3" r=".7"><stop stop-color="white"/><stop offset=".7" stop-color="#f8fcff"/><stop offset="1" stop-color="#c4def6"/></radialGradient></defs>
 <rect width="480" height="320" fill="url(#sky)" opacity=".18"/>

 <path d="M0 272Q76 258 213 269T480 266V320H0" fill="#f0f9ff"/>
 <ellipse cx="240" cy="287" rx="120" ry="15" fill="#cee5f7"/>
 <path d="M183 214L118 159M128 169V143M300 211L362 149M345 166L374 165" stroke="#65443f" stroke-width="8" stroke-linecap="round"/>
 <ellipse cx="240" cy="223" rx="${wide}" ry="71" fill="url(#snow)"/>
 <g transform="translate(${240 + lean} 116) rotate(${lean - 3}) scale(${radius / 61} 1)">
 <circle r="61" fill="url(#snow)"/>
 <g fill="#213049"><circle cx="-27" r="6"/><circle cx="27" r="6"/></g>
 <g fill="#ffadab"><ellipse cx="-27" cy="15" rx="11" ry="6"/><ellipse cx="27" cy="15" rx="11" ry="6"/></g>
 <path d="M-10 26Q0 36 10 26" fill="none" stroke="#23344a" stroke-width="4" stroke-linecap="round"/>
 <path d="M-2 2L20 12L-4 14Q-11 8 -2 2" fill="#ff922d"/>
 <path d="M-60 -29Q-56 -85 0 -85T60 -29Z" fill="${hat}"/><circle cy="-85" r="15" fill="white"/><rect x="-65" y="-43" width="130" height="23" rx="11" fill="${hat}"/></g>
 <path d="M191 166Q240 188 289 166M276 175L293 229" stroke="${accent}" stroke-width="23" stroke-linecap="round" fill="none"/>
 <circle cx="236" cy="211" r="7" fill="#417fa0"/><circle cx="236" cy="242" r="7" fill="#417fa0"/>`),
      },
    ])
    .jpeg({ quality: 91 })
    .toBuffer();
}
export async function marker(input) {
  return sharp(input)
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
const variants = ["art", "pin"];
export async function clearFiles(file) {
  await pending.get(file)?.catch(() => {});
  await Promise.allSettled(
    [file, ...variants.map((v) => file + "." + v)].map((f) => unlink(f)),
  );
}
const pending = new Map();
export async function thumbnail(file, type) {
  const path = type === "pin" ? file + ".pin" : file + ".art";
  try {
    return await readFile(path);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  if (!pending.has(file))
    pending.set(
      file,
      (async () => {
        const art = await illustrate(await readFile(file));
        const pin = await marker(art);
        await writeFile(file + ".art", art);
        await writeFile(file + ".pin", pin);
        return { art, pin };
      })().finally(() => pending.delete(file)),
    );
  return (await pending.get(file))[type];
}
