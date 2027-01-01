// Original illustrated images in a muted watercolour palette. The sea pattern
// repeats in world coordinates; trees stand on woodland seen from far away.
const star = (x, y, r) =>
  `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1Q.1 -.1 .8 0 Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1" fill="#c9a560"/>`;
const fir = (c, dark) => `<defs><linearGradient id="g" x2="1" y2=".4">
<stop stop-color="${c}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
<ellipse cx="32" cy="82" rx="21" ry="5" fill="#a78d7c" opacity=".45"/>
<path d="M29 70H35V83H29Z" fill="#8a6a55"/>
<path d="M32 4Q27 20 17 29L23 28Q18 41 9 48L17 47Q13 62 3 70Q32 80 61 70Q51 62 47 47L55 48Q46 41 41 28L47 29Q37 20 32 4Z" fill="url(#g)"/>
<path d="M32 4Q27 20 17 29Q25 29 31 23Q38 30 47 29Q37 20 32 4ZM9 48Q20 47 25 40Q29 46 35 40Q42 48 55 48L49 44Q41 42 37 35Q31 39 25 35Q20 42 9 48ZM3 70Q14 69 21 62Q29 70 37 62Q46 70 61 70L54 65Q44 62 39 56Q31 61 23 55Q16 64 3 70Z" fill="#fff" opacity=".9"/>`;
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function sea() {
  const waves = [
    [16, 52],
    [150, 26],
    [88, 164],
    [190, 216],
    [184, 119],
  ]
    .map(
      ([x, y]) =>
        `<path d="M${x} ${y}q6 6 12 0q6 6 12 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`,
    )
    .join("");
  return `<rect width="256" height="256" fill="#bfd0d8"/>${waves}${star(75, 92, 6)}${star(212, 68, 4)}${star(137, 210, 5)}`;
}
export async function decorate(map, isClosed) {
  const images = [
    ["sea", svg(256, 256, sea())],
    ["fir-0", svg(64, 90, fir("#86a873", "#54794f"))],
    ["fir-1", svg(64, 90, fir("#a5bb8f", "#6f9066"))],
  ];
  await Promise.all(
    images.map(async ([name, source]) => {
      const img = new Image();
      img.src =
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
      await img.decode();
      if (!isClosed()) map.addImage(name, img, { pixelRatio: 2 });
    }),
  );
  if (isClosed()) return;
  map.setPaintProperty("ocean", "fill-pattern", "sea");
  // 가까이 확대하면 나무가 사라지고 길만 남습니다.
  ["fir-0", "fir-1"].forEach((icon, i) =>
    map.addLayer(
      {
        id: icon,
        type: "symbol",
        source: "world",
        "source-layer": "landcover",
        maxzoom: 11,
        filter: ["==", "class", "wood"],
        layout: {
          "icon-image": icon,
          "icon-size": i ? 0.35 : 0.42,
          "icon-anchor": "bottom",
          "icon-offset": [i * 70, i * 30],
          "icon-padding": 9,
        },
        paint: {
          "icon-opacity": ["interpolate", ["linear"], ["zoom"], 10, 1, 11, 0],
        },
      },
      "streets-text",
    ),
  );
}
