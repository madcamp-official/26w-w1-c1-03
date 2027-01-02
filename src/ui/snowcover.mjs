// 눈 쌓인 시·군을 깊이에 따라 네 단계로 칠합니다.
export const SNOW_LEVELS = [
  { from: 1, color: "#fbd88c", label: "1~4" },
  { from: 5, color: "#f4a95c", label: "5~9" },
  { from: 10, color: "#dd6a3c", label: "10~19" },
  { from: 20, color: "#a02c36", label: "20cm 이상" },
];
const LINE = "#8f3f2a";
export const snowLevel = (cm) =>
  SNOW_LEVELS.findLast((l) => cm >= l.from) ?? null;

// 1cm 넘게 쌓인 곳만 남기고 색과 글자를 붙입니다.
export function snowyRegions(regions, depths) {
  const features = [];
  for (const f of regions.features) {
    const cm = depths[f.properties.id],
      level = snowLevel(cm);
    if (level)
      features.push({
        ...f,
        properties: {
          ...f.properties,
          cm,
          color: level.color,
          text: `${f.properties.name} ${cm}cm`,
        },
      });
  }
  return { type: "FeatureCollection", features };
}

let regions = null;
export async function loadSnowCover() {
  regions ??= fetch("/snow-regions.json")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .catch((e) => {
      regions = null;
      throw e;
    });
  const [shapes, r] = await Promise.all([regions, fetch("/api/snow-cover")]);
  if (!r.ok) throw Error();
  const { at, depths } = await r.json();
  if (!depths) throw Error();
  return { at, data: snowyRegions(shapes, depths) };
}

const none = { type: "FeatureCollection", features: [] };
const CREDIT =
  '경계 <a href="https://sgis.kostat.go.kr">통계청 SGIS</a>·<a href="https://github.com/vuski/admdongkor">admdongkor</a> | 적설 <a href="https://open-meteo.com/">Open-Meteo</a>';

// 바다와 길, 글자 아래에 색을 깔고 깊이는 글자로도 적습니다.
export function atlasSnow(map) {
  return (data) => {
    const source = map.getSource("snow-cover");
    if (source) return source.setData(data ?? none);
    if (!data) return;
    // 출처가 길어져 단추를 가리므로 ⓘ 안으로 접어 둡니다.
    const credit = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
    credit?.classList.remove("maplibregl-compact-show");
    credit?.removeAttribute("open");
    map.addSource("snow-cover", {
      type: "geojson",
      data,
      attribution: CREDIT,
    });
    const colors = {
      id: "snow-cover",
      type: "fill",
      source: "snow-cover",
      paint: { "fill-color": ["get", "color"], "fill-opacity": 0.82 },
    };
    map.addLayer(colors, "ocean");
    map.addLayer(
      {
        id: "snow-cover-edge",
        type: "line",
        source: "snow-cover",
        paint: { "line-color": LINE, "line-width": 1, "line-opacity": 0.55 },
      },
      "ocean",
    );
    map.addLayer({
      id: "snow-cover-text",
      type: "symbol",
      source: "snow-cover",
      maxzoom: 12,
      layout: {
        "text-field": ["get", "text"],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 5, 11.5, 9, 15],
        "text-padding": 4,
        "symbol-sort-key": ["-", 0, ["get", "cm"]],
      },
      paint: {
        "text-color": "#5e1f17",
        "text-halo-color": "#ffffff",
        "text-halo-width": 2.2,
      },
    });
  };
}
export function leafletSnow(L, map) {
  let layer;
  return (data) => {
    layer?.remove();
    layer =
      data &&
      L.geoJSON(data, {
        attribution: CREDIT,
        style: (f) => ({
          fillColor: f.properties.color,
          fillOpacity: 0.6,
          color: LINE,
          weight: 1,
        }),
        onEachFeature: (f, shape) => shape.bindTooltip(f.properties.text),
      }).addTo(map);
  };
}
