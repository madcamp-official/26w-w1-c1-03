import Snowfall from "./Snowfall";
import { locate, cachedLocation, watchLocationPermission } from "./locate";
import { decorate } from "./storybook.mjs";
import SnowPhoto from "./Photo";
import { mood, traitsPin } from "./Art";
import { skyOf } from "./sky";
import { groups } from "./groups.mjs";
import { COOL_SPOTS } from "./coolSpots.mjs";
import { WARM_SPOTS, visibleSpots, spotMapUrl } from "./warmSpots.mjs";
import {
  WINTER_FESTIVALS,
  SUMMER_FESTIVALS,
  activeFestivals,
  visibleFestivals,
  festivalMapUrl,
  festivalSearchUrl,
} from "./festivals.mjs";
import React, { useCallback, useEffect, useRef, useState } from "react";

function iconUrl(p, weather) {
  if (summer())
    return (
      "/sand/pins/" +
      `${mood(p.sample, p.status, p.shore?.face)}-${noseOf(p.shore?.nose)}.png`
    );
  if (p.image && p.traits) return traitsPin(p, weather);
  if (p.image) return "/api/photo/pin/" + p.id + (p.observed ? "?v=" + p.observed : "");
  if (!p.instagram) return "/pins/" + mood(p.sample, p.status) + ".png";
  return null;
}
// 먼저 기본 배경으로 보여 주고, 날씨를 알게 되면 배경을 바꿉니다.
function weatherize(img, p) {
  if (!summer() && p?.image && p.traits)
    skyOf(p).then((weather) => {
      if (weather) img.src = iconUrl(p, weather);
    });
}
const markUrl = (p) => (p && iconUrl(p)) || plainPin();
import {
  Map as Atlas,
  setWorkerUrl,
  Marker,
  NavigationControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { winter } from "./winter.mjs";
import { noseOf } from "../lib/noses.mjs";
import { ripple, seaside } from "./seaside.mjs";
import { atlasSnow, leafletSnow, sizeByZoom } from "./snowcover.mjs";
import { seaLife } from "./snowSea.mjs";
import SnowCover from "./SnowCover";
import { say, seasonal, summer } from "./season";

// 겨울에는 몸 녹일 곳·겨울 축제, 여름에는 더위 식힐 곳·여름 축제를 둡니다.
const spots = () => (summer() ? COOL_SPOTS : WARM_SPOTS);
const spotsIn = (box, near) => visibleSpots(box, near, "", spots());
const festivals = () =>
  activeFestivals(summer() ? SUMMER_FESTIVALS : WINTER_FESTIVALS);
const festivalsIn = (box) =>
  visibleFestivals(box, summer() ? SUMMER_FESTIVALS : WINTER_FESTIVALS);
const FESTIVAL_TREE_ICON =
  '<path d="M12 3.2 7.5 8.8h2.3L6.2 13.7h2.5L4.8 18.6h14.4l-3.9-4.9h2.5l-3.6-4.9h2.3L12 3.2Z" fill="#2d7a4b" stroke="#1b1a1c" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<rect x="10.4" y="18.6" width="3.2" height="3" rx="0.6" fill="#8b5a34" stroke="#1b1a1c" stroke-width="1.4"/>' +
  '<circle cx="12" cy="2.8" r="1.45" fill="#f7c948" stroke="#1b1a1c" stroke-width="1"/>';
const SPOT_ICONS = {
  // 붕어빵과 따뜻한 잔
  snack:
    '<path d="M4 13c2.5-4.5 7.5-6 12-3.5c2 1.1 3.3 2.5 4 3.5c-.7 1-2 2.4-4 3.5C11.5 19 6.5 17.5 4 13Z"/><path d="M4 13l-2-2.2M4 13l-2 2.2M15.5 12.2h.01"/>',
  cafe: '<path d="M5 10h10v5a5 5 0 0 1-10 0v-5Zm10 1h2a2.5 2.5 0 0 1 0 5h-2M8 6.5c0-1 .8-1.5.8-2.5M12 6.5c0-1 .8-1.5.8-2.5"/>',
  // 빙수와 빨대 꽂은 컵
  bingsu:
    '<path d="M4 13h16a8 6.5 0 0 1-16 0ZM9 20.5h6M6 13a6 6 0 0 1 12 0M12 4.6h.01"/>',
  iced: '<path d="M6.5 9h11l-1.4 11.5H7.9ZM5 9h14M12 9l1.6-6H17M10 13h.01M13.5 16h.01"/>',
};
const STATUS_FILTERS = [
  ["alive_all", "전체"],
  ["생존 중", "생존 중"],
  ["녹는 중", "녹는 중"],
  ["사라짐", "사라짐"],
];

function applyStatusFilter(rows, statusFilter) {
  if (statusFilter === "사라짐") return rows.filter((p) => p.status === "사라짐");
  if (statusFilter === "생존 중") return rows.filter((p) => p.status === "생존 중");
  if (statusFilter === "녹는 중") return rows.filter((p) => p.status === "녹는 중");
  return rows.filter((p) => p.status !== "사라짐");
}

// 휴대폰에서 아래쪽 색 설명이 제주도를 가리지 않게 비워 두는 높이
const snowKeySpace = () => (innerWidth <= 600 ? 172 : undefined);
const plainPin = () =>
  summer() ? "/sand/pins/hello-pebble.png" : "/pins/hello.png";
export default function SnowMap({
  version,

  pos,
  mark,
  pick,
  open,
  area = "",
  active: isActive = true,
}) {
  const reload = useRef(),
    controls = useRef(),
    resizeRef = useRef();
  const [notice, note] = useState(
    open && !cachedLocation() ? "내 위치를 찾는 중…" : "",
  );
  const [stack, setStack] = useState([]);
  const [spot, setSpot] = useState(null);
  const [festival, setFestival] = useState(null);
  const [festivalPanelOpen, setFestivalPanelOpen] = useState(false);
  const [festivalScope, setFestivalScope] = useState("all");
  const [showFestivals, setShowFestivals] = useState(true);
  const showFestivalsRef = useRef(true);
  const [visibleRows, setVisibleRows] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("alive_all");
  const statusFilterRef = useRef("alive_all");
  const lastFetchedRef = useRef({ rows: [], includeGone: false, render: null });
  // 눈 쌓인 곳은 따로 봅니다. 켜면 눈사람과 가게, 축제 표시를 잠시 숨깁니다.
  const [snowView, setSnowView] = useState(false);
  const paintSnowRef = useRef(null),
    snowRef = useRef(null);
  const mapWrapRef = useRef(null);
  const ref = useRef(),
    active = useRef(),
    current = useRef();
  const quarterFestivals = open ? festivals() : [];
  const krFestivalsCount = quarterFestivals.filter((f) => f.region === "kr").length;
  const globalFestivalsCount = quarterFestivals.filter((f) => f.region === "global").length;
  const shownFestivals =
    festivalScope === "kr"
      ? quarterFestivals.filter((f) => f.region === "kr")
      : festivalScope === "global"
        ? quarterFestivals.filter((f) => f.region === "global")
        : quarterFestivals;
  function focusFestival(f) {
    setSnowView(false);
    if (!showFestivalsRef.current) {
      showFestivalsRef.current = true;
      setShowFestivals(true);
      reload.current?.();
    }
    setStack([]);
    setSpot(null);
    setDrawerOpen(false);
    setFestivalPanelOpen(false);
    setFestival(f);
    controls.current?.focusArea?.([[f.lat, f.lng]]);
  }
  useEffect(() => {
    showFestivalsRef.current = showFestivals;
  }, [showFestivals]);
  useEffect(() => {
    if (isActive) reload.current?.();
  }, [version, isActive]);
  useEffect(() => {
    if (!isActive) return;
    const id = requestAnimationFrame(() => {
      resizeRef.current?.();
    });
    return () => cancelAnimationFrame(id);
  }, [isActive]);
  useEffect(() => {
    if (!open) return;
    const q = area.trim();
    if (!q) return;
    let live = true;
    const t = setTimeout(async () => {
      setSnowView(false);
      try {
        const includeGone = statusFilterRef.current === "사라짐";
        const sp = new URLSearchParams({ area: q });
        if (includeGone) sp.set("filter", "archive");
        const r = await fetch(seasonal("/api/posts?" + sp));
        if (!r.ok || !live) return;
        const raw = await r.json();
        const rows = includeGone
          ? raw.filter((p) => p.status === "사라짐")
          : raw.filter((p) => p.status !== "사라짐");
        if (!live) return;
        if (rows.length > 0) {
          note("");
          controls.current?.focusArea?.(rows.map((p) => [p.lat, p.lng]));
          return;
        }
        const matchedFestivals = festivals().filter(
          (f) =>
            f.area.includes(q) ||
            f.country.includes(q) ||
            f.address.includes(q) ||
            f.name.includes(q) ||
            f.highlights.includes(q),
        );
        if (matchedFestivals.length > 0) {
          note("");
          setShowFestivals(true);
          controls.current?.focusArea?.(
            matchedFestivals.map((f) => [f.lat, f.lng]),
          );
          if (matchedFestivals.length === 1) {
            setSpot(null);
            setStack([]);
            setFestival(matchedFestivals[0]);
          }
          return;
        }
        const matchedSpots = spots().filter(
          (s) =>
            s.area.includes(q) || s.address.includes(q) || s.name.includes(q),
        );
        if (matchedSpots.length > 0) {
          note("");
          controls.current?.focusArea?.(
            matchedSpots.map((s) => [s.lat, s.lng]),
          );
        } else {
          note(`‘${q}’ 검색 결과가 아직 없어요.`);
        }
      } catch {
        // ignore transient search errors
      }
    }, 320);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [area, open]);
  useEffect(() => {
    current.current = { pick, open, pos, mark };
  }, [pick, open, pos, mark]);
  // 지도가 준비되기 전에 자료가 오면 기억해 두었다가 그립니다.
  const showSnow = useCallback((data) => {
    snowRef.current = data;
    paintSnowRef.current?.(data);
  }, []);
  function toggleSnowView() {
    setStack([]);
    setSpot(null);
    setFestival(null);
    setDrawerOpen(false);
    setFestivalPanelOpen(false);
    if (!snowView) controls.current?.all(snowKeySpace());
    setSnowView(!snowView);
  }
  function toggleFestivalPanel() {
    setFestivalPanelOpen((prev) => {
      const next = !prev;
      if (next) {
        setStack([]);
        setSpot(null);
        setFestival(null);
        setDrawerOpen(false);
      }
      return next;
    });
  }
  function toggleFestivals() {
    const next = !showFestivals;
    showFestivalsRef.current = next;
    setShowFestivals(next);
    if (!next) setFestival(null);
    reload.current?.();
  }
  function selectStatusFilter(next) {
    const prevIncludeGone = statusFilterRef.current === "사라짐";
    const nextIncludeGone = next === "사라짐";
    statusFilterRef.current = next;
    setStatusFilter(next);
    setStack([]);
    if (prevIncludeGone !== nextIncludeGone) {
      reload.current?.();
    } else if (lastFetchedRef.current.render) {
      const filtered = applyStatusFilter(lastFetchedRef.current.rows, next);
      setVisibleRows(filtered);
      lastFetchedRef.current.render(filtered);
    }
  }
  function spotButton(s) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "map-spot " + s.kind;
    el.title = s.name + " · 근처 쉴 곳";
    el.setAttribute("aria-label", s.name + " 근처 쉴 곳 보기");
    el.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      SPOT_ICONS[
        s.kind === "snack"
          ? summer()
            ? "bingsu"
            : "snack"
          : summer()
            ? "iced"
            : "cafe"
      ] +
      "</svg>";
    el.onclick = (e) => {
      e.stopPropagation();
      setStack([]);
      setFestival(null);
      setFestivalPanelOpen(false);
      setSpot(s);
    };
    return el;
  }
  function festivalButton(f, near) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "map-festival" + (near ? " expanded" : "");
    el.title = `${f.name} (${f.period})`;
    el.setAttribute(
      "aria-label",
      `${f.name} · ${summer() ? "여름" : "겨울"} 축제 보기`,
    );
    const icon = summer()
      ? '<img class="festival-icon-img" src="/sand/festival-shell.png?v=3" alt="" />'
      : '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        FESTIVAL_TREE_ICON +
        "</svg>";
    el.innerHTML = near
      ? icon + `<span>${f.shortName}</span>`
      : icon;
    el.onclick = (e) => {
      e.stopPropagation();
      setStack([]);
      setSpot(null);
      setDrawerOpen(false);
      setFestivalPanelOpen(false);
      setFestival(f);
    };
    return el;
  }
  // 지도가 바깥 상자를 옮기므로, 줌에 맞춘 크기는 안쪽 단추에만 줍니다.
  function pinned(el) {
    const host = document.createElement("div");
    host.className = "pin-host";
    host.append(el);
    return host;
  }
  function button(rows, near, zoom) {
    const p = rows[0],
      el = document.createElement("button");
    el.type = "button";
    el.className = near ? "map-profile" : "map-count";
    el.setAttribute(
      "aria-label",
      near
        ? p.name + (rows.length > 1 ? " 외 " + (rows.length - 1) + "개" : "")
        : rows.length + say("개 눈사람 확대"),
    );
    if (near) {
      const img = document.createElement("img");
      img.src = iconUrl(p) || plainPin();
      img.alt = p.name;
      weatherize(img, p);
      el.append(img);
      if (rows.length > 1) {
        const n = document.createElement("span");
        n.textContent = rows.length;
        el.append(n);
      }
    } else el.textContent = rows.length;
    el.onclick = (e) => {
      e.stopPropagation();
      setSpot(null);
      setFestival(null);
      setFestivalPanelOpen(false);
      if (!near) zoom();
      else if (rows.length > 1) setStack(rows);
      else current.current.open(p.id);
    };
    return el;
  }
  const [warning, warn] = useState("");
  useEffect(() => {
    let dead = false,
      cleanup,
      stopPermWatch,
      serial = 0;
    const { pos, pick, open } = current.current,
      container = ref.current;
    const center = pos || cachedLocation() || [36.35, 127.8];
    let version = 0,
      last = cachedLocation();
    function attach(focus, overview, focusArea) {
      const globe = document.createElement("div");
      globe.className = "my-globe";
      globe.setAttribute("aria-label", "내 위치");
      globe.innerHTML = "<span>내 위치</span>";
      let timer;
      async function here(auto = false) {
        const id = ++version;
        clearTimeout(timer);
        if (!auto || !last) note("내 위치를 찾는 중…");
        try {
          const xy = await locate({
            force: !auto,
            timeout: auto ? 5000 : 7000,
          });
          if (dead || id !== version) return;
          last = xy;
          container.classList.remove("far-view");
          focus(xy, globe);
          reload.current?.();
          note("");
        } catch {
          if (!dead && id === version) {
            overview();
            note(
              auto
                ? "위치 권한이 없어 전국 지도로 표시해요."
                : "위치 권한을 허용한 뒤 ‘내 위치’를 눌러 주세요.",
            );
            if (auto) {
              timer = setTimeout(() => {
                if (!dead && id === version) note("");
              }, 3500);
            }
          }
        }
      }
      stopPermWatch?.();
      stopPermWatch = watchLocationPermission(() => {
        if (!dead) here(false);
      });
      controls.current = {
        here: () => here(false),
        all: (bottom) => {
          version++;
          clearTimeout(timer);
          note("");
          overview(bottom);
        },
        focusArea: (points) => {
          version++;
          clearTimeout(timer);
          focusArea?.(points);
        },
      };
      if (last) {
        focus(last, globe);
        note("");
      } else {
        queueMicrotask(() => {
          if (!dead) here(true);
        });
      }
    }
    async function load(bounds, show) {
      const n = ++serial;
      const includeGone = statusFilterRef.current === "사라짐";
      try {
        const qs = new URLSearchParams({ bounds });
        if (includeGone) qs.set("includeGone", "1");
        const r = await fetch(seasonal("/api/posts?" + qs));
        if (!r.ok) throw Error();
        const rawRows = await r.json();
        if (!dead && n === serial) {
          warn("");
          lastFetchedRef.current = { rows: rawRows, includeGone, render: show };
          const filtered = applyStatusFilter(rawRows, statusFilterRef.current);
          setVisibleRows(filtered);
          show(filtered);
        }
      } catch {
        if (!dead) warn("마커를 불러오지 못했어요");
      }
    }
    async function leaflet() {
      if (dead) return;
      const [{ default: L }] = await Promise.all([
        import("leaflet"),
        import("leaflet/dist/leaflet.css"),
      ]);
      if (dead) return;
      const m = L.map(ref.current).setView(center, pos ? 15 : 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      })
        .on("tileerror", () => warn("지도 연결을 확인하세요"))
        .addTo(m);
      const group = L.layerGroup().addTo(m);
      paintSnowRef.current = leafletSnow(L, m);
      paintSnowRef.current(snowRef.current);
      let moveTimer = null;
      const pin = (xy, title, url) =>
        L.marker(xy, {
          title,
          icon: url
            ? L.icon({
                iconUrl: url,
                iconSize: [54, 54],
                iconAnchor: [27, 27],
                className: "art-pin",
              })
            : L.divIcon({
                className: "pin",
                html: summer() ? "" : "☃",
                iconSize: [38, 38],
              }),
        });
      let marker;
      active.current = (xy) => {
        marker?.remove();
        if (!xy) return;
        marker = pin(xy, "위치", markUrl(current.current.mark)).addTo(m);
        if (pick && m.getZoom() < 14) m.setView(xy, 15);
        else m.panTo(xy);
      };
      if (pick) {
        m.on("click", (e) =>
          current.current.pick([e.latlng.lat, e.latlng.lng]),
        );
        let pickMine;
        const showPickMine = (xy) => {
          const globe = document.createElement("div");
          globe.className = "my-globe";
          globe.setAttribute("aria-label", "내 위치");
          globe.innerHTML = "<span>내 위치</span>";
          pickMine?.remove();
          pickMine = L.marker(xy, {
            interactive: false,
            keyboard: false,
            icon: L.divIcon({
              className: "my-host",
              html: globe,
              iconSize: [64, 80],
              iconAnchor: [32, 80],
            }),
          }).addTo(m);
          if (!current.current.pos) m.setView(xy, 14);
        };
        const locatePickMine = (force = false) =>
          locate({ force, timeout: 5000 })
            .then((xy) => {
              if (!dead) {
                last = xy;
                showPickMine(xy);
              }
            })
            .catch(() => {});
        stopPermWatch?.();
        stopPermWatch = watchLocationPermission(() => {
          if (!dead) locatePickMine(true);
        });
        if (last) showPickMine(last);
        else locatePickMine(false);
      }
      if (pos) active.current(pos);
      else
        m.fitBounds(
          [
            [33.15, 125.8],
            [38.55, 129.85],
          ],
          { paddingTopLeft: [30, 60], paddingBottomRight: [30, 105] },
        );
      if (open) {
        m.on("zoom", () =>
          container.classList.toggle("far-view", m.getZoom() < 12),
        );
        let mine;
        attach(
          (xy, globe) => {
            mine?.remove();
            mine = L.marker(xy, {
              interactive: false,
              keyboard: false,
              icon: L.divIcon({
                className: "my-host",
                html: globe,
                iconSize: [64, 80],
                iconAnchor: [32, 80],
              }),
            }).addTo(m);
            m.setView(xy, 16);
          },
          (bottom = 105) =>
            m.fitBounds(
              [
                [33.15, 125.8],
                [38.55, 129.85],
              ],
              { paddingTopLeft: [30, 60], paddingBottomRight: [30, bottom] },
            ),
          (points) => {
            if (!points.length) return;
            if (points.length === 1) m.setView(points[0], 13);
            else
              m.fitBounds(points, {
                padding: [50, 50],
                maxZoom: 13,
              });
          },
        );
        const update = () => {
          const b = m.getBounds();
          const box = [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()];
          load(box, (rows) => {
            group.clearLayers();
            const near = m.getZoom() >= 12;
            for (const s of spotsIn(box, near)) {
              const el = spotButton(s);
              L.DomEvent.disableClickPropagation(el);
              group.addLayer(
                L.marker([s.lat, s.lng], {
                  keyboard: false,
                  zIndexOffset: -100,
                  icon: L.divIcon({
                    html: el,
                    className: "spot-host",
                    iconSize: [30, 30],
                  }),
                }),
              );
            }
            if (showFestivalsRef.current) {
              for (const f of festivalsIn(box)) {
                const el = festivalButton(f, near);
                L.DomEvent.disableClickPropagation(el);
                group.addLayer(
                  L.marker([f.lat, f.lng], {
                    keyboard: false,
                    zIndexOffset: 50,
                    icon: L.divIcon({
                      html: el,
                      className: "festival-host",
                      iconSize: near ? [120, 30] : [30, 30],
                    }),
                  }),
                );
              }
            }
            for (const g of groups(
              rows,
              (p) => m.latLngToContainerPoint([p.lat, p.lng]),
              near,
            )) {
              const p = g.rows[0],
                xy = [p.lat, p.lng];
              const el = button(g.rows, near, () =>
                m.setView(xy, Math.max(12, m.getZoom() + 2)),
              );
              L.DomEvent.disableClickPropagation(el);
              group.addLayer(
                L.marker(xy, {
                  keyboard: false,
                  icon: L.divIcon({
                    html: el,
                    className: "profile-host",
                    iconSize: near ? [54, 54] : [42, 42],
                  }),
                }),
              );
            }
          });
        };
        const scheduleUpdate = () => {
          clearTimeout(moveTimer);
          moveTimer = setTimeout(update, 120);
        };
        m.on("click", () => {
          setSpot(null);
          setFestival(null);
          setStack([]);
          setDrawerOpen(false);
          setFestivalPanelOpen(false);
        });
        m.on("moveend", scheduleUpdate);
        reload.current = update;
        resizeRef.current = () => m.invalidateSize();
        update();
      }
      cleanup = () => {
        clearTimeout(moveTimer);
        resizeRef.current = null;
        m.remove();
      };
    }
    function atlas() {
      let m;
      try {
        setWorkerUrl("/map-worker");
        m = new Atlas({
          container,
          style: summer() ? seaside() : winter(),
          center: [center[1], center[0]],
          zoom: pos || (open && last) ? 15 : 6.1,
          minZoom: 1.5,
          maxZoom: 18,
          dragRotate: false,
          pitchWithRotate: false,
          renderWorldCopies: false,
          fadeDuration: 0,
          localIdeographFontFamily:
            "Malgun Gothic, Apple SD Gothic Neo, sans-serif",
          attributionControl: { compact: true },
        });
      } catch {
        container.replaceChildren();
        leaflet();
        return;
      }
      const overview = (bottom = open ? 105 : 48) =>
        m.fitBounds(
          [
            [125.8, 33.15],
            [129.85, 38.55],
          ],
          {
            // 휴대폰의 눈 지도에서는 표지판이 단추에 가리지 않게 더 내립니다.
            padding: {
              top: bottom > 120 ? 84 : 62,
              bottom,
              left: 30,
              right: 30,
            },
            duration: 0,
          },
        );
      if (!pos && !(open && last)) overview();
      m.addControl(
        new NavigationControl({ showCompass: false }),
        "bottom-right",
      );
      let pin,
        marks = [],
        spotMarks = [],
        festivalMarks = [],
        failed = false,
        moveTimer = null;
      m.once("load", () => {
        if (dead || failed) return;
        if (!summer()) {
          sizeByZoom(m);
          seaLife(m, Marker);
        }
        paintSnowRef.current = atlasSnow(m, Marker);
        paintSnowRef.current(snowRef.current);
      });
      m.once("load", () =>
        (summer() ? ripple : decorate)(m, () => dead || failed).catch(() =>
          warn("지도 장식을 불러오지 못했어요."),
        ),
      );
      function fallback() {
        if (dead || failed) return;
        failed = true;
        serial++;
        paintSnowRef.current = null;
        m.remove();
        container.replaceChildren();
        leaflet();
      }
      m.on("error", (e) => {
        if (e.sourceId === "world" && !m.isSourceLoaded("world"))
          queueMicrotask(fallback);
      });
      active.current = (xy) => {
        if (!xy) {
          pin?.remove();
          return;
        }
        const [lat, lng] = xy;
        pin?.remove();
        const img = document.createElement("img");
        img.src = markUrl(current.current.mark);
        weatherize(img, current.current.mark);
        img.className = "focus-snow";
        img.alt = "선택 위치";
        pin = new Marker({ element: img }).setLngLat([lng, lat]).addTo(m);
        m.easeTo({
          center: [lng, lat],
          zoom: Math.max(14, m.getZoom()),
          duration: 400,
        });
      };
      if (pos) active.current(pos);
      if (pick) {
        m.on("click", ({ lngLat: v }) => current.current.pick([v.lat, v.lng]));
        let pickMine;
        const showPickMine = ([lat, lng]) => {
          const globe = document.createElement("div");
          globe.className = "my-globe";
          globe.setAttribute("aria-label", "내 위치");
          globe.innerHTML = "<span>내 위치</span>";
          pickMine?.remove();
          pickMine = new Marker({ element: globe, anchor: "bottom" })
            .setLngLat([lng, lat])
            .addTo(m);
          if (!current.current.pos) m.jumpTo({ center: [lng, lat], zoom: 14 });
        };
        const locatePickMine = (force = false) =>
          locate({ force, timeout: 5000 })
            .then((xy) => {
              if (!dead) {
                last = xy;
                showPickMine(xy);
              }
            })
            .catch(() => {});
        stopPermWatch?.();
        stopPermWatch = watchLocationPermission(() => {
          if (!dead) locatePickMine(true);
        });
        if (last) showPickMine(last);
        else locatePickMine(false);
      }
      if (open) {
        let mine;
        m.on("zoom", () =>
          container.classList.toggle("far-view", m.getZoom() < 11),
        );
        attach(
          ([lat, lng], globe) => {
            if (!mine) mine = new Marker({ element: globe, anchor: "bottom" });
            mine.setLngLat([lng, lat]).addTo(m);
            m.jumpTo({ center: [lng, lat], zoom: 15 });
          },
          overview,
          (points) => {
            if (!points.length) return;
            if (points.length === 1) {
              m.flyTo({
                center: [points[0][1], points[0][0]],
                zoom: 13,
                duration: 650,
              });
              return;
            }
            const lats = points.map((p) => p[0]),
              lngs = points.map((p) => p[1]);
            m.fitBounds(
              [
                [Math.min(...lngs), Math.min(...lats)],
                [Math.max(...lngs), Math.max(...lats)],
              ],
              { padding: 70, maxZoom: 13, duration: 650 },
            );
          },
        );
        const update = () => {
          const b = m.getBounds();
          const box = [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()];
          load(box, (rows) => {
            if (failed) return;
            marks.forEach((pin) => pin.remove());
            spotMarks.forEach((pin) => pin.remove());
            festivalMarks.forEach((pin) => pin.remove());
            const near = m.getZoom() >= 11;
            spotMarks = spotsIn(box, near).map((s) =>
              new Marker({ element: pinned(spotButton(s)) })
                .setLngLat([s.lng, s.lat])
                .addTo(m),
            );
            festivalMarks = showFestivalsRef.current
              ? festivalsIn(box).map((f) =>
                  new Marker({ element: pinned(festivalButton(f, near)) })
                    .setLngLat([f.lng, f.lat])
                    .addTo(m),
                )
              : [];
            marks = groups(rows, (p) => m.project([p.lng, p.lat]), near).map(
              (g) => {
                const p = g.rows[0],
                  xy = [p.lng, p.lat];
                const element = button(g.rows, near, () =>
                  m.flyTo({ center: xy, zoom: 12, duration: 720 }),
                );
                return new Marker({ element: pinned(element) }).setLngLat(xy).addTo(m);
              },
            );
          });
        };
        const scheduleUpdate = () => {
          clearTimeout(moveTimer);
          moveTimer = setTimeout(update, 120);
        };
        m.on("click", () => {
          setSpot(null);
          setFestival(null);
          setStack([]);
          setDrawerOpen(false);
          setFestivalPanelOpen(false);
        });
        reload.current = update;
        resizeRef.current = () => m.resize();
        m.on("moveend", scheduleUpdate);
        // 빠르게 줄여도 표시가 한곳에 뭉치지 않게, 줌하는 동안에는 받아 둔 목록으로 바로 다시 묶습니다.
        let drawn = m.getZoom();
        m.on("zoom", () => {
          const kept = lastFetchedRef.current;
          if (!kept?.render || Math.abs(m.getZoom() - drawn) < 0.2) return;
          drawn = m.getZoom();
          kept.render(applyStatusFilter(kept.rows, statusFilterRef.current));
        });
        update();
      }
      cleanup = () => {
        clearTimeout(moveTimer);
        resizeRef.current = null;
        m.remove();
      };
    }
    atlas();
    return () => {
      controls.current = null;
      reload.current = null;
      paintSnowRef.current = null;
      dead = true;
      stopPermWatch?.();
      cleanup?.();
      active.current = null;
      container?.replaceChildren();
    };
  }, []);
  const [lat, lng] = pos || [];
  useEffect(() => {
    active.current?.(lat ? [lat, lng] : null);
  }, [lat, lng]);
  return (
    <div className="map-area">
      <div ref={mapWrapRef} className={"mapbox atlas" + (snowView ? " snow-view" : "")}>
      <div ref={ref} className="map" />
      {!summer() && isActive && <Snowfall />}
      {open && (
        <>
          <div aria-hidden="true" className="garland" />
          <div className="map-status-filters" role="group" aria-label="지도 상태 필터">
            {STATUS_FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={statusFilter === key}
                className={statusFilter === key ? "selected" : ""}
                onClick={() => selectStatusFilter(key)}
              >
                {say(label)}
              </button>
            ))}
          </div>
          {!summer() && (
            <SnowCover
              on={snowView}
              toggle={toggleSnowView}
              active={isActive}
              show={showSnow}
            />
          )}
          <div className="map-choices">
            <button
              type="button"
              onClick={() => {
                setStack([]);
                setSpot(null);
                setFestival(null);
                setDrawerOpen(false);
                setFestivalPanelOpen(false);
                controls.current?.here();
              }}
            >
              내 위치
            </button>
            <button
              type="button"
              onClick={() => {
                setStack([]);
                setSpot(null);
                setFestival(null);
                setDrawerOpen(false);
                setFestivalPanelOpen(false);
                controls.current?.all(snowView ? snowKeySpace() : undefined);
              }}
            >
              전국 보기
            </button>
            <button
              type="button"
              className={"fest-toggle" + (festivalPanelOpen ? " on" : "")}
              aria-expanded={festivalPanelOpen}
              onClick={toggleFestivalPanel}
            >
              {summer() ? "여름 축제" : "겨울 축제"}{" "}
              <em>{quarterFestivals.length}</em>{" "}
              <span aria-hidden="true">{festivalPanelOpen ? "▾" : "▴"}</span>
            </button>
          </div>
          {!snowView && festivalPanelOpen && (
            <section
              className="festival-popover"
              aria-label={summer() ? "이번 분기 여름 축제" : "이번 분기 겨울 축제"}
            >
              <div className="festival-popover-head">
                <div className="festival-popover-title">
                  <h3>
                    {quarterFestivals[0]?.quarterLabel?.includes("예정")
                      ? summer()
                        ? "다가오는 세계 여름 축제"
                        : "다가오는 세계 겨울 축제"
                      : summer()
                        ? "이번 분기 세계 여름 축제"
                        : "이번 분기 세계 겨울 축제"}
                  </h3>
                  <div className="festival-popover-controls">
                    <button
                      type="button"
                      className={"festival-pin-toggle" + (showFestivals ? " on" : "")}
                      aria-pressed={showFestivals}
                      onClick={toggleFestivals}
                    >
                      지도 핀 {showFestivals ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      className="spot-close"
                      aria-label="축제 목록 닫기"
                      onClick={() => setFestivalPanelOpen(false)}
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div className="festival-scope-tabs" role="tablist" aria-label="축제 지역 범위">
                  {[
                    ["all", `전체 ${quarterFestivals.length}`],
                    ["kr", `국내 ${krFestivalsCount}`],
                    ["global", `해외 ${globalFestivalsCount}`],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={festivalScope === k}
                      className={festivalScope === k ? "selected" : ""}
                      onClick={() => setFestivalScope(k)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {!shownFestivals.length ? (
                <p className="festival-board-empty">
                  선택한 범위에 아직 끝나지 않은 {summer() ? "여름" : "겨울"} 축제가
                  없어요.
                </p>
              ) : (
                <div className="festival-popover-list">
                  {shownFestivals.map((f) => (
                    <article
                      key={f.id}
                      className={
                        "festival-item" +
                        (festival?.id === f.id ? " active" : "")
                      }
                    >
                      <div className="festival-item-top">
                        <span className={"festival-status " + f.status}>
                          {f.status === "ongoing"
                            ? "진행 중"
                            : f.daysUntil <= 30
                              ? `D-${f.daysUntil}`
                              : f.quarterLabel}
                        </span>
                        <span className="festival-country">
                          {f.country}
                        </span>
                        <span className="festival-period">{f.period}</span>
                      </div>
                      <h4>{f.name}</h4>
                      <p className="festival-item-area">{f.area}</p>
                      <p className="festival-item-hi">{f.highlights}</p>
                      <div className="festival-item-actions">
                        <button
                          type="button"
                          className="festival-go-btn"
                          onClick={() => focusFestival(f)}
                        >
                          지도에서 보기
                        </button>
                        <a
                          href={festivalSearchUrl(f)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          일정 검색 ↗
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
          {!snowView && !spot && !festival && !festivalPanelOpen && !stack.length && (
            <div className={"map-drawer" + (drawerOpen ? " open" : "")}>
              <button
                type="button"
                className="map-drawer-toggle"
                aria-expanded={drawerOpen}
                onClick={() => {
                  setFestivalPanelOpen(false);
                  setDrawerOpen((v) => !v);
                }}
              >
                <span>
                  이 화면 {say("눈사람")} <strong>{visibleRows.length}</strong>개
                </span>
                <span aria-hidden="true">{drawerOpen ? "▾" : "▴"}</span>
              </button>
              {drawerOpen && (
                <div className="map-drawer-list" role="region" aria-label={`이 화면 ${say("눈사람")} 목록`}>
                  {!visibleRows.length ? (
                    <p className="map-drawer-empty">
                      {statusFilter === "alive_all"
                        ? `이 범위에 살아있는 ${say("눈사람")}이 없어요. 지도를 넓혀 보세요!`
                        : `이 범위에 ‘${say(statusFilter)}’ 상태의 ${say("눈사람")}이 없어요.`}
                    </p>
                  ) : (
                    visibleRows.slice(0, 40).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="map-drawer-row"
                        onClick={() => {
                          setDrawerOpen(false);
                          open(p.id);
                        }}
                      >
                        <SnowPhoto src={iconUrl(p) || plainPin()} alt="" />
                        <span className="map-drawer-info">
                          <strong>{p.name}</strong>
                          <small>
                            {p.area} · 방문 {p.visits ?? 0} · ♥ {p.hearts ?? 0}
                          </small>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
          {notice && (
            <div role="status" className="location-note">
              {notice}
            </div>
          )}
        </>
      )}
      {festival && (
        <aside className="spot-card festival-card" aria-label={festival.name}>
          <div className="spot-top">
            <span className="spot-label festival-label">
              {summer() ? "여름 축제" : "겨울 축제"}
              <em className={"festival-status " + (festival.status || "upcoming")}>
                {festival.status === "ongoing"
                  ? "진행 중"
                  : festival.daysUntil && festival.daysUntil <= 30
                    ? `D-${festival.daysUntil} 예정`
                    : festival.quarterLabel || "예정"}
              </em>
              <em className="festival-period">{festival.period}</em>
            </span>
            <button
              type="button"
              className="spot-close"
              aria-label="닫기"
              onClick={() => setFestival(null)}
            >
              ×
            </button>
          </div>
          <strong>{festival.name}</strong>
          <p className="festival-highlights">{festival.highlights}</p>
          <p className="spot-menu">{festival.summary}</p>
          <div className="spot-foot">
            <span>{festival.address}</span>
            <span className="festival-links">
              <a href={festivalMapUrl(festival)} target="_blank" rel="noreferrer">
                지도 ↗
              </a>
              <a href={festivalSearchUrl(festival)} target="_blank" rel="noreferrer">
                일정 검색 ↗
              </a>
            </span>
          </div>
        </aside>
      )}
      {spot && (
        <aside className="spot-card" aria-label={spot.name}>
          <div className="spot-top">
            <span className="spot-label">
              {summer() ? "근처 더위 식힐 곳" : "근처 몸 녹일 곳"} ·{" "}
              {spot.kind !== "snack"
                ? "카페"
                : summer()
                  ? "시원한 간식"
                  : "겨울 간식"}
              {spot.perk && <em className="spot-partner">제휴</em>}
            </span>
            <button
              type="button"
              className="spot-close"
              aria-label="닫기"
              onClick={() => setSpot(null)}
            >
              ×
            </button>
          </div>
          <strong>{spot.name}</strong>
          <p className="spot-menu">{spot.menu}</p>
          {spot.perk && <p className="spot-perk">{spot.perk}</p>}
          <div className="spot-foot">
            <span>{spot.address}</span>
            <a href={spotMapUrl(spot)} target="_blank" rel="noreferrer">
              지도 보기 ↗
            </a>
          </div>
        </aside>
      )}
      {stack.length > 0 && (
        <div className="stack">
          <button onClick={() => setStack([])}>닫기 ×</button>
          {stack.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setStack([]);
                open(p.id);
              }}
            >
              <SnowPhoto src={iconUrl(p) || plainPin()} alt="" />
              {p.name}
            </button>
          ))}
        </div>
      )}
      {warning && <small>{warning}</small>}
      </div>
    </div>
  );
}
