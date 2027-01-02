import { GRID, SNOW_CELLS } from "../lib/snowGrid.mjs";
import { crewElement, groupSpots, phrase, pickSpots } from "./snowCrew.mjs";

// 반올림해서 1cm가 되는 곳부터 쌓였다고 봅니다.
const shown = (cm) => cm != null && Math.round(cm) >= 1;

const COLS = Math.max(...SNOW_CELLS.map((c) => c[0])) + 3,
  ROWS = Math.max(...SNOW_CELLS.map((c) => c[1])) + 3;
// 격자 사이를 이어 어느 자리든 값을 돌려주는 함수를 만듭니다. 눈은 mm를 cm로, 기온은 0.1도를 도로 바꿉니다.
export function snowField(mm) {
  let grid = new Float32Array(COLS * ROWS).fill(NaN);
  SNOW_CELLS.forEach(([x, y], n) => {
    if (mm[n] != null) grid[(y + 1) * COLS + x + 1] = mm[n] / 10;
  });
  const known = grid.some((v) => v === v);
  // 바다처럼 값이 없는 칸은 이웃 값으로 번지게 채워 해안에서 색이 끊기지 않게 합니다.
  for (let pass = 0; known && pass < 4; pass++) {
    const next = grid.slice();
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (grid[y * COLS + x] === grid[y * COLS + x]) continue;
        let sum = 0,
          n = 0;
        for (let b = Math.max(0, y - 1); b <= Math.min(ROWS - 1, y + 1); b++)
          for (
            let a = Math.max(0, x - 1);
            a <= Math.min(COLS - 1, x + 1);
            a++
          ) {
            const v = grid[b * COLS + a];
            if (v === v) {
              sum += v;
              n++;
            }
          }
        if (n) next[y * COLS + x] = sum / n;
      }
    grid = next;
  }
  return (lat, lng) => {
    const x = (lng - GRID.west) / GRID.dx + 1,
      y = (lat - GRID.south) / GRID.dy + 1,
      i = Math.floor(x),
      j = Math.floor(y);
    if (i < 0 || j < 0 || i + 1 >= COLS || j + 1 >= ROWS) return null;
    const u = x - i,
      v = y - j;
    let sum = 0,
      weight = 0;
    for (const [a, b, w] of [
      [0, 0, (1 - u) * (1 - v)],
      [1, 0, u * (1 - v)],
      [0, 1, (1 - u) * v],
      [1, 1, u * v],
    ]) {
      const cm = grid[(j + b) * COLS + i + a];
      if (cm === cm) {
        sum += cm * w;
        weight += w;
      }
    }
    return weight > 0.001 ? sum / weight : null;
  };
}

const none = { type: "FeatureCollection", features: [] };
const collect = (features) => ({ type: "FeatureCollection", features });
const json = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw Error(url);
  return r.json();
};
let regions = null;
export async function loadSnowCover() {
  regions ??= json("/snow-regions.json").catch((e) => {
    regions = null;
    throw e;
  });
  const [shapes, cover] = await Promise.all([regions, json("/api/snow-cover")]);
  if (cover.now?.length !== SNOW_CELLS.length) throw Error("no snow data");
  return { ...cover, regions: shapes.features };
}
// 지금 쌓인 눈(day 없음)이나 고른 날 새로 올 눈을 그릴 수 있게 준비합니다.
export function snowScene(cover, day) {
  const picked = day && cover.days.find((d) => d.day === day);
  const field = snowField((day ? picked?.snow : cover.now) ?? []);
  return {
    field,
    chill: snowField((day ? picked?.cold : cover.cold) ?? []),
    later: !!day,
    regions: cover.regions,
    empty: !cover.regions.some(({ properties: p }) =>
      shown(field(p.lat, p.lng)),
    ),
  };
}

const CREDIT =
  '경계 <a href="https://sgis.kostat.go.kr">통계청 SGIS</a>·<a href="https://github.com/vuski/admdongkor">admdongkor</a> | 눈 <a href="https://open-meteo.com/">Open-Meteo</a>·ECMWF';
