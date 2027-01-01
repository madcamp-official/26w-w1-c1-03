// Infer two snowballs from the segmented region.
// Keep the neural render if the foreground doesn't resemble a snowman.
function measure(mask, rgb, width, height) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    let l = width,
      r = -1,
      count = 0;
    for (let x = 0; x < width; x++)
      if (mask[y * width + x] > 145) {
        l = Math.min(l, x);
        r = x;
        count++;
      }
    if (count > width * 0.025)
      rows.push({ y, c: (l + r) / 2, w: r - l + 1, count });
  }
  if (rows.length < height * 0.2) return;
  const top = rows[0].y,
    end = rows.at(-1).y,
    H = end - top;
  const peak = (arr) => arr.reduce((a, b) => (a.w > b.w ? a : b));
  const segment = (a, b) => rows.filter((row) => row.y >= a && row.y < b);
  const upper = segment(top + H * 0.12, top + H * 0.43),
    lower = segment(top + H * 0.61, top + H * 0.93);
  if (!upper.length || !lower.length) return;
  const crown = peak(upper),
    body = peak(lower);
  const between = segment(
    Math.max(crown.y + 1, top + 0.29 * H),
    Math.min(body.y, top + 0.68 * H),
  );
  if (!between.length) return;
  const neck = between.reduce((a, b) => (a.w < b.w ? a : b));
  const D = crown.w;
  if (
    D / H > 1.4 ||
    D / H < 0.18 ||
    Math.abs(body.c - crown.c) > D * 0.55 ||
    crown.count < D * 0.7
  )
    return;

  return { D, body, neck: neck.y, top, end, cx: crown.c };
}

import sharp from "sharp";
const clamp = (v) => Math.max(0, Math.min(1, v));

// Trace the source in its own coordinates. Use two spatial scales to distinguish
// small marks (brows, pupils, mouth corners) from broad shading on the snow.
export async function character(mask, source, cartoon, raw, strength) {
  const { width, height } = raw;
  const pose = measure(mask, source, width, height);
  if (!pose) return false;
  const { D, body, neck, top, end, cx } = pose;
  const line = "#232138";
  const vector = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
 <rect width="100%" height="100%" fill="#f8fcff"/>
 <g transform="translate(${body.c} ${neck}) scale(${body.w / 100} ${(end - neck) / 100})">
 <path d="M-70 -15H75V120H-60L-65 45 Q-33 98 6 80 Q38 68 22 21 Q-2 36 -42 10Z" fill="#abd2f6"/>
 <path d="M-60 -15H65V-2Q2 50 -60 4Z" fill="#779ed8"/>
 </g>
 <g transform="translate(${cx} ${top}) scale(${D / 100} ${(neck - top) / 100})">
 <path d="M-52 60 Q-22 109 22 78 Q48 54 21 -8 L64 -5V83 Q11 118 -47 98Z" fill="#b7dcff"/>
 <path d="M-60 80Q0 120 60 81" fill="none" stroke="${line}" stroke-width="2.6"/>
 </g>
</svg>`;
  const light = sharp(source, { raw }).greyscale();
  const [base, fine, local] = await Promise.all([
    sharp(Buffer.from(vector)).removeAlpha().raw().toBuffer(),
    light
      .clone()
      .blur(Math.max(0.65, D * 0.006))
      .raw()
      .toBuffer(),
    light
      .clone()
      .blur(Math.max(2, D * 0.05))
      .raw()
      .toBuffer(),
  ]);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const k = p * 3;
    const high = Math.max(source[k], source[k + 1], source[k + 2]);
    const low = Math.min(source[k], source[k + 1], source[k + 2]);
    const detail = local[p] - fine[p];
    const face = p / width > top + (neck - top) * 0.22 && p / width < neck;
    const darkness = clamp(((face ? 110 : 88) - fine[p]) / 32);
    const ink = Math.max(
      darkness,
      clamp((detail - (face ? 20 : 46)) / 26) * clamp((167 - fine[p]) / 42),
    );
    const shadow = clamp((detail - (face ? 12 : 28)) / 16);
    const color = clamp((high - low - 49) / 32);
    const amount = 0.83 + strength * 0.0024;
    for (let j = 0; j < 3; j++) {
      const paper = base[k + j] * amount + cartoon[k + j] * (1 - amount);
      const fill = paper * (1 - shadow) + [148, 183, 222][j] * shadow;
      const drawn = fill * (1 - ink) + [33, 34, 56][j] * ink;
      cartoon[k + j] = Math.round(drawn * (1 - color) + cartoon[k + j] * color);
    }
  }
  return true;
}
