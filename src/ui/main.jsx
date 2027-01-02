import CameraCapture, { markCamera, pendingCamera } from "./CameraCapture";
import MeltTime from "./MeltTime";
import { Preview } from "./Melt";
import { locate, warmLocation } from "./locate";
import SnowPhoto, { Logo } from "./Photo";
import Traits from "./Traits";
import React, { Suspense, lazy, memo, useCallback, useEffect, useState, useRef } from "react";

import {
  Heart,
  MapPin,
  Map,
  Images,
  Trophy,
  ClipboardList,
  UserRound,
  Plus,
  MessageCircle,
  X,
  Camera,
  LocateFixed,
  Search,
  Clock3,
  Footprints,
} from "lucide-react";
import Art, { Character, characterUrl } from "./Art";
import Scene from "./Scene";
import Crossing, { calm, COVER, REVEAL, warm } from "./Crossing";
import { useSky } from "./sky";
import { toast, ToastHost } from "./toast";
import { Beach, FacePicker, NosePicker, Tideline, WetPicker } from "./Sand";
import { TidePreview, tideBadge } from "./Tide";
import {
  applySeason,
  brand,
  firstSeason,
  say,
  seasonal,
  summer,
} from "./season";
import "./style.css";
import "./summer.css";

const SnowMap = lazy(() => import("./Map"));
const FeedLocation = lazy(() =>
  import("./Location").then((m) => ({ default: m.FeedLocation })),
);
const Detail = lazy(() => import("./Detail"));
const Board = lazy(() => import("./Board"));
async function api(path, body, method = "POST") {
  const r = await fetch(
    "/api" + path,
    body
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
const notify = (e) => toast(e, "error");
const date = (t) => new Date(+t).toLocaleString("ko-KR");
const shortDay = (t) => {
  const d = new Date(+t);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
};
const stamp = () => Date.now();
function shortLeft(ms) {
  if (ms <= 0) return "소멸 임박";
  const m = Math.ceil(ms / 60000);
  if (m >= 1440) {
    const d = Math.floor(m / 1440),
      h = Math.floor((m % 1440) / 60);
    return h ? `${d}일 ${h}시간` : `${d}일`;
  }
  if (m >= 60) {
    const h = Math.floor(m / 60),
      rem = m % 60;
    return rem ? `${h}시간 ${rem}분` : `${h}시간`;
  }
  return `${m}분`;
}
const local = (t) =>
  new Date(+t - new Date(+t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const tabs = [
  [0, "사진 피드", Images],
  [1, "눈사람 지도", Map],
  [2, "인기 순위", Trophy],
  [4, "게시판", ClipboardList],
  [3, "마이페이지", UserRound],
];
function WeatherArt({ p, ...rest }) {
  return (
    <Art
      {...rest}
      n={p.id}
      face={p.shore?.face}
      nose={p.shore?.nose}
      weather={useSky(p)}
    />
  );
}
function Picture({ p, detail = false, art = true }) {
  const showPhoto = detail || !art;
  // 모래성은 사진을 올렸어도 그림 보기에서는 고른 캐릭터로 보여 줍니다.
  if (summer() && !showPhoto)
    return (
      <WeatherArt
        p={p}
        i={p.sample}
        status={p.status}
        label={p.name + " 캐릭터"}
      />
    );
  if (p.image && p.traits && !showPhoto)
    return (
      <WeatherArt p={p} i={p.id} traits={p.traits} label={p.name + " 캐릭터"} />
    );
  if (p.image)
    return (
      <SnowPhoto
        src={
          (showPhoto ? "/api/photo/posts/" : "/api/photo/art/") +
          p.id +
          "?v=" +
          p.observed
        }
        alt={showPhoto ? p.name : p.name + " 일러스트"}
      />
    );
  if (p.instagram)
    return detail ? (
      <iframe
        title="Instagram"
        src={p.instagram.replace(/\/$/, "") + "/embed/"}
        allowFullScreen
      />
    ) : (
      <div className="insta">Instagram ↗</div>
    );
  return <WeatherArt p={p} i={p.sample} status={p.status} text={detail} />;
}
// 상태에 따라 눈사람이 점점 녹아내리는 작은 그림
function State({ n }) {
  return (
    <svg className="state" viewBox="0 0 20 20" aria-hidden="true">
      {n === 0 && (
        <path d="M10 1a4.4 4.4 0 0 1 3.3 7.3a5.8 5.8 0 1 1-6.6 0A4.4 4.4 0 0 1 10 1" />
      )}
      {n === 1 && (
        <path d="M10 6a4 4 0 0 1 3.9 4.8q1.7 1.2 1.7 3.2q3.4.6 3.4 2.3q0 2.2-9 2.2t-9-2.2q0-1.7 3.4-2.3q0-2 1.7-3.2A4 4 0 0 1 10 6" />
      )}
      {n === 2 && <ellipse cx="10" cy="15.5" rx="9" ry="3" />}
    </svg>
  );
}
function Badge({ p, countdown, now }) {
  if (p.status === "사라짐") {
    return (
      <span className="badge b2">
        <State n={2} />
        {say("사라짐")}
      </span>
    );
  }
  if (summer()) {
    const [text, soon] = tideBadge(countdown, now ?? 0) ?? [];
    const falling = p.status === "녹는 중";
    return (
      <span className={"badge " + (falling || soon ? "b1" : "b0")}>
        <Clock3 />
        {falling || !text ? say(p.status) : text}
      </span>
    );
  }
  const gone =
    countdown?.state === "beyond"
      ? null
      : (countdown?.gone ?? p.predicted_gone ?? null);
  const ms = gone != null && now != null ? +gone - now : null;
  const urgent =
    countdown?.state === "past" || (ms != null && ms <= 24 * 3600000);
  let label = p.status;
  if (countdown?.state === "past") label = "소멸 임박";
  else if (ms != null) label = shortLeft(ms);
  else if (countdown?.state === "beyond") label = "여유 있음";
  return (
    <span className={"badge " + (urgent ? "b1" : "b0")}>
      <Clock3 />
      {label}
    </span>
  );
}
function useCountdowns(rows, rev) {
  const [map, setMap] = useState({});
  const ids = rows
    .filter((p) => p.status !== "사라짐")
    .map((p) => p.id)
    .join(",");
  useEffect(() => {
    if (!ids) return;
    let live = true;
    const list = ids.split(",");
    // The countdown endpoint accepts at most 48 IDs per request.
    async function load() {
      for (let i = 0; live && i < list.length; i += 48) {
        const data = await api(
          "/countdown?ids=" + list.slice(i, i + 48).join(","),
        ).catch(() => null);
        if (live && data) setMap((prev) => ({ ...prev, ...data }));
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [ids, rev]);
  return map;
}
function reason(p) {
  if (p.reason === "주변")
    return "주변 " + (p.km < 0.1 ? "100m 이내" : p.km.toFixed(1) + "km");
  return p.reason === "인기" ? "전국 인기" : p.reason;
}
// 로고를 누르면 겨울 Snowlog와 여름 Sandlog를 오갑니다.
/** @param {{initialId?: number | null, initialSeason?: "winter" | "summer" | null}} props */
export default function App({ initialId = null, initialSeason = null }) {
  const [season, set] = useState(() => {
    const first = firstSeason(initialSeason);
    applySeason(first);
    return first;
  });
  const [turned, turn] = useState(false);
  const [crossing, cross] = useState(null);
  const moving = useRef(false);
  const change = (next, byLogo = false) => {
    applySeason(next, byLogo);
    turn(byLogo);
    set(next);
    if (byLogo) window.scrollTo(0, 0);
  };
  const greet = (next) =>
    toast(
      next === "summer"
        ? "여름 바다에 왔어요! 로고를 다시 누르면 눈 오는 마을로 가요."
        : "눈 오는 마을에 왔어요! 로고를 다시 누르면 바다로 가요.",
    );
  // 화면이 다 덮였을 때 계절을 바꾸고, 다시 걷어 냅니다.
  const travel = (next, logo) => {
    if (moving.current) return;
    if (calm()) {
      change(next, true);
      setTimeout(() => greet(next));
      return;
    }
    moving.current = true;
    warm(next);
    const { left, top, height } = logo.getBoundingClientRect();
    const scene = { next, box: { left, top, height } };
    cross(scene);
    setTimeout(() => {
      change(next, true);
      // 새 화면이 그려질 틈을 준 뒤에 걷습니다.
      setTimeout(() => {
        cross({ ...scene, leaving: true });
        setTimeout(() => {
          moving.current = false;
          cross(null);
          greet(next);
        }, REVEAL);
      }, 90);
    }, COVER);
  };
  return (
    <>
      <Village
        key={season}
        initialId={turned ? null : initialId}
        change={change}
        travel={travel}
      />
      {crossing && <Crossing {...crossing} />}
    </>
  );
}
function Hero({ add, navigate, travel }) {
  const [heroTalk, setHeroTalk] = useState(null);
  const heroTalkTimer = useRef(null);
  useEffect(() => () => clearTimeout(heroTalkTimer.current), []);
  function sayHero(msg) {
    setHeroTalk(msg);
    clearTimeout(heroTalkTimer.current);
    heroTalkTimer.current = setTimeout(() => {
      setHeroTalk((cur) => (cur?.id === msg.id ? null : cur));
    }, 2600);
  }
  return (
    <section className="hero">
      <div className="shell">
        <div className="hero-card">
          {summer() && <Beach />}
          <div className="hero-copy">
            <span className="hero-sticker">
              {summer() ? "바닷가 여름 도감" : "동네 겨울 도감"}
            </span>
            <h1>
              {say("우리 동네 눈사람,")}
              <br />
              {summer() ? "파도 오기 전에 모아봐요" : "녹기 전에 모아봐요"}
            </h1>
            <p>
              {summer()
                ? "바닷가에서 만난 모래성을 찍어두면, 물때와 모래의 물기를 보고 언제쯤 파도가 닿을지 알려줘요."
                : "길에서 만난 눈사람 사진과 위치를 콕 찍어두면, 동네 날씨에 맞춰 언제쯤 녹을지도 함께 계산해 줘요."}
            </p>
            <div className="hero-btns">
              <button className="primary" onClick={add}>
                <Plus />
                {say("눈사람 등록하기")}
              </button>
              <button className="secondary" onClick={() => navigate(1)}>
                <Map />
                지도 구경하기
              </button>
            </div>
          </div>
          <div className="hero-art">
            <button
              key={heroTalk ? `talk-${heroTalk.id}` : "talk-default"}
              type="button"
              className={
                "hero-tip" +
                (heroTalk ? ` tip-pop from-${heroTalk.from}` : "") +
                (heroTalk?.party ? " tip-party" : "")
              }
              onClick={() =>
                travel(
                  summer() ? "winter" : "summer",
                  document.querySelector("header .logo"),
                )
              }
            >
              {heroTalk ? (
                <>
                  {heroTalk.text}
                  {heroTalk.sub && (
                    <>
                      <br />
                      {heroTalk.sub}
                    </>
                  )}
                </>
              ) : (
                <>
                  맨 위 {brand()} 로고를 눌러봐!
                  <br />
                  {summer()
                    ? "눈 오는 마을로 놀러 갈 수 있어"
                    : "여름 바다로 놀러 갈 수 있어"}
                </>
              )}
            </button>
            <Scene onSay={sayHero} />
          </div>
          {summer() && <Tideline />}
        </div>
      </div>
    </section>
  );
}

const PolaroidCard = memo(function PolaroidCard({
  p,
  index,
  page,
  sort,
  filter,
  artMode,
  countdown,
  now,
  onOpen,
}) {
  return (
    <div className="pin-slot">
      <button
        className={p.status === "사라짐" ? "card gone" : "card"}
        onClick={() => onOpen(p.id)}
      >
        <div className="cover">
          <Picture p={p} art={artMode} />
          <Badge p={p} countdown={countdown} now={now} />
          {page === 2 && (
            <strong className="rank">
              {index + 1}
              <small>위</small>
            </strong>
          )}
        </div>
        <div className="caption">
          <h3>
            {p.name}
            {page === 2 && <span>{p.popularity}점</span>}
            {page === 0 && sort === "mix" && p.reason && (
              <span>{reason(p)}</span>
            )}
            {page === 3 && filter === "visited" && p.visited_at && (
              <span>방문 {shortDay(p.visited_at)}</span>
            )}
          </h3>
          <MeltTime p={p} now={now} />
          <div className="meta">
            <MapPin />
            <span>{p.area}</span>
            <Footprints className={p.visited ? "visited" : ""} />
            {p.visits ?? 0}
            <Heart className={p.liked ? "liked" : ""} />
            {p.hearts}
            <MessageCircle />
            {p.replies}
          </div>
        </div>
      </button>
    </div>
  );
});

function Village({ initialId, change, travel }) {
  const [me, user] = useState({}),
    [seed, setSeed] = useState(() => {
      try {
        const last = Number(sessionStorage.getItem("snowlog:mix"));
        if (Number.isSafeInteger(last) && last > 0) return last + 1;
      } catch {
        /* Storage is optional. */
      }
      return 1 + Math.floor(Math.random() * 100000);
    }),
    [archiveSeed, shuffleArchive] = useState(""),
    [page, go] = useState(0),
    [sort, order] = useState("mix"),
    [rankPeriod, setRankPeriod] = useState("now"),
    [visitYear, setVisitYear] = useState("all"),
    [center, near] = useState(null),
    [filter, choose] = useState("mine"),
    [area, search] = useState(""),
    [queryArea, setQueryArea] = useState(""),
    [rows, set] = useState([]),
    [more, next] = useState(false),
    [rev, refresh] = useState(0),
    [modal, show] = useState(() => (initialId ? { id: +initialId } : null)),
    [error, fail] = useState(""),
    [artMode, setArtMode] = useState(true),
    [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    try {
      sessionStorage.setItem("snowlog:mix", String(seed));
    } catch {
      /* Storage is optional. */
    }
  }, [seed]);
  const countdowns = useCountdowns(rows, rev);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const [accountError, setAccountError] = useState(false);
  const restored = useRef(false);
  useEffect(() => {
    let live = true;
    async function checkAccount() {
      try {
        const current = await api(seasonal("/me"));
        if (!live) return;
        user(current);
        setAccountError(false);
        if (!restored.current && pendingCamera() && location.pathname === "/") {
          restored.current = true;
          if (current.name) {
            markCamera(false);
            show({ edit: {}, resumed: true });
          } else show({ login: true, resumed: true });
        }
      } catch {
        if (live) setAccountError(true);
      }
    }
    checkAccount();
    window.addEventListener("online", checkAccount);
    return () => {
      live = false;
      window.removeEventListener("online", checkAccount);
    };
  }, [rev]);
  useEffect(() => {
    warmLocation();
    const readId = () => {
      const m = location.pathname.match(/^\/post\/(\d+)$/);
      if (m) return +m[1];
      return +location.hash.slice(1) || null;
    };
    const follow = () => {
      const id = readId();
      show(id ? { id } : null);
    };
    if (!initialId) follow();
    window.addEventListener("hashchange", follow);
    window.addEventListener("popstate", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("popstate", follow);
    };
  }, [initialId]);
  useEffect(() => {
    const q = area.trim();
    const t = setTimeout(() => setQueryArea(q), q ? 180 : 0);
    return () => clearTimeout(t);
  }, [area]);
  const path = seasonal(
    "/posts?" +
      new URLSearchParams({
        area: queryArea,
        ...(page === 0 && sort === "mix" ? { seed } : {}),
        ...(page === 0 && filter === "archive" ? { seed: archiveSeed } : {}),
        sort: page === 2 ? "popular" : sort,
        ...(page === 2
          ? { period: rankPeriod }
          : page === 3 && filter === "visited" && visitYear !== "all"
            ? { period: visitYear }
            : {}),
        ...(page === 0 && sort === "mix" && center
          ? { lat: center.point[0].toFixed(3), lng: center.point[1].toFixed(3) }
          : {}),
        filter:
          page === 3
            ? filter
            : page === 0 && filter === "archive"
              ? filter
              : "",
      }),
  );
  const feedRequest = useRef(null);
  const [loadingMore, setLoadingMore] = useState(false);
  async function loadMore() {
    const request = feedRequest.current;
    if (!request?.ready || request.loading || request.path !== path) return;
    request.loading = true;
    setLoadingMore(true);
    try {
      const data = await api(path + "&offset=" + request.offset);
      if (feedRequest.current !== request) return;
      request.offset += data.length;
      const seen = new Set(rows.map((row) => row.id));
      set([...rows, ...data.filter((row) => !seen.has(row.id))]);
      next(data.length === 24);
    } catch (e) {
      if (feedRequest.current === request) notify(e);
    } finally {
      request.loading = false;
      if (feedRequest.current === request) setLoadingMore(false);
    }
  }
  useEffect(() => {
    let live = true;
    const request = { path, ready: false, loading: false, offset: 0 };
    feedRequest.current = request;
    if (page !== 1 && page !== 4)
      api(path)
        .then((a) => {
          if (live) {
            request.ready = true;
            request.offset = a.length;
            setLoadingMore(false);
            fail("");
            set(a);
            next(a.length === 24);
          }
        })
        .catch((e) => {
          if (live) {
            setLoadingMore(false);
            next(false);
            set([]);
            fail(e.message);
          }
        });
    return () => {
      live = false;
      feedRequest.current = null;
    };
  }, [path, rev, page, me.name]);
  const open = useCallback((id, dirty = false) => {
    markCamera(false);
    history.replaceState(null, "", "/post/" + id);
    show({ id });
    if (dirty) refresh((v) => v + 1);
  }, []);
  const close = (dirty = true) => {
    markCamera(false);
    history.replaceState(null, "", "/");
    show(null);
    if (dirty) refresh((v) => v + 1);
  };
  function login() {
    show({ login: true });
  }
  function navigate(i) {
    if (i === 3 && !me.name) return login();
    if (i === 0) setSeed((x) => x + 1);
    go(i);
    choose("mine");
    order(i === 0 ? "mix" : "recent");
    if (i === 2) setRankPeriod("now");
    if (i === 3) setVisitYear("all");
    search("");
    window.scrollTo(0, 0);
  }
  const add = () => {
    if (accountError) {
      refresh((v) => v + 1);
      return notify("연결을 다시 확인하고 있어요. 잠시 후 등록해 주세요.");
    }
    if (me.demo === undefined)
      return notify("로그인을 확인 중이에요. 잠시 후 다시 눌러 주세요.");
    if (me.name) show({ edit: {} });
    else login();
  };
  return (
    <>
      <header>
        <div className="shell bar">
          <button
            className="logo"
            title={summer() ? "겨울 Snowlog로 바꾸기" : "여름 Sandlog로 바꾸기"}
            onClick={(e) =>
              travel(summer() ? "winter" : "summer", e.currentTarget)
            }
          >
            <Logo />
          </button>
          <nav>
            {tabs.map(([id, t, I]) => (
              <button
                key={id}
                className={id === page ? "active" : ""}
                onClick={() => navigate(id)}
              >
                <I />
                {say(t)}
              </button>
            ))}
          </nav>
          <button
            className="account"
            disabled={!me.name && me.demo === undefined && !accountError}
            onClick={
              accountError
                ? () => refresh((v) => v + 1)
                : me.name
                  ? () => navigate(3)
                  : login
            }
          >
            <UserRound />
            {accountError
              ? "연결 재시도"
              : me.name || (me.demo === undefined ? "확인 중…" : "로그인")}
          </button>
          <button className="primary add" onClick={add}>
            <Plus />
            {say("눈사람 등록")}
          </button>
        </div>
      </header>
      {page === 0 && <Hero add={add} navigate={navigate} travel={travel} />}
      <main className="shell">
        <div className={"line" + (page === 3 ? " mypage" : "")}>
          <h2>
            {
              [
                say("눈사람 피드"),
                summer() ? "모래성 바다" : "눈사람 마을",
                rankPeriod === "now"
                  ? say("전국 인기 눈사람")
                  : rankPeriod === "all"
                    ? "역대 전체 명예의 전당"
                    : `${rankPeriod}년 ${say("인기 눈사람")}`,
                me.name + "님의 기록",
                "소통 게시판",
              ][page]
            }
          </h2>
          {page === 3 && (
            <button
              onClick={() => api("/logout", {}).then(() => location.reload())}
            >
              로그아웃
            </button>
          )}
          {page !== 2 && page !== 4 && sort !== "popular" && (
            <label className="search">
              <Search />
              <input
                aria-label="지역 검색"
                placeholder="지역 검색"
                value={area}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          )}
        </div>
        {page === 3 && me.guest && (
          <p className="season-note">
            게스트 계정으로 이용 중이에요 · 로그아웃하면 이 계정의 기록을 다시 열 수 없어요.
          </p>
        )}
        {page === 3 && me.myStats && (
          <section
            className="mypage-stats"
            aria-label={say("내 겨울 기록 요약")}
          >
            <button
              type="button"
              className={filter === "mine" ? "stat-card active" : "stat-card"}
              onClick={() => choose("mine")}
            >
              <span>{say("등록한 눈사람")}</span>
              <strong>{me.myStats.mine}개</strong>
            </button>
            <button
              type="button"
              className={
                filter === "visited" ? "stat-card active" : "stat-card"
              }
              onClick={() => choose("visited")}
            >
              <span>
                <Footprints className="visited" /> {say("방문한 눈사람")}
              </span>
              <strong>{me.myStats.visited}곳</strong>
            </button>
            <button
              type="button"
              className={filter === "liked" ? "stat-card active" : "stat-card"}
              onClick={() => choose("liked")}
            >
              <span>
                <Heart className="liked" /> 좋아요
              </span>
              <strong>{me.myStats.liked}개</strong>
            </button>
          </section>
        )}
        {(page === 0 || page === 3) && (
          <div className="filters">
            {(page === 3
              ? [
                  ["mine", say("내 눈사람")],
                  ["visited", "방문함"],
                  ["liked", "좋아요"],
                ]
              : [
                  ["mix", "추천"],
                  ["urgent", summer() ? "곧 무너져요" : "곧 사라져요"],
                  ["recent", "최신순"],
                  ["popular", "전국 인기순"],
                  ["archive", say("눈사람 추억관")],
                ]
            ).map(([k, t]) => (
              <button
                key={k}
                className={
                  (page === 3 || filter === "archive" ? filter : sort) === k
                    ? "selected"
                    : ""
                }
                onClick={() => {
                  if (k === "mix") setSeed((x) => x + 1);
                  if (k === "archive")
                    shuffleArchive(Math.random().toString(36).slice(2));
                  if (k === "popular" || k === "archive") search("");
                  choose(k);
                  order(
                    k === "mix" || k === "popular" || k === "urgent"
                      ? k
                      : "recent",
                  );
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {page === 3 && filter === "visited" && (
          <div className="year-filters" aria-label="방문 연도 선택">
            <span className="year-label">방문 연도</span>
            {[
              ["all", "전체"],
              ...(me.myStats?.visitYears || me.years || []).map((y) => [
                String(y),
                `${y}년`,
              ]),
            ].map(([k, t]) => (
              <button
                key={k}
                type="button"
                className={visitYear === k ? "selected" : ""}
                onClick={() => setVisitYear(k)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {page === 0 && (
          <section className="nearby">
            <div className="nearby-controls">
              {sort === "mix" && (
                <button type="button" onClick={() => show({ location: true })}>
                  <LocateFixed />
                  {center
                    ? (center.gps ? "현재 위치" : "선택 위치") + " · 변경"
                    : "주변 위치 설정"}
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={artMode}
                className={"art-toggle" + (artMode ? " on" : "")}
                onClick={() => setArtMode((v) => !v)}
              >
                <span>그림</span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
                <span className="switch-state">{artMode ? "ON" : "OFF"}</span>
              </button>
            </div>
            {sort === "mix" && (
              <small>
                {!center
                  ? "위치를 정하면 주변 글과 전국 인기 글이 번갈아 나와요."
                  : rows.some((p) => p.reason === "주변")
                    ? "10km 내 가까운 순과 전국 인기순을 번갈아 보여드려요."
                    : "10km 내 게시물이 없어 전국 인기순으로 보여드려요."}
              </small>
            )}
          </section>
        )}
        {page === 2 && (
          <div className="filters">
            {[
              ["now", "현재 순위"],
              ["all", "역대 전체"],
              ...(me.years || []).map((y) => [String(y), `${y}년`]),
            ].map(([k, t]) => (
              <button
                key={k}
                className={rankPeriod === k ? "selected" : ""}
                onClick={() => setRankPeriod(k)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {page === 2 && (
          <section className="nearby">
            <div className="nearby-controls">
              <button
                type="button"
                role="switch"
                aria-checked={artMode}
                className={"art-toggle" + (artMode ? " on" : "")}
                onClick={() => setArtMode((v) => !v)}
              >
                <span>그림</span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
                <span className="switch-state">{artMode ? "ON" : "OFF"}</span>
              </button>
            </div>
            <small>좋아요 1점 · 방문 인증 3점 · 동점이면 방문자가 많은 순</small>
          </section>
        )}
        {(page === 0 || (page === 2 && rankPeriod === "now")) &&
          me.offSeason &&
          filter !== "archive" && (
            <p className="season-note">
              {summer()
                ? "바다가 쉬는 계절이라 파도가 데려간 모래성들도 함께 보여드려요."
                : "눈이 쉬는 계절이라 지난 겨울에 녹은 눈사람들도 함께 보여드려요."}
            </p>
          )}
        {page === 1 ? (
          <Suspense fallback={<p className="lazy-note">지도를 불러오는 중…</p>}>
            <SnowMap version={rev} open={open} area={area} />
          </Suspense>
        ) : page === 4 ? (
          <Suspense fallback={<p className="lazy-note">게시판을 불러오는 중…</p>}>
            <Board me={me} login={login} />
          </Suspense>
        ) : (
          <>
            <div className={page === 2 ? "grid ranking" : "grid"}>
              {rows.map((p, i) => (
                <PolaroidCard
                  key={p.id}
                  p={p}
                  index={i}
                  page={page}
                  sort={sort}
                  filter={filter}
                  artMode={artMode}
                  countdown={countdowns[p.id]}
                  now={now}
                  onOpen={open}
                />
              ))}
            </div>
            {!rows.length && (
              <div className="empty">
                {summer() ? (
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <Character
                      name={error ? "shock" : "blank"}
                      x={50}
                      y={90}
                      size={100}
                    />
                  </svg>
                ) : (
                  <SnowPhoto
                    src={characterUrl(error ? "shock" : "blank", true)}
                    alt=""
                  />
                )}
                <p>{error || say("해당하는 눈사람이 없어요.")}</p>
                {!error && page === 3 && filter === "mine" && (
                  <button className="primary" onClick={add}>
                    <Plus />
                    {say("눈사람 등록")}
                  </button>
                )}
              </div>
            )}
            {more && (
              <button
                className="more"
                disabled={loadingMore}
                onClick={loadMore}
              >
                {loadingMore ? "불러오는 중…" : "더 보기"}
              </button>
            )}
          </>
        )}
        {me.demo && (
          <footer>로컬 체험 모드 · 일러스트는 예시 게시물입니다</footer>
        )}
      </main>
      {modal && (
        <Dialog close={close}>
          {modal.location ? (
            <Suspense fallback={<p className="lazy-note">불러오는 중…</p>}>
              <FeedLocation
                center={center}
                apply={(c) => {
                  near(c);
                  search("");
                  close(false);
                }}
              />
            </Suspense>
          ) : modal.login ? (
            <div className="login">
              <Art i={0} text />
              <h2>
                <Logo />
                로그인
              </h2>
              {modal.resumed && (
                <p>
                  촬영 중 로그인 연결이 끊겼어요. 다시 로그인하면 등록창으로
                  돌아갑니다.
                </p>
              )}
              {me.kakao && (
                <form action="/api/auth/kakao">
                  <button className="yellow">카카오로 시작하기</button>
                </form>
              )}
              {me.kakao && (
                <div className="login-divider" aria-hidden="true">
                  <span>또는</span>
                </div>
              )}
              <form action="/api/guest" method="POST" className="guest-form">
                <input
                  type="hidden"
                  name="season"
                  value={summer() ? "summer" : "winter"}
                />
                <input
                  name="nickname"
                  maxLength={20}
                  placeholder="게스트 닉네임 (비워두면 자동 생성)"
                  aria-label="게스트 닉네임"
                />
                <button className={me.kakao ? "secondary" : "primary"}>
                  게스트로 시작하기
                </button>
                <p className="guest-hint">
                  가입 없이 바로 등록·좋아요·방문 인증을 이용할 수 있어요. (7일간 유지)
                </p>
              </form>
            </div>
          ) : modal.edit ? (
            <Editor
              resumed={modal.resumed}
              me={me}
              p={modal.edit}
              open={(id) => open(id, true)}
            />
          ) : (
            <Suspense fallback={<p className="lazy-note">불러오는 중…</p>}>
              <Detail
                key={modal.id}
                id={modal.id}
                me={me}
                close={close}
                login={login}
                edit={(edit) => show({ edit })}
                change={change}
              />
            </Suspense>
          )}
        </Dialog>
      )}
      <ToastHost />
    </>
  );
}
function Dialog({ children, close }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        // 사진 고르기를 취소한 신호도 여기까지 올라오므로 창 자체의 것만 받습니다.
        if (e.target === ref.current) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button className="exit" aria-label="닫기" onClick={close}>
          <X />
        </button>
        {children}
        <ToastHost />
      </article>
    </dialog>
  );
}
async function read(file) {
  if (!file) return "";
  const img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/jpeg", 0.87);
}
function Editor({ me, p, open, resumed }) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [feedback, setFeedback] = useState(
    resumed
      ? "촬영 중 페이지가 다시 열렸어요. 다시 촬영하거나 앨범에서 사진을 선택해 주세요."
      : "",
  );
  function beginCamera() {
    if (!p.id) markCamera(true);
    setFeedback("");
    setCameraOpen(true);
  }
  function cancelCamera() {
    markCamera(false);
    setCameraOpen(false);
  }
  async function acceptPhoto(photo, camera, shot, spot) {
    cancelCamera();
    setFeedback("");
    patch({
      analysis: null,
      traits: {},
      source: camera ? "camera" : "upload",
      photo,
      instagram: "",
      taken: shot > 0 && shot <= stamp() ? shot : camera ? stamp() : b.taken,
    });
    setAi("");
    setVerifiedPhoto("");
    if (camera) gps();
    else if (Number.isFinite(spot?.latitude + spot?.longitude)) {
      toast("사진에 남은 위치를 불러왔어요. 지도에서 확인해 주세요.");
      position([spot.latitude, spot.longitude]);
    }
    if (summer() && !camera && !(shot > 0))
      toast("사진에 찍은 시각이 없어요. 찍은 때를 직접 맞춰 주세요.");
    if (me.ai) await analyze(photo);
  }
  const [b, set] = useState(() => ({
    maker: "made",
    visibility: "approximate",
    source: "upload",
    name: "",
    intro: "",
    area: "",
    taken: Date.now(),
    diameter: "",
    site: {},
    size: 60,
    sun: 1,
    density: 1,
    status: "생존 중",
    shape: "둥근형",
    instagram: "",
    ...(summer() && {
      season: "summer",
      size: 40,
      shore: { face: "hello", nose: "pebble" },
    }),
    ...p,
  }));
  const [busy, wait] = useState(false);
  // AI 읽기: 전(""), 읽는 중("reading"), 끝("done"), 그 밖에는 실패 이유
  const [ai, setAi] = useState("");
  const [verifiedPhoto, setVerifiedPhoto] = useState("");
  const patch = (o) => set((v) => ({ ...v, ...o }));
  const field = (k) => ({
    value: b[k] ?? "",
    onChange: (e) => patch({ [k]: e.target.value }),
  });
  const request = useRef(0);
  const [mode, change] = useState(p.gps ? "gps" : "map"),
    [lookup, info] = useState("");
  function manual() {
    request.current++;
    change("map");
    info("");
    patch({ lat: null, lng: null, area: "", gps: false });
  }
  async function position([lat, lng], gps = false) {
    const n = ++request.current;
    change(gps ? "gps" : "map");
    patch({ lat, lng, gps, area: "" });
    info("지역 확인 중…");
    const area = me.kakao
      ? await api("/area?lat=" + lat + "&lng=" + lng).catch(() => "")
      : "";
    if (n !== request.current) return;
    patch({ area });
    info(area ? "" : "지역을 직접 입력해 주세요.");
  }
  async function gps() {
    const n = ++request.current;
    info("현재 위치 확인 중…");
    try {
      const xy = await locate();
      if (n === request.current) await position(xy, true);
    } catch (e) {
      if (n === request.current) {
        manual();
        info(e.message);
      }
    }
  }
  async function upload(e, camera) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    wait(true);
    setFeedback("사진을 읽는 중이에요…");
    try {
      const meta = await import("exifr")
        .then((m) => m.parse(file, ["DateTimeOriginal", "CreateDate"]))
        .catch(() => null);
      const shot = +(meta?.DateTimeOriginal ?? meta?.CreateDate);
      // 모래성은 찍은 곳과 시각이 계산의 바탕이라 사진에 남은 위치도 읽습니다.
      const spot =
        summer() && !camera
          ? await import("exifr").then((m) => m.gps(file)).catch(() => null)
          : null;
      await acceptPhoto(await read(file), camera, shot, spot);
    } catch {
      setFeedback("사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.");
    } finally {
      wait(false);
    }
  }
  async function analyze(photo) {
    wait(true);
    setAi("reading");
    try {
      const target =
        photo ??
        (await read(
          await fetch("/api/photo/posts/" + p.id).then((r) => r.blob()),
        ));
      const analysis = await api("/analyze", {
        photo: target,
        ...(summer() && { season: "summer" }),
      });
      if (summer())
        set((v) => ({
          ...v,
          size: analysis.size,
          status: analysis.status,
          analysis,
          shore: { ...v.shore, wet: analysis.wet ?? v.shore?.wet },
        }));
      else patch({ ...analysis, analysis });
      if (photo) setVerifiedPhoto(photo);
      setAi("done");
    } catch (e) {
      if (photo) setVerifiedPhoto("");
      setAi(e.message);
    } finally {
      wait(false);
    }
  }
  const blocked = !!(me.ai && b.photo && verifiedPhoto !== b.photo);
  async function submit(e) {
    e.preventDefault();
    if (blocked)
      return toast(
        say("눈사람 사진으로 확인된 사진만 올릴 수 있어요."),
        "error",
      );
    if (!b.lat) return toast("지도에서 위치를 선택해 주세요.", "error");
    if (summer() && b.shore?.wet == null)
      return toast("모래성 옆 모래가 얼마나 젖었는지 골라 주세요.", "error");
    wait(true);
    try {
      const a = await api(
        p.id ? "/posts/" + p.id : "/posts",
        { ...b, instagram: b.instagram.split("?")[0] },
        p.id ? "PUT" : "POST",
      );
      toast(
        say(p.id ? "눈사람 정보를 수정했어요!" : "눈사람을 등록했어요!"),
        "ok",
      );
      open(a.id);
    } catch (e) {
      notify(e);
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>{say("눈사람 ") + (p.id ? "수정" : "등록")}</h2>
      {feedback && <p role="status">{feedback}</p>}
      {cameraOpen ? (
        <CameraCapture
          onPhoto={(photo) => acceptPhoto(photo, true)}
          onCancel={cancelCamera}
        />
      ) : (
        <div className="pair">
          {[false, true].map((c) =>
            c && /KAKAOTALK/i.test(navigator.userAgent) ? (
              <button
                key="camera"
                className="upload"
                disabled={busy}
                type="button"
                onClick={beginCamera}
              >
                <Camera />
                직접 촬영
              </button>
            ) : (
              <label key={String(c)} className="upload">
                {c ? <Camera /> : <Images />}
                {c ? "직접 촬영" : "사진 선택"}
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  capture={c ? "environment" : undefined}
                  onChange={(e) => upload(e, c)}
                />
              </label>
            ),
          )}
        </div>
      )}
      {me.ai && (
        <small className="terms">
          {summer()
            ? "사진을 고르면 모래성 확인과 모래의 물기 읽기를 위해 Google Gemini로 전송돼요."
            : "사진을 고르면 눈사람 확인과 캐릭터 제작을 위해 Google Gemini로 전송돼요."}{" "}
          전송된 사진은 Google 서비스 개선에 쓰일 수 있어요.
        </small>
      )}
      {b.photo ? (
        <>
          <SnowPhoto alt="등록 미리보기" src={b.photo} />
          <small>
            직접 찍었거나 공유·변형할 권한이 있는 사진만 올려주세요. 피드와
            지도에는 캐릭터가, 상세 화면에는 실제 사진이 공개돼요.
          </small>
        </>
      ) : p.image ? (
        <Picture p={p} detail />
      ) : (
        <input
          placeholder="또는 공개 Instagram 게시물 URL"
          {...field("instagram")}
        />
      )}
      {summer() && (
        <>
          {ai && (
            <small role="status">
              {ai === "reading"
                ? "사진에서 모래의 물기를 읽고 있어요…"
                : ai === "done"
                  ? b.analysis?.wet == null
                    ? "사진만으로는 모래의 물기를 알기 어려워요. 아래에서 골라 주세요."
                    : "사진에서 모래의 물기를 읽었어요. 다르면 아래에서 바꿔 주세요."
                  : ai}
            </small>
          )}
          <div>
            <span className="field-label">
              모래성 옆 모래{" "}
              <small>찍을 때 바닥 모래의 물기를 골라 주세요</small>
            </span>
            <WetPicker
              value={b.shore?.wet}
              change={(wet) => patch({ shore: { ...b.shore, wet } })}
            />
          </div>
          <FacePicker
            value={b.shore?.face}
            nose={b.shore?.nose}
            change={(face) => patch({ shore: { ...b.shore, face } })}
          />
          <NosePicker
            value={b.shore?.nose}
            face={b.shore?.face}
            change={(nose) => patch({ shore: { ...b.shore, nose } })}
          />
        </>
      )}
      {!summer() && b.traits && (b.photo || p.image) && (
        <Traits
          value={b.traits}
          change={(traits) => patch({ traits })}
          ai={me.ai}
          state={ai}
          make={() => analyze(b.photo)}
        />
      )}
      {!summer() && p.image && !b.traits && (
        <button
          type="button"
          onClick={() => {
            patch({ traits: {} });
            if (me.ai) analyze();
          }}
        >
          눈사람 캐릭터로 바꾸기
        </button>
      )}
      <div className="choice-rows">
        {[
          [
            "maker",
            "만난 방법",
            [
              ["made", "직접 만듦"],
              ["found", "발견함"],
            ],
          ],
          [
            "visibility",
            "공개 범위",
            [
              ["approximate", "대략적인 위치"],
              ["exact", "정확한 위치"],
            ],
          ],
        ].map(([k, title, opts]) => (
          <div className="choice-row" key={k}>
            <span className="field-label">{title}</span>
            <div className="choice-group two" role="group" aria-label={title}>
              {opts.map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={b[k] === val ? "selected" : ""}
                  onClick={() => patch({ [k]: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <label>
        이름 (선택)
        <input
          maxLength={35}
          placeholder="비워두면 랜덤 이름이 지어져요"
          {...field("name")}
        />
      </label>
      <label>
        소개
        <textarea maxLength={500} {...field("intro")} />
      </label>
      <label>
        촬영 또는 제작 시각
        <input
          required
          type="datetime-local"
          value={local(b.taken)}
          onChange={(e) =>
            e.target.value &&
            patch({ taken: new Date(e.target.value).getTime() })
          }
        />
      </label>
      <div className="position-mode">
        <button
          type="button"
          className={mode === "gps" ? "selected" : ""}
          onClick={gps}
        >
          <LocateFixed />
          현재 위치 사용
        </button>
        <button
          type="button"
          className={mode === "map" ? "selected" : ""}
          onClick={manual}
        >
          <MapPin />
          지도에서 선택
        </button>
      </div>
      <Suspense fallback={<p className="lazy-note">지도를 불러오는 중…</p>}>
        <SnowMap
          pick={(x) => position(x)}
          pos={b.lat ? [b.lat, b.lng] : null}
        />
      </Suspense>
      <div className="place" role="status">
        <MapPin />
        {lookup || b.area || "지도에서 등록할 위치를 눌러 주세요."}
      </div>
      {b.lat && lookup === "지역을 직접 입력해 주세요." && (
        <label>
          지역
          <input required placeholder="예: 대전 유성구" {...field("area")} />
        </label>
      )}
      <small>
        대략적 위치는 약 1km 격자로 저장합니다. 민감한 장소는 피하세요.
      </small>
      <div className="size-field">
        <span className="field-label">
          {say("눈사람 크기")} <small>약 {b.size}cm</small>
        </span>
        <div
          className="size-presets"
          role="group"
          aria-label={say("눈사람 크기 선택")}
        >
          {[
            ["손바닥", 20, 0, 34],
            ["무릎", 55, 35, 79],
            ["허리", 100, 80, 129],
            ["사람 크기", 160, 130, 189],
            ["사람보다 큼", 230, 190, 500],
          ].map(([label, cm, min, max]) => (
            <button
              key={label}
              type="button"
              className={+b.size >= min && +b.size <= max ? "selected" : ""}
              onClick={() => patch({ size: cm, diameter: "" })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="choice-rows">
        {[
          [
            "sun",
            "햇빛",
            [
              [1, "양지"],
              [0.6, "반그늘"],
              [0.3, "그늘"],
            ],
          ],
          [
            "density",
            "단단함",
            [
              [0.7, "부드러움"],
              [1, "보통"],
              [1.4, "단단함"],
            ],
          ],
          [
            "status",
            "상태",
            [
              ["생존 중", say("생존 중")],
              ["녹는 중", say("녹는 중")],
              ["사라짐", say("사라짐")],
            ],
          ],
        ]
          .filter(([k]) => !summer() || k === "status")
          .map(([k, title, opts]) => (
            <div className="choice-row" key={k}>
              <span className="field-label">{title}</span>
              <div className="choice-group" role="group" aria-label={title}>
                {opts.map(([val, label]) => (
                  <button
                    key={String(val)}
                    type="button"
                    className={String(b[k]) === String(val) ? "selected" : ""}
                    onClick={() => patch({ [k]: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
      </div>
      {!summer() && (
        <details className="site-options">
          <summary>자세한 크기 · 바닥·환경 보정 (선택)</summary>
          <div className="pair">
            <label>
              정확한 높이 (cm)
              <input
                type="number"
                required
                min="1"
                max="500"
                {...field("size")}
              />
            </label>
            <label>
              몸통 지름 (cm)
              <input
                type="number"
                min="1"
                max="500"
                placeholder="자동 추정"
                {...field("diameter")}
              />
            </label>
          </div>
          <label>
            체형 두께감
            <select {...field("shape")}>
              <option value="둥근형">통통함 (보통)</option>
              <option value="길쭉함">가늘고 길쭉함</option>
            </select>
          </label>
          {Object.entries({
            ground: [
              "바닥",
              {
                snow: "눈밭",
                grass: "잔디",
                pavement: "보도블록",
                asphalt: "아스팔트",
              },
            ],
            exposure: [
              "주변",
              { open: "트인 곳", wall: "벽 옆", roof: "지붕 아래" },
            ],
            surface: [
              "눈 표면",
              { normal: "보통", fresh: "깨끗한 새 눈", dirty: "흙이 섞인 눈" },
            ],
            base: [
              "눈 상태",
              { normal: "보통", ice: "얼어붙음", slush: "질척임" },
            ],
          }).map(([k, [label, opts]]) => (
            <label key={k}>
              {label}
              <select
                value={b.site?.[k] ?? Object.keys(opts)[0]}
                onChange={(e) =>
                  patch({ site: { ...b.site, [k]: e.target.value } })
                }
              >
                {Object.entries(opts).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </details>
      )}
      <small>
        {summer()
          ? "사진에 촬영 시각이 있으면 자동으로 입력해요. 찍은 때와 모래의 물기가 실제와 맞는지 확인해 주세요."
          : "사진에 촬영 시각이 있으면 자동으로 입력해요. 실제 시각과 햇빛 조건을 확인해 주세요."}
      </small>
      {b.lat &&
        +b.size > 0 &&
        b.status !== "사라짐" &&
        (!summer() ? (
          <Preview b={b} />
        ) : (
          b.shore?.wet != null && <TidePreview b={b} />
        ))}
      <button
        disabled={cameraOpen || busy || blocked || lookup.endsWith("…")}
        className="primary"
      >
        {ai === "reading"
          ? say("눈사람 확인 중…")
          : blocked
            ? say("눈사람 사진만 올릴 수 있어요")
            : "저장하기"}
      </button>
    </form>
  );
}

export { api, Picture, Badge, read, date, notify };