// 멀리서는 도, MIDDLE부터는 시·군, NEAR부터는 동마다 눈사람이 섭니다.
const MIDDLE = 7.3,
  NEAR = 9.5;
// 단계별 눈사람 크기(px)와, 눌렀을 때 확대할 단계
const SIZES = {
  far: { width: 84, height: 62, zoom: 8 },
  middle: { width: 108, height: 98, zoom: 10.6 },
  near: { width: 108, height: 98 },
};
// 동 경계는 커서 시·군별 파일로 나누고, 화면에 보이는 곳만 받습니다.
const dongs = new Map();
function dongFile(id) {
  if (!dongs.has(id))
    dongs.set(
      id,
      json(`/snow-dongs/${id}.json`).then(
        (d) => d.features,
        () => {
          dongs.delete(id);
          return null;
        },
      ),
    );
  return dongs.get(id);
}

// 눈 지도에서는 길을 흐리게 하고 이웃 나라와 나무, 지명을 거둬 눈사람이 잘 보이게 합니다.
const QUIET = [
  ["snow", "background-color", "#e6eae7"],
  ...["lanes", "streets", "roads-edge", "roads"].map((id) => [
    id,
    "line-opacity",
    ["interpolate", ["linear"], ["zoom"], 8, 0, 9.5, 0.3, 12, 0.5],
  ]),
];
const HIDDEN = ["cities", "town-label", "districts"];

