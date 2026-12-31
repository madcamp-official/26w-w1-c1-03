// A winter atlas drawn from OpenMapTiles geometry, with separate layers for
// water, coastlines, snow, forest, roads, buildings and Korean labels.
export function winter() {
  const layers = [
    {
      id: "snow",
      type: "background",
      paint: { "background-color": "#e3edff" },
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
  add("forests", "landcover", "fill", {
    "fill-color": [
      "match",
      ["get", "class"],
      "wood",
      "#9cd9d5",
      "grass",
      "#c0e6e6",
      "ice",
      "#fbffff",
      "#d1dff5",
    ],
    "fill-opacity": 0.85,
  });
  add(
    "parks",
    "park",
    "fill",
    { "fill-color": "#8ad6d1", "fill-opacity": 0.45 },
    { minzoom: 8 },
  );
  add(
    "towns",
    "landuse",
    "fill",
    {
      "fill-color": [
        "match",
        ["get", "class"],
        "residential",
        "#ebebff",
        "commercial",
        "#f5e5f5",
        "industrial",
        "#d7d7ee",
        "grass",
        "#ace4da",
        "#cee0fc",
      ],
    },
    { minzoom: 10 },
  );
  add("ocean", "water", "fill", {
    "fill-color": scale(5, "#4168aa", 9, "#599bd1", 15, "#81d5ee"),
  });
  add("shore", "water", "line", {
    "line-color": "#b0f2ff",
    "line-width": scale(5, 1, 9, 3, 14, 5),
    "line-opacity": 0.8,
  });
  add("rivers", "waterway", "line", {
    "line-color": "#65b9df",
    "line-width": scale(7, 0.5, 16, 4),
  });
  add(
    "limits",
    "boundary",
    "line",
    { "line-color": "#8097c8", "line-dasharray": [2, 3], "line-width": 1.2 },
    { filter: ["<=", "admin_level", 6] },
  );
  add(
    "buildings",
    "building",
    "fill",
    { "fill-color": "#bdcdea", "fill-outline-color": "#a3b9dc" },
    { minzoom: 14 },
  );
  for (const [id, minzoom, filter, color, width] of [
    ["streets", 12, match("minor", "service", "path", "track"), "#ffffff", 5],
    ["roads", 9, match("primary", "secondary", "tertiary"), "#fffbf5", 9],
    ["expressways", 7, match("motorway", "trunk"), "#fff0c3", 12],
  ]) {
    for (const edge of [true, false])
      add(
        id + (edge ? "-edge" : ""),
        "transportation",
        "line",
        {
          "line-color": edge ? "#9fb5db" : color,
          "line-width": scale(
            minzoom,
            edge ? 1.7 : 0.9,
            17,
            width + (edge ? 2 : 0),
          ),
        },
        {
          minzoom,
          filter,
          layout: { "line-cap": "round", "line-join": "round" },
        },
      );
  }
  const label = (id, source, minzoom, filter, size, color, layout = {}) =>
    add(
      id,
      source,
      "symbol",
      {
        "text-color": color,
        "text-halo-color": "#f7fbff",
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
    14,
    ["has", "name"],
    11,
    "#556994",
    { "symbol-placement": "line" },
  );
  label(
    "districts",
    "place",
    9,
    match("village", "suburb", "neighbourhood", "quarter", "hamlet"),
    12,
    "#3f5f8e",
  );
  label("town-label", "place", 7, match("town"), 13, "#355681");
  label(
    "cities",
    "place",
    4,
    match("city"),
    scale(5, 12, 9, 17, 14, 20),
    "#153c69",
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
