// Infer two snowballs and the eye line from the segmented region.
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
  const headHeight = neck.y - top;
  const eyes = [];
  for (const { y, c, w } of segment(
    top + 0.3 * headHeight,
    top + 0.68 * headHeight,
  )) {
    for (let x = Math.ceil(c - w * 0.4); x < c + w * 0.4; x++) {
      const k = (y * width + x) * 3;
      const value = (rgb[k] + 2 * rgb[k + 1] + rgb[k + 2]) / 4;
      if (value < 112 && mask[y * width + x] > 200) eyes.push({ x, y, value });
    }
  }
  const center = (points) => {
    const weight = points.reduce((s, p) => s + (120 - p.value) ** 2, 0);
    return ["x", "y"].map(
      (axis) =>
        points.reduce((s, p) => s + p[axis] * (120 - p.value) ** 2, 0) / weight,
    );
  };
  if (eyes.length < 6) return;
  const [mid] = center(eyes);
  const [x1, y1] = center(eyes.filter((p) => p.x < mid - D * 0.05));
  const [x2, y2] = center(eyes.filter((p) => p.x > mid + D * 0.05));
  const gap = x2 - x1;
  if (!(gap > D * 0.16 && gap < D * 0.7 && Math.abs(y2 - y1) < gap * 0.7))
    return;

  const angle = Math.atan2(y2 - y1, gap),
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  const mx = (x1 + x2) / 2,
    my = (y1 + y2) / 2;
  const openness = (a, b) => {
    let horizontal = 0,
      vertical = 0;
    for (const p of eyes) {
      const dx = p.x - a,
        dy = p.y - b;
      if (Math.hypot(dx, dy) > gap * 0.31) continue;
      const weight = (120 - p.value) ** 2;
      horizontal += weight * (dx * cos + dy * sin) ** 2;
      vertical += weight * (dy * cos - dx * sin) ** 2;
    }
    return Math.sqrt(vertical / Math.max(1, horizontal));
  };
  const ratios = [openness(x1, y1), openness(x2, y2)];
  // Compare mouth corners to its middle in the tilted face's own frame.
  const middle = [],
    corners = [];
  for (const { y, c, w } of segment(my + 0.1 * D, neck.y)) {
    for (let x = Math.ceil(c - w * 0.4); x < c + w * 0.4; x++) {
      const k = (y * width + x) * 3;
      const u = Math.abs((x - mx) * cos + (y - my) * sin) / D;
      const v = ((y - my) * cos - (x - mx) * sin) / D;
      if (
        u < 0.21 &&
        v > 0.23 &&
        v < 0.39 &&
        rgb[k + 1] < 138 &&
        mask[y * width + x] > 210
      )
        (u < 0.065 ? middle : corners).push(v);
    }
  }
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  const bend = mean(middle) - mean(corners);
  const smile = bend > 0.012 || (!Number.isFinite(bend) && mean(ratios) > 0.68);
  return {
    D,
    body,
    neck: neck.y,
    top,
    end,
    cx: crown.c,
    x: Math.max(crown.c - D * 0.13, Math.min(mx, crown.c + D * 0.13)),
    y: my,
    angle: (angle * 180) / Math.PI,
    ratios,
    smile,
  };
}

import sharp from "sharp";
export async function character(
  mask,
  source,
  cartoon,
  raw,
  strength,
  expression = "auto",
) {
  const { width, height } = raw;
  const pose = measure(mask, source, width, height);
  if (!pose) return;
  const { D, body, neck, top, end, cx, x, y, angle } = pose;
  const line = "#232138",
    u = D / 100;
  const gaze = ((x - cx) / D) * 14;
  const sleepy = (side) =>
    expression === "auto"
      ? pose.ratios[side < 0 ? 0 : 1] < 0.68
      : expression === "sleepy";
  const smile = expression === "auto" ? pose.smile : expression === "happy";
  const eye = (side) => `<g transform="translate(${side * 14} 0)">
 <ellipse rx="15" ry="19" fill="white"/>
 <ellipse cx="${gaze + 2}" cy="3" rx="6.5" ry="11" fill="${line}" stroke="none"/>
 <circle cx="${gaze + 4}" cy="-1" r="2.4" fill="white" stroke="none"/>
 ${sleepy(side) ? '<path d="M-15 -2 C-14 -25 14 -25 15 -2 Q0 -5 -15 -2" fill="#cdf0ff"/> <path d="M-15 -2 Q0 -5 15 -2" stroke-width="2.6"/>' : ""}
 <path d="M-9 -22 Q-1 -27 8 -23" stroke-width="3" fill="none"/></g>`;
  const vector = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
 <rect width="100%" height="100%" fill="#f8fcff"/>
 <g transform="translate(${body.c} ${neck}) scale(${body.w / 100} ${(end - neck) / 100})">
 <path d="M-70 -15H75V120H-60L-65 45 Q-33 98 6 80 Q38 68 22 21 Q-2 36 -42 10Z" fill="#abd2f6"/>
 <path d="M-60 -15H65V-2Q2 50 -60 4Z" fill="#779ed8"/>
 <g stroke="${line}" stroke-width="2.4" fill="#454566">
 <circle cx="-5" cy="39" r="4.2"/><circle cx="-5" cy="62" r="4.2"/>
 </g></g>
 <g transform="translate(${cx} ${top}) scale(${D / 100} ${(neck - top) / 100})">
 <path d="M-52 60 Q-22 109 22 78 Q48 54 21 -8 L64 -5V83 Q11 118 -47 98Z" fill="#b7dcff"/>
 <path d="M-60 80Q0 120 60 81" fill="none" stroke="${line}" stroke-width="2.6"/>
 </g>
 <g transform="translate(${x} ${y}) rotate(${angle}) scale(${u})" stroke="${line}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
 <g fill="#ffaaa9" stroke="none"><ellipse cx="-24" cy="18" rx="7" ry="3.8"/><ellipse cx="24" cy="18" rx="7" ry="3.8"/></g>
 ${eye(-1)}${eye(1)}
 <path d="M-2 15Q5 12 4 20Q4 24 -1 24L-14 21Q-16 20 -2 15Z" fill="#ff8b36" stroke-width="1.9"/>
 <path d="${smile ? "M-9 29 Q0 39 10 29" : "M-5 31 Q0 29 7 32"}" fill="none" stroke-width="2.5"/>
 </g></svg>`;
  const drawn = await sharp(Buffer.from(vector)).removeAlpha().raw().toBuffer();
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const k = p * 3;
    const hi = Math.max(source[k], source[k + 1], source[k + 2]),
      lo = Math.min(source[k], source[k + 1], source[k + 2]);
    const row = p / width;
    const accessory =
      (hi - lo > 58 || hi < 90) &&
      (row < y - 0.16 * D || row > neck - 0.05 * D);
    const amount = accessory ? 0.1 : 0.76 + strength * 0.0034;
    for (let j = k; j < k + 3; j++)
      cartoon[j] = Math.round(drawn[j] * amount + cartoon[j] * (1 - amount));
  }
  return true;
}
