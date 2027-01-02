import React, { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";
import { loadSnowCover, SNOW_LEVELS } from "./snowcover.mjs";

const half = 30 * 60000;
const clock = (at) =>
  new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "numeric",
  }).format(at);

// 눈 쌓인 곳 지도로 바꾸는 단추와 색 설명
export default function SnowCover({ on, toggle, active, show }) {
  const [cover, setCover] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!on || !active) return;
    let live = true;
    const load = () =>
      loadSnowCover().then(
        (next) => {
          if (!live) return;
          setCover(next);
          setFailed(false);
        },
        () => live && setFailed(true),
      );
    load();
    const timer = setInterval(load, half);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [on, active]);
  useEffect(() => {
    show(on && cover ? cover.data : null);
  }, [on, cover, show]);
  return (
    <div className="snow-cover">
      <button
        type="button"
        className={on ? "on" : ""}
        onClick={toggle}
      >
        <Snowflake aria-hidden="true" /> {on ? "눈사람 지도로" : "눈 쌓인 곳 보기"}
      </button>
      {on && (
        <div className="snow-cover-key" role="status">
          {cover ? (
            <>
              {cover.data.features.length ? (
                <ul aria-label="색깔별 쌓인 눈 깊이">
                  {SNOW_LEVELS.map((l) => (
                    <li key={l.from}>
                      <i style={{ background: l.color }} />
                      {l.label}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>지금은 1cm 넘게 쌓인 곳이 없어요.</p>
              )}
              <small>{clock(cover.at)} 기준 추정값</small>
            </>
          ) : (
            <p>
              {failed ? "적설 자료를 불러오지 못했어요." : "눈 소식을 찾는 중…"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
