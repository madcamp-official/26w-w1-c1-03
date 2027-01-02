import React, { useEffect, useMemo, useState } from "react";
import { Snowflake } from "lucide-react";
import { loadSnowCover, snowColor, snowScene } from "./snowcover.mjs";

const minute = 60000;
const korean = (options) => {
  const format = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    ...options,
  });
  return (t) => format.format(t);
};
const clock = korean({ month: "long", day: "numeric", hour: "numeric" }),
  date = korean({ month: "long", day: "numeric" }),
  weekday = korean({ weekday: "short" });
const today = () =>
  new Date(Date.now() + 9 * 60 * minute).toISOString().slice(0, 10);
const noon = (day) => new Date(day + "T12:00:00+09:00");
// 색 막대에 cm 눈금을 같은 간격으로 적습니다.
const TICKS = [1, 5, 10, 20];
const BAR = `linear-gradient(90deg, ${[...TICKS, 40]
  .map((cm, i) => `rgb(${snowColor(cm)}) ${i * 25}%`)
  .join(", ")})`;

// 눈 쌓인 곳 지도로 바꾸는 단추와 날짜 고르기, 색 설명
export default function SnowCover({ on, toggle, active, show }) {
  const [cover, setCover] = useState(null);
  const [failed, setFailed] = useState(false);
  const [day, setDay] = useState(null);
  useEffect(() => {
    if (!on || !active) return;
    let live = true,
      timer;
    const load = async () => {
      let wait = 30 * minute;
      try {
        const next = await loadSnowCover();
        if (!live) return;
        setCover(next);
        setFailed(false);
        // 서버가 아직 절반만 받았으면 나머지가 올 때쯤 다시 묻습니다.
        if (next.partial) wait = 1.3 * minute;
      } catch {
        if (!live) return;
        setFailed(true);
        wait = 5 * minute;
      }
      timer = setTimeout(load, wait);
    };
    load();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [on, active]);
  const days = cover ? cover.days.filter((d) => d.day >= today()) : [];
  const picked = days.some((d) => d.day === day) ? day : null;
  const scene = useMemo(
    () => (on && cover ? snowScene(cover, picked) : null),
    [on, cover, picked],
  );
  useEffect(() => {
    show(scene);
  }, [scene, show]);
  const name = (d, i) =>
    d.day === today() ? "오늘" : i === 1 ? "내일" : weekday(noon(d.day));
  return (
    <div className="snow-cover">
      <button
        type="button"
        className={on ? "on" : ""}
        onClick={() => {
          setDay(null);
          toggle();
        }}
      >
        <Snowflake aria-hidden="true" />{" "}
        {on ? "눈사람 지도로" : "눈 쌓인 곳 보기"}
      </button>
      {on && (
        <div className="snow-cover-key">
          {scene ? (
            <>
              <div
                className="snow-days"
                role="group"
                aria-label="언제 눈을 볼까요"
              >
                <button
                  type="button"
                  aria-pressed={!picked}
                  onClick={() => setDay(null)}
                >
                  지금
                </button>
                {days.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    aria-pressed={picked === d.day}
                    aria-label={date(noon(d.day)) + "에 새로 올 눈"}
                    onClick={() => setDay(d.day)}
                  >
                    {name(d, i)}
                  </button>
                ))}
              </div>
              <p role="status">
                {picked
                  ? `${date(noon(picked))}에 새로 올 눈`
                  : "지금 쌓여 있는 눈"}
                {scene.empty &&
                  (picked ? " · 1cm 이상 예보 없음" : " · 1cm 넘는 곳 없음")}
              </p>
              <div className="snow-bar" aria-hidden="true">
                <i style={{ background: BAR }} />
                <span>
                  {TICKS.map((cm) => (
                    <b key={cm}>{cm}</b>
                  ))}
                  <b>cm+</b>
                </span>
              </div>
              <small>
                {clock(cover.at)} 기준 · 9km 간격 {picked ? "예보" : "추정"}
                <br />
                도는 그 안에서 가장 깊은 값이에요
              </small>
            </>
          ) : (
            <p role="status">
              {failed ? "눈 자료를 불러오지 못했어요." : "눈 소식을 찾는 중…"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
