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
// 단계별 눈사람 크기(px)
const SIZES = {
  far: { width: 84, height: 62 },
  middle: { width: 114, height: 104 },
  near: { width: 114, height: 104 },
};
// 전국이 담기는 단계(좁은 화면, 넓은 화면). 여기서 MIDDLE까지 눈사람이 조금씩 커져,
// 시·군 눈사람으로 바뀌는 순간에 크기가 갑자기 달라지지 않습니다.
const WHOLE = [5, 5.8];
// 전국보다 더 줄이면 땅이 작아지는 만큼 그대로 작아지고, MIDDLE보다 확대하면 천천히 더 커집니다.
export const scaling = (zoom, narrow) => {
  const from = WHOLE[narrow ? 0 : 1] - 0.15;
  if (zoom < from) return Math.max(0.3, 2 ** (zoom - from));
  return Math.min(
    narrow ? 1.2 : 1.45,
    2 ** (0.16 * Math.max(0, zoom - MIDDLE)),
  );
};
// 평소 지도의 표시는 누르기 쉽게 덜 줄입니다.
const marking = (zoom, narrow) =>
  zoom < 11
    ? Math.max(0.5, Math.min(1, scaling(zoom, narrow)))
    : Math.min(1, 0.8 + (zoom - 11) * 0.1);
export function sizeByZoom(map) {
  const box = map.getContainer();
  const fit = () => {
    const zoom = map.getZoom(),
      narrow = box.clientWidth <= 600;
    for (const [name, size] of [
      ["--grow", growth],
      ["--scale", scaling],
      ["--mark", marking],
    ])
      box.style.setProperty(name, size(zoom, narrow).toFixed(3));
  };
  map.on("zoom", fit);
  map.on("resize", fit);
  fit();
}
export const growth = (zoom, narrow) => {
  const from = WHOLE[narrow ? 0 : 1];
  return Math.min(1, Math.max(0, (zoom - from) / (MIDDLE - from)));
};
// 지역을 눌렀을 때 확대할 범위. 도는 시·군이, 시·군은 동이 보이는 단계까지는 들어갑니다.
const ZOOMS = {
  far: [MIDDLE + 0.2, 8.6],
  middle: [NEAR + 0.2, 10.8],
  near: [11, 13],
};
const ringsOf = ({ geometry: { type, coordinates } }) =>
  type === "Polygon" ? coordinates : coordinates.flat();
