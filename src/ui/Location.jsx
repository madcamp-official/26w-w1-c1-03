import React, { useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import SnowMap from "./Map";
import PlaceSearch from "./PlaceSearch";

import { locate } from "./locate";
import { say } from "./season";
export function FeedLocation({ center, apply }) {
  const [point, select] = useState(center?.point),
    [message, note] = useState(""),
    [gps, source] = useState(center?.gps);
  const seq = useRef(0);
  async function current() {
    const id = ++seq.current;
    note("위치를 확인하고 있어요…");
    try {
      const xy = await locate();
      if (id === seq.current) {
        select(xy);
        source(true);
        note("");
      }
    } catch (e) {
      if (id === seq.current) note(e.message);
    }
  }
  return (
    <>
      <h2>{say("주변 눈사람 찾기")}</h2>
      <p>
        {say(
          "현재 위치를 사용하거나 지도에서 기준점을 눌러 주세요. 반경 10km 안의 눈사람을 가까운 순으로 추천해요.",
        )}
      </p>
      <button className="pick-action" onClick={current}>
        <LocateFixed />
        현재 위치 사용
      </button>
      <PlaceSearch
        onPick={(item) => {
          seq.current++;
          source(false);
          select([item.lat, item.lng]);
          note(`선택한 위치: ${item.name}`);
        }}
      />
      <SnowMap
        pos={point}
        pick={(xy) => {
          seq.current++;
          source(false);
          select(xy);
          note("");
        }}
      />
      <small role="status">
        {message ||
          (point
            ? gps
              ? "현재 위치"
              : "지도에서 선택한 위치"
            : "지도에서 위치를 선택하세요")}{" "}
        · 추천 위치는 게시물로 공개되지 않아요.
      </small>
      <div className="line">
        <button
          className="primary"
          disabled={!point || message.includes("있어요…")}
          onClick={() => apply({ point, gps })}
        >
          <MapPin />이 위치로 추천받기
        </button>
        {center && <button onClick={() => apply(null)}>위치 해제</button>}
      </div>
    </>
  );
}
