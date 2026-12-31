import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
let sdk;
function initialize(key) {
  return (sdk ??= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src =
      "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" +
      encodeURIComponent(key) +
      "&autoload=false&libraries=clusterer";
    s.onload = () => (window.kakao?.maps ? window.kakao.maps.load(ok) : no());
    s.onerror = no;
    document.head.append(s);
  }));
}
export default function SnowMap({ apiKey, pos, pick, open, area = "" }) {
  const ref = useRef(),
    active = useRef(),
    current = useRef();
  useEffect(() => {
    current.current = { pick, open, pos };
  }, [pick, open, pos]);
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
      const group = L.markerClusterGroup().addTo(m);
      const pin = (xy, title) =>
        L.marker(xy, {
          title,
          icon: L.divIcon({ className: "pin", html: "☃", iconSize: [38, 38] }),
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
              rows.forEach((p) =>
                group.addLayer(
                  pin([p.lat, p.lng], p.name).on("click", () =>
                    current.current.open(p.id),
                  ),
                ),
              );
            },
          );
        };
        m.on("moveend", update);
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
        const group = new K.MarkerClusterer({
          map: m,
          averageCenter: true,
          minLevel: 5,
        });
        const update = () => {
          const b = m.getBounds(),
            s = b.getSouthWest(),
            n = b.getNorthEast();
          load([s.getLat(), n.getLat(), s.getLng(), n.getLng()], (rows) => {
            group.clear();
            group.addMarkers(
              rows.map((p) => {
                const x = new K.Marker({
                  position: point([p.lat, p.lng]),
                  title: p.name,
                });
                K.event.addListener(x, "click", () =>
                  current.current.open(p.id),
                );
                return x;
              }),
            );
          });
        };
        K.event.addListener(m, "idle", update);
        update();
        cleanup = () => K.event.removeListener(m, "idle", update);
      }
      if (current.current.pos) active.current(current.current.pos);
    }
    if (apiKey) initialize(apiKey).then(kakao).catch(leaflet);
    else leaflet();
    return () => {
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
      {warning && <small>{warning}</small>}
    </div>
  );
}
