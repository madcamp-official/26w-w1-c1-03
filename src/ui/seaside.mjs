import { winter } from "./winter.mjs";

// 겨울 지도와 같은 길과 이름을 쓰고, 바다를 주인공으로 다시 칠합니다.
const SEA = "#35b4d6",
  INK = "#1b1a1c";
const paint = {
  snow: { "background-color": "#fff3cf" },
  ocean: { "fill-color": SEA },
  foam: { "line-color": "#ffffff", "line-opacity": 0.95 },
  rivers: { "fill-color": "#7fdbe8" },
  streams: { "line-color": "#7fdbe8" },
  lanes: { "line-color": "#f3dca0" },
  streets: { "line-color": "#ecca84" },
  "roads-edge": { "line-color": "#cf9f55" },
  roads: { "line-color": "#e8bf74" },
  "streets-text": { "text-color": "#5b4a2c" },
  districts: { "text-color": "#35606b" },
  "town-label": { "text-color": "#3f3a30" },
  cities: { "text-color": INK },
};
export function seaside() {
  const style = winter();
  for (const layer of style.layers) Object.assign(layer.paint, paint[layer.id]);
  // 바닷가를 따라 얕은 물을 한 겹 더 두릅니다.
  // 지도 조각의 잘린 가장자리는 조각 밖 8px에 있어, 선이 15px보다 굵으면
  // 바다에 격자로 드러납니다. 14단계부터는 조각이 커지는 만큼만 굵어집니다.
  const foam = style.layers.findIndex((l) => l.id === "foam");
  style.layers.splice(foam, 0, {
    ...style.layers[foam],
    id: "shallows",
    paint: {
      "line-color": "#7fdbe8",
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        5,
        7,
        9,
        14,
        14,
        15,
        15,
        28,
      ],
    },
  });
  return style;
}
let summerSeaPromise = null;

function loadSummerSea() {
  if (!summerSeaPromise) {
    const waves = [
      [16, 52],
      [150, 26],
      [88, 164],
      [190, 216],
      [184, 119],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x} ${y}q6 -6 12 0t12 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>`,
      )
      .join("");
    const img = new Image();
    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256"><rect width="256" height="256" fill="${SEA}"/>${waves}</svg>`,
      );
    summerSeaPromise = img
      .decode()
      .then(() => img)
      .catch((err) => {
        summerSeaPromise = null;
        throw err;
      });
  }
  return summerSeaPromise;
}

export async function ripple(map, isClosed) {
  const img = await loadSummerSea();
  if (isClosed()) return;
  if (!map.hasImage("sea")) map.addImage("sea", img, { pixelRatio: 2 });
  map.setPaintProperty("ocean", "fill-pattern", "sea");
}
