// A winter atlas drawn from OpenMapTiles geometry, with separate layers for
// water, coastlines, snow, forest, roads, buildings and Korean labels.
export function winter() {
  const layers = [
    {
      id: "snow",
      type: "background",
      paint: { "background-color": "#fcf3e7" },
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
  add(
    "forests",
    "landcover",
    "fill",
    { "fill-color": "#d5eae0", "fill-opacity": 1 },
    { filter: match("wood") },
  );
  add(
    "parks",
    "park",
    "fill",
    { "fill-color": "#a1d5be", "fill-opacity": 0.7 },
    { minzoom: 10 },
  );
  add("ocean", "water", "fill", { "fill-color": "#6faec1" });
  add("foam", "water", "line", {
    "line-color": "#fffefd",
    "line-width": scale(5, 2, 9, 6, 14, 9),
    "line-opacity": 0.55,
  });
  add("shore", "water", "line", {
    "line-color": "#e4ffff",
    "line-width": scale(5, 0.6, 9, 1.6, 14, 3),
  });
  add(
    "rivers",
    "waterway",
    "line",
    { "line-color": "#90ced3", "line-width": scale(9, 0.5, 16, 4) },
    { minzoom: 9 },
  );
  add(
    "lanes",
    "transportation",
    "line",
    {
      "line-color": "#dab79e",
      "line-opacity": scale(12, 0, 15, 0.52, 18, 0.73),
      "line-width": scale(12, 0.6, 18, 4),
    },
    {
      minzoom: 12,
      filter: match(
        "primary",
        "secondary",
        "tertiary",
        "minor",
        "motorway",
        "trunk",
      ),
      layout: { "line-cap": "round", "line-join": "round" },
    },
  );
  const label = (id, source, minzoom, filter, size, color, layout = {}) =>
    add(
      id,
      source,
      "symbol",
      {
        "text-color": color,
        "text-halo-color": "#fffaf0",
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
    "#93695b",
    { "symbol-placement": "line" },
  );
  label(
    "districts",
    "place",
    9,
    match("village", "suburb", "neighbourhood", "quarter", "hamlet"),
    12,
    "#4e7768",
  );
  label("town-label", "place", 7, match("town"), 13, "#775658");
  label(
    "cities",
    "place",
    4,
    match("city"),
    scale(5, 12, 9, 17, 14, 20),
    "#714d48",
    { "text-offset": [0, 2.55] },
  );
  return {
    version: 8,
    sources: {
      world: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    layers,
  };
}