export function boxOf(feature) {
  let [w, s, e, n] = [180, 90, -180, -90];
  for (const [x, y] of ringsOf(feature).flat()) {
    w = Math.min(w, x);
    s = Math.min(s, y);
    e = Math.max(e, x);
    n = Math.max(n, y);
  }
  return [w, s, e, n];
}
// 누른 자리를 품은 지역을 찾습니다. 경계선을 홀수 번 지나면 안쪽입니다.
export function regionAt(features, lng, lat) {
  return features.find((feature) => {
    const [w, s, e, n] = feature.properties.box ?? [-180, -90, 180, 90];
    if (lng < w || lng > e || lat < s || lat > n) return false;
    let inside = false;
    for (const ring of ringsOf(feature))
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x, y] = ring[i],
          [a, b] = ring[j];
        if (y > lat !== b > lat && lng < ((a - x) * (lat - y)) / (b - y) + x)
          inside = !inside;
      }
    return inside;
  });
}
// 동 경계는 커서 시·군별 파일로 나누고, 화면에 보이는 곳만 받습니다.
const dongs = new Map();
function dongFile(id) {
  if (!dongs.has(id))
    dongs.set(
      id,
      json(`/snow-dongs/${id}.json`).then(
        (d) => {
          for (const f of d.features) f.properties.box = boxOf(f);
          return d.features;
        },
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
    nearby = [],
    placed = 0,
    asked = null,
    note = null,
    before = null;
  const stage = () =>
    map.getZoom() < MIDDLE ? "far" : nearby.length ? "near" : "middle";
  // 작은 섬도 누르기 쉽게, 땅이 아니면 둘레 10px까지 살펴봅니다.
  function landAt({ x, y }) {
    const features = stage() === "near" ? nearby : scene.regions;
    for (const [dx, dy] of [
      [0, 0],
      [10, 0],
      [-10, 0],
      [0, 10],
      [0, -10],
    ]) {
      const { lng, lat } = map.unproject([x + dx, y + dy]),
        found = regionAt(features, lng, lat);
      if (found) return { found, at: [lng, lat] };
    }
    return null;
  }
  // 도는 그 도 전체가, 시·군과 동은 그곳이 화면에 차도록 확대합니다.
  function focus(size, { name, group, feature }, at) {
    asked =
      size === "far"
        ? { name: group, has: (spot) => spot.group === group }
        : {
            name,
            has: ({ lat, lng }) => regionAt([feature], lng, lat),
          };
    const boxes =
        size === "far"
          ? scene.regions
              .filter((f) => f.properties.group === group)
              .map((f) => f.properties.box)
          : [feature.properties.box],
      w = Math.min(...boxes.map((b) => b[0])),
      s = Math.min(...boxes.map((b) => b[1])),
      e = Math.max(...boxes.map((b) => b[2])),
      n = Math.max(...boxes.map((b) => b[3])),
      phone = map.getContainer().clientWidth <= 600,
      [least, most] = ZOOMS[size],
      fit =
        map.cameraForBounds(
          [
            [w, s],
            [e, n],
          ],
          {
            padding: phone
              ? { top: 90, bottom: 190, left: 12, right: 12 }
              : { top: 70, bottom: 30, left: 40, right: 40 },
          },
        )?.zoom ?? least;
    map.flyTo({
      // 한 화면에 다 담기지 않는 넓은 곳은 누른 자리를 가운데에 둡니다.
      // 동은 눈사람이 서는 자리를 가운데에 두어 표지판이 단추에 가리지 않게 합니다.
      center:
        size === "near"
          ? [feature.properties.lng, feature.properties.lat]
          : fit < least
            ? at
            : [(w + e) / 2, (s + n) / 2],
      zoom: Math.max(
        Math.min(Math.max(fit, least), most),
        size === "near" ? map.getZoom() : 0,
      ),
      duration: 700,
      offset: [0, phone ? -50 : 20],
    });
  }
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
    map.on("moveend", () => place());
    // 빠르게 줄이면 간격이 좁아져 한곳에 뭉치므로, 줌하는 동안에도 겹치는 눈사람을 바로 솎아 냅니다.
    map.on("zoom", () => {
      if (Math.abs(map.getZoom() - placed) >= 0.12) place(true);
    });
    map.on("click", ({ point }) => {
      const land = scene && landAt(point);
      if (!land) return;
      const { name, group } = land.found.properties;
      focus(stage(), { name, group, feature: land.found }, land.at);
    });
    map.on("mousemove", ({ point }) => {
      if (scene) map.getCanvas().style.cursor = landAt(point) ? "pointer" : "";
    });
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
  function stand(spots, size, moving) {
    const { clientWidth: width, clientHeight: height } = map.getContainer(),
      box = { ...SIZES[size] };
    if (size === "far" && width <= 600)
      Object.assign(box, { width: 50, height: 41 });
    // 그림이 커지고 작아지는 만큼 서로 띄우는 간격도 맞춥니다.
    const scale = scaling(map.getZoom(), width <= 600);
    box.width *= scale;
    box.height *= scale;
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
    // 그대로 서 있을 눈사람은 다시 만들지 않아 깜빡이지 않고, 차림도 바뀌지 않습니다.
    const standing = new Map(crew.map((m) => [m.key, m])),
      worn = new Map(crew.map((m) => [m.place, m.look]));
    crew = pickSpots(spots, (s) => map.project([s.lng, s.lat]), {
      ...box,
      view: { width, height },
      covers,
      worn: (s) => worn.get([size, s.name, s.lat, s.lng].join()),
    }).map((s) => {
      const place = [size, s.name, s.lat, s.lng].join(),
        key = [place, s.look, s.cm, s.air, scene.later].join();
      const kept = standing.get(key);
      if (kept) {
        standing.delete(key);
        return kept;
      }
      const marker = new Marker({
        element: crewElement(s, {
          later: scene.later,
          size,
          zoom: () => focus(size, s, [s.lng, s.lat]),
        }),
        anchor: "bottom",
      })
        .setLngLat([s.lng, s.lat])
        .addTo(map);
      return Object.assign(marker, { key, place, look: s.look });
    });
    standing.forEach((m) => m.remove());
    // 좁은 간격에서는 남쪽 표지판이 북쪽 눈사람 발치보다 앞에 옵니다.
    for (const m of crew)
      m.getElement().style.zIndex = Math.round(1000 - m.getLngLat().lat * 20);
    if (moving) return;
    tell(spots);
    talk();
  }
  // 눌러서 찾아간 곳에 눈이 없으면 빈 땅만 보이지 않게 이름과 함께 알려 줍니다.
  function tell(spots) {
    note?.remove();
    note = null;
    const own = asked ? spots.filter(asked.has) : [];
    if (!own.length || own.some((s) => shown(s.cm))) return;
    const element = document.createElement("div");
    element.className = "snow-none";
    element.setAttribute("role", "status");
    const title = document.createElement("b");
    title.textContent = asked.name;
    element.append(
      title,
      scene.later ? "새로 올 눈이 없어요" : "쌓인 눈이 없어요",
    );
    const middle = (key) => own.reduce((n, s) => n + s[key], 0) / own.length;
    note = new Marker({ element })
      .setLngLat([middle("lng"), middle("lat")])
      .addTo(map);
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
    features.map((feature) => {
      const { name, lat, lng, group: own } = feature.properties;
      return {
        name,
        group: group ?? own,
        feature,
        lat,
        lng,
        cm: scene.field(lat, lng),
        air: scene.chill(lat, lng),
      };
    });
  async function place(moving = false) {
    const mine = ++turn;
    if (!scene) return;
    const zoom = map.getZoom();
    placed = zoom;
    if (zoom < NEAR) {
      nearby = [];
      if (zoom < MIDDLE)
        stand(
          groupSpots(scene.regions, scene.field, scene.chill),
          "far",
          moving,
        );
      else stand(spotsOf(scene.regions), "middle", moving);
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
    nearby = files.flatMap((f) => f ?? []);
    map.getSource("snow-dongs").setData(collect(nearby));
    if (nearby.length)
      stand(
        files.flatMap((f, i) => spotsOf(f ?? [], seen[i].properties.group)),
        "near",
        moving,
      );
    else stand(spotsOf(scene.regions), "middle", moving);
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
      nearby = [];
      asked = null;
      note?.remove();
      note = null;
      map.getCanvas().style.cursor = "";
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
