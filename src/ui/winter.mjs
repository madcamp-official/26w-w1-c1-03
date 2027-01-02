const PLANET_URL = "https://tiles.openfreemap.org/planet";
let planetSource = null;
let warming = false;

/**
 * 지도 진입 전에 TileJSON과 MapLibre 워커를 미리 받아 두어
 * 지도를 열 때 직렬 네트워크 왕복(300ms+)을 없앱니다.
 */
export function warmMapTiles() {
  if (typeof window === "undefined" || warming) return;
  if (navigator.connection?.saveData) return;
  warming = true;
  fetch("/map-worker", { cache: "force-cache" }).catch(() => {});
  fetch(PLANET_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((meta) => {
      if (meta && Array.isArray(meta.tiles) && meta.tiles.length > 0) {
        planetSource = {
          type: "vector",
          tiles: meta.tiles,
          ...(meta.minzoom != null ? { minzoom: meta.minzoom } : {}),
          ...(meta.maxzoom != null ? { maxzoom: meta.maxzoom } : {}),
          ...(meta.bounds ? { bounds: meta.bounds } : {}),
          ...(meta.attribution ? { attribution: meta.attribution } : {}),
        };
      }
    })
    .catch(() => {
      warming = false;
    });
}

// A winter atlas drawn from OpenMapTiles geometry, painted like a
// watercolour: white snow, brown roads, a pale sea and Korean labels.
export function winter() {
  const layers = [
    {
      id: "snow",
      type: "background",
      paint: { "background-color": "#f8f7f4" },
    },
  ];
  const add = (id, source, type, paint, extra = {}) =>
    layers.push({
      id,
      source: "world",
      "source-layer": source,
      type,
      paint,
      ...extra,
    });
  const scale = (...stops) => ["interpolate", ["linear"], ["zoom"], ...stops];
  const match = (...values) => ["in", "class", ...values];
  // 보이지 않는 층. 나무를 심을 숲의 위치를 찾는 데만 씁니다.
  add(
    "woods",
    "landcover",
    "fill",
    { "fill-opacity": 0 },
    { maxzoom: 11, filter: match("wood") },
  );
  // 바다와 강, 호수만 칠합니다. 공원과 숲의 색면은 확대해도 그리지 않습니다.
  // 해안선 테두리(foam)를 바다 채우기(ocean) 아래에 두어, 바다 내부의 타일/폴리곤 분할선이
  // 흰 막대처럼 바다 위로 튀어나오지 않고 실제 해안선 바깥쪽만 자연스럽게 보이게 합니다.
  const sea = { filter: match("ocean") };
  add(
    "foam",
    "water",
    "line",
    {
      "line-color": "#ffffff",
      "line-width": scale(5, 3, 9, 8, 14, 12),
      "line-opacity": 0.75,
    },
    { ...sea, layout: { "line-cap": "round", "line-join": "round" } },
  );
  add("ocean", "water", "fill", { "fill-color": "#bfd0d8" }, sea);
  add(
    "rivers",
    "water",
    "fill",
    { "fill-color": "#bfd0d8" },
    { filter: match("river", "lake", "pond", "dock") },
  );
  add(
    "streams",
    "waterway",
    "line",
    {
      "line-color": "#bfd0d8",
      "line-width": scale(8, 0.8, 12, 2, 16, 6),
    },
    {
      minzoom: 8,
      filter: [
        "all",
        match("river", "canal", "stream"),
        ["!=", "brunnel", "tunnel"],
      ],
      layout: { "line-cap": "round", "line-join": "round" },
    },
  );
  const road = (id, classes, minzoom, color, width) =>
    add(
      id,
      "transportation",
      "line",
      { "line-color": color, "line-width": width },
      {
        minzoom,
        filter: match(...classes),
        layout: { "line-cap": "round", "line-join": "round" },
      },
    );
  const main = ["motorway", "trunk", "primary"],
    wide = scale(7, 0.6, 10, 2, 13, 5, 16, 14, 18, 26);
  road(
    "lanes",
    ["minor", "service"],
    13,
    "#ddd0c5",
    scale(13, 1, 16, 6, 18, 14),
  );
  road(
    "streets",
    ["secondary", "tertiary"],
    10,
    "#cfbcae",
    scale(10, 0.8, 13, 3, 16, 10, 18, 20),
  );
  road("roads-edge", main, 5, "#a78d7c", [
    ...wide.slice(0, 3),
    ...wide.slice(3).map((v, i) => (i % 2 ? v + Math.min(2, v * 0.3) : v)),
  ]);
  road("roads", main, 5, "#bfa594", wide);
  const label = (id, source, minzoom, filter, size, color, layout = {}) =>
    add(
      id,
      source,
      "symbol",
      {
        "text-color": color,
        "text-halo-color": "#ffffff",
        "text-halo-width": 2,
      },
      {
        minzoom,
        filter,
        layout: {
          "text-field": ["coalesce", ["get", "name:ko"], ["get", "name"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": size,
          "text-padding": 6,
          ...layout,
        },
      },
    );
  label(
    "streets-text",
    "transportation_name",
    16,
    ["has", "name"],
    11,
    "#5b4a40",
    { "symbol-placement": "line" },
  );
  label(
    "districts",
    "place",
    9,
    match("village", "suburb", "neighbourhood", "quarter", "hamlet"),
    12,
    "#4d5f4a",
  );
  label("town-label", "place", 7, match("town"), 13, "#4a423d");
  label(
    "cities",
    "place",
    4,
    match("city"),
    scale(5, 12, 9, 17, 14, 20),
    "#2f2a27",
    { "text-offset": [0, 2.55] },
  );
  return {
    version: 8,
    sources: {
      world: planetSource
        ? { ...planetSource }
        : { type: "vector", url: PLANET_URL },
    },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    layers,
  };
}
