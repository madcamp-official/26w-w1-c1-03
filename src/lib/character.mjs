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
  const line = "#19152b";
  const vector = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
 <rect width="100%" height="100%" fill="#f8fcff"/>
 <g transform="translate(${body.c} ${neck}) scale(${body.w / 100} ${(end - neck) / 100})">
 <path d="M-70 -15H75V120H-60L-65 45 Q-33 98 6 80 Q38 68 22 21 Q-2 36 -42 10Z" fill="#82c9ff"/>
 <path d="M-60 -15H65V-2Q2 50 -60 4Z" fill="#518fdb"/>
 </g>
 <g transform="translate(${cx} ${top}) scale(${D / 100} ${(neck - top) / 100})">
 <path d="M-52 60 Q-22 109 22 78 Q48 54 21 -8 L64 -5V83 Q11 118 -47 98Z" fill="#97d9ff"/>
 <path d="M-60 80Q0 120 60 81" fill="none" stroke="${line}" stroke-width="3.1"/>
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
  const {
    ink: marks,
    accents,
    eyeInk,
  } = faceInk(mask, fine, local, width, pose, strength);
  const eyes = await sharp(eyeInk, { raw: { width, height, channels: 1 } })
    .greyscale()
    .blur(Math.max(1.8, D * 0.024))
    .raw()
    .toBuffer();
  const smooth = await sharp(marks, { raw: { width, height, channels: 1 } })
    .greyscale()
    .blur(Math.max(1, D * 0.01))
    .raw()
    .toBuffer();
  const overlay = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${accents}</svg>`,
    ),
  )
    .ensureAlpha()
    .raw()
    .toBuffer();
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const k = p * 3;
    const high = Math.max(source[k], source[k + 1], source[k + 2]);
    const low = Math.min(source[k], source[k + 1], source[k + 2]);
    const detail = local[p] - fine[p];
    const face = p / width > top + (neck - top) * 0.22 && p / width < neck;
    const darkness = clamp(((face ? 110 : 88) - fine[p]) / 32);
    const ink = face
      ? clamp((smooth[p] - (eyes[p] ? 119 : 92)) / 55)
      : Math.max(
          darkness,
          clamp((detail - (face ? 20 : 46)) / 26) * clamp((167 - fine[p]) / 42),
        );
    const shadow = face
      ? clamp((smooth[p] - 52) / 31)
      : clamp((detail - 42) / 20);
    const color = clamp((high - low - 49) / 32);
    const amount = 0.91 + strength * 0.001;
    for (let j = 0; j < 3; j++) {
      const paper = base[k + j] * amount + cartoon[k + j] * (1 - amount);
      let fill = paper * (1 - shadow) + [148, 183, 222][j] * shadow;
      const outline = clamp((eyes[p] - 5) / 7);
      const white = clamp((eyes[p] - 20) / 9);
      fill =
        fill * (1 - outline) +
        outline * (white * 255 + (1 - white) * [24, 20, 39][j]);
      const drawn = fill * (1 - ink) + [24, 20, 39][j] * ink;
      const opacity = overlay[4 * p + 3] / 255;
      const tinted = drawn * (1 - opacity) + overlay[4 * p + j] * opacity;
      cartoon[k + j] = Math.round(
        tinted * (1 - color) + cartoon[k + j] * color,
      );
    }
  }
  return true;
}

// Enlarge each connected ink mark about its own centre. Never substitute a
// stock eyelid or mouth: the gaps, tilt and asymmetry come from the photo.
function faceInk(mask, fine, local, width, pose, strength) {
  const { D, top, neck, cx } = pose;
  const h = neck - top;
  const seen = new Uint8Array(mask.length);
  const alpha = new Uint8Array(mask.length);
  const parts = [];
  const first = Math.ceil(top + h * 0.18) * width,
    last = Math.floor(neck - h * 0.05) * width;
  for (let p = first; p < last; p++) {
    if (mask[p] < 235 || Math.abs((p % width) - cx) > 0.455 * D) continue;
    const contrast = local[p] - fine[p];
    alpha[p] = Math.round(
      255 *
        Math.max(
          clamp((112 - fine[p]) / 31),
          clamp((contrast - 15) / 24) * clamp((170 - fine[p]) / 42),
        ),
    );
  }
  for (let p = first; p < last; p++) {
    if (seen[p] || alpha[p] < 96) continue;
    const queue = [p];
    seen[p] = 1;
    let left = width,
      right = 0,
      up = neck,
      down = 0;
    for (let i = 0; i < queue.length; i++) {
      const j = queue[i],
        x = j % width,
        y = Math.floor(j / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      up = Math.min(up, y);
      down = Math.max(down, y);
      for (const k of [
        j - 1,
        j + 1,
        j - width,
        j + width,
        j - width - 1,
        j - width + 1,
        j + width - 1,
        j + width + 1,
      ]) {
        if (!seen[k] && alpha[k] >= 96 && Math.abs((k % width) - x) <= 1) {
          seen[k] = 1;
          queue.push(k);
        }
      }
    }
    const w = right - left + 1,
      b = down - up + 1;
    if (
      queue.length < Math.max(3, D * D * 0.00065) ||
      w > D * 0.6 ||
      b > h * 0.38
    )
      continue;
    parts.push({ x: (left + right) / 2, y: (up + down) / 2, w, b, queue });
  }
  const eyes = parts
    .filter(
      (p) => p.y > top + 0.32 * h && p.y < top + 0.64 * h && p.w > 0.055 * D,
    )
    .sort((a, b) => b.queue.length - a.queue.length);
  const a = eyes[0],
    b = eyes.find(
      (p) => Math.abs(p.x - a.x) > 0.17 * D && Math.abs(p.y - a.y) < 0.18 * h,
    );
  const ink = Buffer.alloc(mask.length),
    eyeInk = Buffer.alloc(mask.length);
  let accents = "";
  for (const part of parts) {
    const { x, y, w, b: height, queue } = part;
    const eye = b && (part === a || part === b);
    const scale = 1 + (strength / 100) * (eye ? 0.56 : 0.25);
    const sx = Math.min(
      scale,
      Math.max(1, ((D * 0.47 - Math.abs(x - cx)) * 2) / w),
    );
    const sy = Math.min(
      scale + (eye ? 0.12 : 0),
      Math.max(1, ((neck - y) * 1.8) / height),
    );
    for (const p of queue) {
      const yy = Math.floor(p / width),
        xx = p % width;
      // Rasterize the entire enlarged pixel footprint to avoid pinholes.
      const x0 = Math.ceil(x + (xx - x - 0.5) * sx),
        x1 = Math.ceil(x + (xx - x + 0.5) * sx);
      const y0 = Math.ceil(y + (yy - y - 0.5) * sy),
        y1 = Math.ceil(y + (yy - y + 0.5) * sy);
      for (let Y = y0; Y < y1; Y++)
        for (let X = x0; X < x1; X++) {
          if (X < 0 || X >= width || Y < 0 || Y >= mask.length / width)
            continue;
          const idx = Y * width + X;
          if (eye) eyeInk[idx] = 255;
          ink[idx] = Math.max(ink[idx], alpha[p]);
        }
    }
    if (eye) {
      const radius = Math.min(w * 0.105, height * 0.18);
      const best = queue.reduce((j, k) =>
        Math.hypot((k % width) - x + w * 0.1, Math.floor(k / width) - y) <
        Math.hypot((j % width) - x + w * 0.1, Math.floor(j / width) - y)
          ? k
          : j,
      );
      if (radius >= 1 && queue.length > w * height * 0.36)
        accents +=
          '<circle cx="' +
          (x + ((best % width) - x) * sx) +
          '" cy="' +
          (y + (Math.floor(best / width) - y) * sy) +
          '" r="' +
          radius +
          '" fill="#fff"/>';
      const side = part.x < (a.x + b.x) / 2 ? -1 : 1;
      accents +=
        '<ellipse cx="' +
        (x + side * D * 0.033) +
        '" cy="' +
        (y + 0.124 * h) +
        '" rx="' +
        D * 0.061 +
        '" ry="' +
        D * 0.028 +
        '" fill="#ff908c" opacity=".8"/>';
    }
  }
  return { ink, accents, eyeInk };
}