export function atlasSnow(map, Marker) {
  let scene = null,
    turn = 0,
    crew = [],
    before = null;
  function setup() {
    // 출처가 길어져 단추를 가리므로 ⓘ 안으로 접어 둡니다.
    const credit = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
    credit?.classList.remove("maplibregl-compact-show");
    credit?.removeAttribute("open");
    map.addSource("snow-land", {
      type: "geojson",
      data: collect(scene.regions),
      attribution: CREDIT,
    });
    map.addSource("snow-dongs", { type: "geojson", data: none });
    const add = (layer) => map.addLayer(layer, "ocean");
    add({
      id: "snow-land",
      type: "fill",
      source: "snow-land",
      paint: { "fill-color": "#fffdf8", "fill-antialias": false },
    });
    add({
      id: "snow-dongs-edge",
      type: "line",
      source: "snow-dongs",
      minzoom: NEAR,
      paint: { "line-color": "#8fa3ad", "line-width": 1, "line-opacity": 0.6 },
    });
    map.on("moveend", place);
  }
  function quiet(on) {
    if (on === !!before) return;
    if (on)
      before = QUIET.map(([id, key]) => map.getPaintProperty(id, key) ?? null);
    QUIET.forEach(([id, key, value], i) =>
      map.setPaintProperty(id, key, on ? value : before[i]),
    );
    if (!on) before = null;
    for (const id of HIDDEN)
      if (map.getLayer(id))
        map.setLayoutProperty(id, "visibility", on ? "none" : "visible");
    map.setLayoutProperty("snow-land", "visibility", on ? "visible" : "none");
  }
  function stand(spots, size) {
    const { clientWidth: width, clientHeight: height } = map.getContainer(),
      { zoom, ...box } = SIZES[size];
    if (size === "far" && width <= 600)
      Object.assign(box, { width: 50, height: 41 });
    const wrap = map.getContainer().closest(".mapbox"),
      origin = map.getContainer().getBoundingClientRect(),
      covers =
        size === "far" || !wrap
          ? []
          : [
              ...wrap.querySelectorAll(
                ".snow-cover > *, .map-choices, .maplibregl-ctrl-group",
              ),
            ].map((node) => {
              const { left, right, top, bottom } = node.getBoundingClientRect();
              return {
                left: left - origin.left,
                right: right - origin.left,
                top: top - origin.top,
                bottom: bottom - origin.top,
              };
            });
    crew.forEach((m) => m.remove());
    crew = pickSpots(spots, (s) => map.project([s.lng, s.lat]), {
      ...box,
      view: { width, height },
      covers,
    }).map((s) =>
      new Marker({
        element: crewElement(s, {
          later: scene.later,
          size,
          zoom:
            zoom &&
            (() =>
              map.flyTo({
                center: [s.lng, s.lat],
                zoom: width <= 600 ? Math.min(zoom, 9.9) : zoom,
                duration: 700,
                offset: [0, width <= 600 ? -90 : 0],
              })),
        }),
        anchor: "bottom",
      })
        .setLngLat([s.lng, s.lat])
        .addTo(map),
    );
    // 좁은 간격에서는 남쪽 표지판이 북쪽 눈사람 발치보다 앞에 옵니다.
    for (const m of crew)
      m.getElement().style.zIndex = Math.round(1000 - m.getLngLat().lat * 20);
    talk();
  }
  // 말풍선은 화면이 어지럽지 않게 한 번에 한 명만, 차례로 띄웁니다.
  let speaker = 0,
    timer = null;
  function talk() {
    clearInterval(timer);
    timer = null;
    const stuck = crew.filter((m) =>
      m.getElement().classList.contains("buried"),
    );
    if (!stuck.length) return;
    const next = () => {
      const { clientWidth: w } = map.getContainer();
      const able = stuck
        .map((m) => [m.getElement(), map.project(m.getLngLat())])
        .filter(([, { x, y }]) => x > 70 && x < w - 70 && y > 60)
        .map(([el, { y }]) => {
          // 화면 위쪽에서는 말풍선이 잘리므로 판넬 아래에 띄웁니다.
          el.classList.toggle("under", y < 130);
          return el;
        });
      crew.forEach((m) => m.getElement().classList.remove("talking"));
      // 한 번 외치고 한 번 쉬어, 말풍선에 가린 표지판도 읽을 수 있게 합니다.
      const turn = speaker++;
      if (able.length && turn % 2 === 0)
        able[(turn / 2) % able.length].classList.add("talking");
    };
    next();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      timer = setInterval(next, 3500);
  }
  map.on("remove", () => clearInterval(timer));
  const spotsOf = (features, group) =>
    features.map(({ properties: { name, lat, lng, group: own } }) => ({
      name,
      group: group ?? own,
      lat,
      lng,
      cm: scene.field(lat, lng),
      air: scene.chill(lat, lng),
    }));
  async function place() {
    const mine = ++turn;
    if (!scene) return;
    const zoom = map.getZoom();
    if (zoom < NEAR) {
      if (zoom < MIDDLE)
        stand(groupSpots(scene.regions, scene.field, scene.chill), "far");
      else stand(spotsOf(scene.regions), "middle");
      return;
    }
    const b = map.getBounds(),
      seen = scene.regions.filter(({ properties: { box } }) => {
        const [w, s, e, n] = box;
        return (
          w < b.getEast() &&
          e > b.getWest() &&
          s < b.getNorth() &&
          n > b.getSouth()
        );
      });
    const files = await Promise.all(seen.map((f) => dongFile(f.properties.id)));
    if (mine !== turn || !scene) return;
    const dongs = files.flatMap((f) => f ?? []);
    map.getSource("snow-dongs").setData(collect(dongs));
    if (dongs.length)
      stand(
        files.flatMap((f, i) => spotsOf(f ?? [], seen[i].properties.group)),
        "near",
      );
    else stand(spotsOf(scene.regions), "middle");
  }
  return (next) => {
    scene = next;
    turn++;
    if (!map.getSource("snow-land")) {
      if (!scene) return;
      setup();
    }
    quiet(!!scene);
    map.getSource("snow-dongs").setData(none);
    if (!scene) {
      crew.forEach((m) => m.remove());
      crew = [];
      talk();
      return;
    }
    place();
  };
}
export function leafletSnow(L, map) {
  let layers = [];
  return (scene) => {
    layers.forEach((layer) => layer.remove());
    layers = [];
    if (!scene) return;
    layers = groupSpots(scene.regions, scene.field)
      .filter((spot) => shown(spot.cm))
      .map((spot) =>
        L.circleMarker([spot.lat, spot.lng], {
          radius: 7,
          color: "#8a5a2b",
          attribution: CREDIT,
        }).bindTooltip(`${spot.name}: ${phrase(spot, scene.later).join(" ")}`, {
          permanent: true,
        }),
      )
      .map((layer) => layer.addTo(map));
  };
}
