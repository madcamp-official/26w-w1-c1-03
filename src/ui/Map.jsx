import SnowPhoto from "./Photo";
import { groups } from "./groups.mjs";
import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function iconUrl(p) {
  if (p.image) return "/api/photo/pin/" + p.id;
  if (!p.instagram) return "/pins/" + p.sample + ".png";
  return null;
}
let sdk;
function initialize(key) {
  return (sdk ??= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src =
      "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" +
      encodeURIComponent(key) +
      "&autoload=false";
    s.onload = () => (window.kakao?.maps ? window.kakao.maps.load(ok) : no());
    s.onerror = no;
    document.head.append(s);
  }));
}
export default function SnowMap({
  version,
  apiKey,
  pos,
  pick,
  open,
  area = "",
}) {
  const reload = useRef();
  useEffect(() => {
    reload.current?.();
  }, [version]);
  const ref = useRef(),
    active = useRef(),
    current = useRef();
  useEffect(() => {
    current.current = { pick, open, pos };
  }, [pick, open, pos]);
  const [stack, setStack] = useState([]);
  function button(rows, near, zoom) {
    const p = rows[0],
      el = document.createElement("button");
    el.type = "button";
    el.className = near ? "map-profile" : "map-count";
    el.setAttribute(
      "aria-label",
      near
        ? p.name + (rows.length > 1 ? " 외 " + (rows.length - 1) + "개" : "")
        : rows.length + "개 눈사람 확대",
    );
    if (near) {
      const img = document.createElement("img");
      img.src = iconUrl(p) || "/pins/0.png";
      img.alt = p.name;
      el.append(img);
      if (rows.length > 1) {
        const n = document.createElement("span");
        n.textContent = rows.length;
        el.append(n);
      }
    } else el.textContent = rows.length;
    el.onclick = (e) => {
      e.stopPropagation();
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
      serial = 0;
    const { pos, pick, open } = current.current,
      container = ref.current;
    const center = pos || [36.35, 127.8];
    async function load(bounds, show) {
      const n = ++serial;
      try {
        const r = await fetch(
          "/api/posts?" + new URLSearchParams({ bounds, area }),
        );
        if (!r.ok) throw Error();
        const rows = await r.json();
        if (!dead && n === serial) show(rows);
      } catch {
        if (!dead) warn("마커를 불러오지 못했어요");
      }
    }
    function leaflet() {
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
            : L.divIcon({ className: "pin", html: "☃", iconSize: [38, 38] }),
        });
      let marker;
      active.current = (xy) => {
        marker?.remove();
        marker = pin(xy, "위치").addTo(m);
        m.panTo(xy);
      };
      if (pick)
        m.on("click", (e) =>
          current.current.pick([e.latlng.lat, e.latlng.lng]),
        );
      if (pos) active.current(pos);
      if (open) {
        const update = () => {
          const b = m.getBounds();
          load(
            [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()],
            (rows) => {
              group.clearLayers();
              const near = m.getZoom() >= 12;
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
            },
          );
        };
        m.on("moveend", update);
        reload.current = update;
        update();
      }
      cleanup = () => m.remove();
    }
    function kakao() {
      if (dead) return;
      const K = window.kakao.maps,
        point = (xy) => new K.LatLng(...xy);
      const m = new K.Map(ref.current, {
        center: point(center),
        level: pos ? 3 : 13,
      });
      m.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
      let marker;
      active.current = (xy) => {
        marker?.setMap(null);
        marker = new K.Marker({ map: m, position: point(xy) });
        m.panTo(point(xy));
      };
      if (pos) active.current(pos);
      if (pick)
        K.event.addListener(m, "click", (e) =>
          current.current.pick([e.latLng.getLat(), e.latLng.getLng()]),
        );
      if (open) {
        let overlays = [];
        const update = () => {
          const b = m.getBounds(),
            s = b.getSouthWest(),
            n = b.getNorthEast();
          load([s.getLat(), n.getLat(), s.getLng(), n.getLng()], (rows) => {
            overlays.forEach((o) => o.setMap(null));
            const near = m.getLevel() <= 7,
              proj = m.getProjection();
            overlays = groups(
              rows,
              (p) => proj.containerPointFromCoords(point([p.lat, p.lng])),
              near,
            ).map((g) => {
              const p = g.rows[0],
                position = point([p.lat, p.lng]);
              const content = button(g.rows, near, () => {
                m.setCenter(position);
                m.setLevel(Math.min(7, m.getLevel() - 2));
              });
              return new K.CustomOverlay({
                map: m,
                position,
                content,
                clickable: true,
                xAnchor: 0.5,
                yAnchor: 0.5,
              });
            });
          });
        };
        K.event.addListener(m, "idle", update);
        reload.current = update;
        update();
        cleanup = () => {
          K.event.removeListener(m, "idle", update);
          overlays.forEach((o) => o.setMap(null));
        };
      }
      if (current.current.pos) active.current(current.current.pos);
    }
    if (apiKey) initialize(apiKey).then(kakao).catch(leaflet);
    else leaflet();
    return () => {
      reload.current = null;
      dead = true;
      cleanup?.();
      active.current = null;
      container?.replaceChildren();
    };
  }, [area, apiKey]);
  const [lat, lng] = pos || [];
  useEffect(() => {
    if (lat) active.current?.([lat, lng]);
  }, [lat, lng]);
  return (
    <div className="mapbox">
      <div ref={ref} className="map" />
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
              <SnowPhoto src={iconUrl(p) || "/pins/0.png"} alt="" />
              {p.name}
            </button>
          ))}
        </div>
      )}
      {warning && <small>{warning}</small>}
    </div>
  );
}
