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
import {
  Map as Atlas,
  setWorkerUrl,
  Marker,
  NavigationControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { winter } from "./winter.mjs";
export default function SnowMap({
  version,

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
        if (!xy) return;
        marker = pin(xy, "위치", "/pins/0.png").addTo(m);
        if (pick && m.getZoom() < 14) m.setView(xy, 15);
        else m.panTo(xy);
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
    function atlas() {
      let m;
      try {
        setWorkerUrl("/map-worker");
        m = new Atlas({
          container,
          style: winter(),
          center: [center[1], center[0]],
          zoom: pos ? 15 : 6.1,
          minZoom: 4,
          maxZoom: 18,
          dragRotate: false,
          pitchWithRotate: false,
          renderWorldCopies: false,
          localIdeographFontFamily:
            "Malgun Gothic, Apple SD Gothic Neo, sans-serif",
          attributionControl: { compact: true },
        });
      } catch {
        container.replaceChildren();
        leaflet();
        return;
      }
      if (!pos)
        m.fitBounds(
          [
            [125.8, 33.15],
            [129.85, 38.55],
          ],
          {
            padding: { top: 68, bottom: 48, left: 30, right: 30 },
            duration: 0,
          },
        );
      m.addControl(
        new NavigationControl({ showCompass: false }),
        "bottom-right",
      );
      let pin,
        marks = [],
        failed = false;
      function fallback() {
        if (dead || failed) return;
        failed = true;
        serial++;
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
        img.src = "/pins/0.png";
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
      if (pick)
        m.on("click", ({ lngLat: v }) => current.current.pick([v.lat, v.lng]));
      if (open) {
        const update = () => {
          const b = m.getBounds();
          load(
            [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()],
            (rows) => {
              if (failed) return;
              marks.forEach((pin) => pin.remove());
              const near = m.getZoom() >= 11;
              marks = groups(rows, (p) => m.project([p.lng, p.lat]), near).map(
                (g) => {
                  const p = g.rows[0],
                    xy = [p.lng, p.lat];
                  const element = button(g.rows, near, () =>
                    m.flyTo({ center: xy, zoom: 12, duration: 720 }),
                  );
                  return new Marker({ element }).setLngLat(xy).addTo(m);
                },
              );
            },
          );
        };
        reload.current = update;
        m.on("moveend", update);
        update();
      }
      cleanup = () => m.remove();
    }
    atlas();
    return () => {
      reload.current = null;
      dead = true;
      cleanup?.();
      active.current = null;
      container?.replaceChildren();
    };
  }, [area]);
  const [lat, lng] = pos || [];
  useEffect(() => {
    active.current?.(lat ? [lat, lng] : null);
  }, [lat, lng]);
  return (
    <div className="mapbox atlas">
      <div ref={ref} className="map" />
      {open && <div className="snow-key">❄ &nbsp; 눈사람을 찾아보세요</div>}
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
