import sharp from "sharp";
// Flatten the actual scene into broad, pastel regions. Keep both sides
// of portrait shots in frame, replacing only the central subject area.
export async function landscape(input, tree) {
  const tint = [1, 3, 5].map((i) => parseInt(tree.slice(i, i + 2), 16));
  const w = 192,
    h = 128;
  const data = await sharp(input)
    .resize(w, h, { fit: "fill" })
    .removeAlpha()
    .toColourspace("srgb")
    .median(3)
    .blur(0.8)
    .raw()
    .toBuffer();
  const output = Buffer.alloc(w * h * 3);
  const levels = [
    [54, 85, 122],
    [72, 114, 149],
    [99, 144, 176],
    [129, 169, 200],
    [160, 197, 222],
    [189, 220, 242],
    [215, 234, 249],
    [239, 248, 255],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 3 * (y * w + x);
      let [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const l = (r + 2 * g + b) / 4,
        idx = Math.min(7, Math.floor(l / 32));
      const palette = levels[idx];
      const snow = l > 187 && Math.max(r, g, b) - Math.min(r, g, b) < 35;
      const warmth = r - b,
        leaf = g - r > 7 && g > b;
      if (snow) {
        r = 219;
        g = 236;
        b = 255;
      }
      if (leaf) {
        r = 33;
        g = 142;
        b = 130;
      }
      if (warmth > 40) {
        r = 255;
        g = 163;
        b = 135;
      }
      const mix = leaf || warmth > 40 ? 0.45 : 0.22;
      [r, g, b].forEach((c, k) => {
        const shade = palette[k] * (1 - mix) + c * mix;
        const weight = 0.55 * (1 - l / 255);
        output[i + k] = Math.round(shade * (1 - weight) + tint[k] * weight);
      });
    }
  // Continue the nearest background colors underneath the redrawn subject.
  for (let y = 12; y < 110; y++) {
    const half = y < 58 ? 29 : 42;
    for (let x = w / 2 - half; x <= w / 2 + half; x++) {
      const t = (x - w / 2 + half) / (half * 2);
      for (let c = 0; c < 3; c++) {
        const mid = (y * w + w / 2) * 3 + c;
        output[(y * w + x) * 3 + c] = Math.round(
          output[mid - (half + 1) * 3] * (1 - t) +
            output[mid + (half + 1) * 3] * t,
        );
      }
    }
  }
  return sharp(output, { raw: { width: w, height: h, channels: 3 } })
    .resize(960, 640, { fit: "fill" })
    .png()
    .toBuffer();
}
