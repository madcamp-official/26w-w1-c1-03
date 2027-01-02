import { markCamera, pendingCamera } from "./CameraCapture";
import MeltTime from "./MeltTime";
import { warmLocation } from "./locate";
import SnowPhoto, { Logo } from "./Photo";
import React, { Suspense, lazy, memo, useCallback, useEffect, useState, useRef } from "react";

import {
  Bell,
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
  LocateFixed,
  Search,
  Clock3,
  Footprints,
  Sparkles,
  Camera,
} from "lucide-react";
import Art, { Character, characterUrl } from "./Art";
import LoginModal from "./LoginModal";
import NotificationsModal from "./NotificationsModal";
import AccountPanel from "./AccountPanel";
import ReportsModal from "./ReportsModal";
import Scene from "./Scene";
import Crossing, { calm, COVER, REVEAL, warm } from "./Crossing";
import { useSky } from "./sky";
import { toast, ToastHost } from "./toast";
import {
  clearFeedCache,
  getCachedFeed,
  getInFlightFeed,
  patchFeedCache,
  prefetchFeed,
  prefetchJson,
  setCachedFeed,
} from "./prefetch";
import { warmMapTiles } from "./winter.mjs";
import { Beach, Tideline } from "./Sand";
import { tideBadge } from "./Tide";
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

const loadMap = () => import("./Map");
const loadFeedLocation = () =>
  import("./Location").then((m) => ({ default: m.FeedLocation }));
const loadDetail = () => import("./Detail");
const loadEditor = () => import("./Editor");
const loadBoard = () => import("./Board");

const SnowMap = lazy(loadMap);
const FeedLocation = lazy(loadFeedLocation);
const Detail = lazy(loadDetail);
const Editor = lazy(loadEditor);
const Board = lazy(loadBoard);

function rankingDefaultPath() {
  return seasonal(
    "/posts?" +
      new URLSearchParams({
        area: "",
        sort: "popular",
        period: "now",
        filter: "",
      }),
  );
}

function prefetchTab(id, loggedIn = false) {
  if (id === 1) {
    loadMap();
    warmMapTiles();
  } else if (id === 2) {
    prefetchFeed(rankingDefaultPath());
  } else if (id === 3 && loggedIn) {
    prefetchFeed(
      seasonal(
        "/posts?" +
          new URLSearchParams({
            area: "",
            sort: "recent",
            filter: "mine",
          }),
      ),
    );
  } else if (id === 4) {
    loadBoard();
    prefetchJson("/board");
  }
}

function prefetchPost(id) {
  loadDetail();
  prefetchJson("/posts/" + id);
}
async function api(path, body, method = "POST", options = {}) {
  const r = await fetch(
    "/api" + path,
    body
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          ...options,
        }
      : options,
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
const tabs = [
  [0, "사진 피드", Images],
  [1, "눈사람 지도", Map],
  [2, "인기 순위", Trophy],
  [4, "게시판", ClipboardList],
  [3, "마이페이지", UserRound],
];
const TAB_PARAM = { 0: "", 1: "map", 2: "rank", 3: "me", 4: "board" };
const PARAM_TAB = { map: 1, rank: 2, me: 3, board: 4 };
function buildTabUrl(tab, boardId = null) {
  const sp = new URLSearchParams();
  const t = TAB_PARAM[tab];
  if (t) sp.set("tab", t);
  if (tab === 4 && boardId) sp.set("boardId", String(boardId));
  const q = sp.toString();
  return q ? "/?" + q : "/";
}
function parseLocationState(fallbackPostId = null) {
  if (typeof window === "undefined") {
    return {
      tab: 0,
      boardId: null,
      postId: fallbackPostId ? +fallbackPostId : null,
    };
  }
  const m = location.pathname.match(/^\/post\/(\d+)$/);
  const hashId = +location.hash.slice(1) || null;
  const postId = m ? +m[1] : hashId || (fallbackPostId ? +fallbackPostId : null);
  const sp = new URLSearchParams(location.search);
  const tab = PARAM_TAB[sp.get("tab")] ?? 0;
  const bid = Number(sp.get("boardId"));
  const boardId = tab === 4 && Number.isInteger(bid) && bid > 0 ? bid : null;
  return { tab, boardId, postId };
}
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
const Picture = memo(function Picture({
  p,
  detail = false,
  art = true,
  priority = false,
}) {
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
        priority={priority}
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
});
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
      // 새 화면이 그려질 틈을 준 뒤에 새 로고 위치에 정확히 맞춰 걷습니다.
      setTimeout(() => {
        const nextLogo = document.querySelector("header .logo");
        const r = nextLogo?.getBoundingClientRect();
        const nextBox = r
          ? { left: r.left, top: r.top, height: r.height }
          : scene.box;
        cross({ ...scene, box: nextBox, leaving: true });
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
              <button
                className="primary"
                onPointerEnter={loadEditor}
                onTouchStart={loadEditor}
                onClick={add}
              >
                <Plus />
                {say("눈사람 등록하기")}
              </button>
              <button
                className="secondary"
                onPointerEnter={() => prefetchTab(1)}
                onTouchStart={() => prefetchTab(1)}
                onClick={() => navigate(1)}
              >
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
        onPointerEnter={() => prefetchPost(p.id)}
        onTouchStart={() => prefetchPost(p.id)}
        onClick={() => onOpen(p.id)}
      >
        <div className="cover">
          <Picture p={p} art={artMode} priority={index < 3} />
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
    [page, go] = useState(() => parseLocationState(initialId).tab),
    [mapVisited, setMapVisited] = useState(
      () => parseLocationState(initialId).tab === 1,
    ),
    [boardPostId, setBoardPostId] = useState(
      () => parseLocationState(initialId).boardId,
    ),
    [sort, order] = useState("mix"),
    [rankPeriod, setRankPeriod] = useState("now"),
    [visitYear, setVisitYear] = useState("all"),
    [center, near] = useState(null),
    [filter, choose] = useState("mine"),
    [area, search] = useState(""),
    [queryArea, setQueryArea] = useState(""),
    [rows, set] = useState([]),
    [loadedPath, setLoadedPath] = useState(""),
    [slowLoad, setSlowLoad] = useState(false),
    [more, next] = useState(false),
    [rev, refresh] = useState(0),
    [modal, show] = useState(() => {
      const id = parseLocationState(initialId).postId;
      return id ? { id } : null;
    }),
    [error, fail] = useState(""),
    [artMode, setArtMode] = useState(true),
    [now, setNow] = useState(() => Date.now()),
    [notifications, setNotifications] = useState([]),
    [notifSeen, setNotifSeen] = useState(() => {
      try {
        return Number(localStorage.getItem("snowlog:notif-seen")) || 0;
      } catch {
        return 0;
      }
    });
  const pageRef = useRef(page);
  const boardPostIdRef = useRef(boardPostId);
  useEffect(() => {
    pageRef.current = page;
    boardPostIdRef.current = boardPostId;
  }, [page, boardPostId]);
  const pushUrl = useCallback((url) => {
    if (typeof window === "undefined") return;
    const cur = location.pathname + location.search;
    if (cur !== url) history.pushState(null, "", url);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem("snowlog:mix", String(seed));
    } catch {
      /* Storage is optional. */
    }
  }, [seed]);
  const countdowns = useCountdowns(rows, rev);
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setNow(Date.now());
    };
    const t = setInterval(tick, 60000);
    const onVisible = () => {
      if (!document.hidden) setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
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
        if (!current.name && pageRef.current === 3) {
          go(0);
          if (location.pathname + location.search !== "/") {
            history.replaceState(null, "", "/");
          }
        }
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
    if (!me.name) return;
    let live = true;
    api("/notifications")
      .then((list) => {
        if (live) setNotifications(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [me.name, rev]);
  const unreadCount = me.name
    ? notifications.filter((n) => Number(n.created) > notifSeen).length
    : 0;
  useEffect(() => {
    warmLocation();
    // 첫 화면이 안정된 유휴 시간에 상세·게시판·지도 청크와 인기 순위 목록을 미리 받아둡니다.
    const idle = () => {
      if (navigator.connection?.saveData) return;
      loadDetail();
      loadBoard();
      loadMap();
      warmMapTiles();
      prefetchFeed(rankingDefaultPath());
    };
    const idleId =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback(idle, { timeout: 2000 })
        : setTimeout(idle, 1200);
    const follow = () => {
      const { tab, boardId, postId } = parseLocationState(null);
      if (postId) {
        show({ id: postId });
      } else {
        go(tab);
        if (tab === 1) setMapVisited(true);
        setBoardPostId(boardId);
        show(null);
      }
    };
    window.addEventListener("hashchange", follow);
    window.addEventListener("popstate", follow);
    return () => {
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idleId);
      else clearTimeout(idleId);
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("popstate", follow);
    };
  }, []);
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
    if (page === 1 || page === 4) {
      return () => {
        live = false;
        feedRequest.current = null;
      };
    }
    const cached = rev === 0 ? getCachedFeed(path) : null;
    const slowTimer = cached
      ? null
      : setTimeout(() => {
          if (live) setSlowLoad(true);
        }, 160);
    const inFlight = rev === 0 ? getInFlightFeed(path) : null;
    const req = inFlight
      ? inFlight.then((d) => d ?? api(path))
      : api(path);
    req
      .then((a) => {
        if (live) {
          clearTimeout(slowTimer);
          setCachedFeed(path, a);
          request.ready = true;
          request.offset = a.length;
          setLoadingMore(false);
          setSlowLoad(false);
          setLoadedPath(path);
          fail("");
          set(a);
          next(a.length === 24);
        }
      })
      .catch((e) => {
        if (live) {
          clearTimeout(slowTimer);
          setLoadingMore(false);
          setSlowLoad(false);
          setLoadedPath(path);
          next(false);
          set([]);
          fail(e.message);
        }
      });
    return () => {
      live = false;
      clearTimeout(slowTimer);
      feedRequest.current = null;
    };
  }, [path, rev, page, me.name]);
  const cachedRows = page !== 1 && page !== 4 ? getCachedFeed(path) : null;
  const displayRows =
    loadedPath === path ? rows : (cachedRows ?? rows);
  const pathPending = page !== 1 && page !== 4 && loadedPath !== path;
  const feedLoading =
    pathPending && !cachedRows && (displayRows.length === 0 || slowLoad);
  const feedRefreshing = pathPending && !feedLoading && !cachedRows;
  const open = useCallback(
    (id, dirty = false) => {
      markCamera(false);
      pushUrl("/post/" + id);
      show({ id });
      if (dirty) {
        clearFeedCache();
        refresh((v) => v + 1);
      }
    },
    [pushUrl],
  );
  const close = (dirty = true) => {
    markCamera(false);
    const target = buildTabUrl(pageRef.current, boardPostIdRef.current);
    if (location.pathname + location.search !== target) {
      history.replaceState(null, "", target);
    }
    show(null);
    if (dirty) {
      clearFeedCache();
      refresh((v) => v + 1);
    }
  };
  function login(mode = "login") {
    show({ login: true, mode });
  }
  function navigate(i) {
    if (i === 3 && !me.name) return login();
    if (i === 1) setMapVisited(true);
    go(i);
    if (i !== 4) setBoardPostId(null);
    pushUrl(buildTabUrl(i, null));
    choose("mine");
    order(i === 0 ? "mix" : "recent");
    if (i === 2) setRankPeriod("now");
    if (i === 3) setVisitYear("all");
    search("");
    window.scrollTo(0, 0);
  }
  const selectBoardPost = useCallback(
    (id) => {
      setBoardPostId(id);
      pushUrl(buildTabUrl(4, id));
    },
    [pushUrl],
  );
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
                onPointerEnter={() => prefetchTab(id, Boolean(me.name))}
                onTouchStart={() => prefetchTab(id, Boolean(me.name))}
                onClick={() => navigate(id)}
              >
                <I />
                {say(t)}
              </button>
            ))}
          </nav>
          {me.name && (
            <button
              type="button"
              className="notif-btn"
              title="내 소식"
              aria-label={
                unreadCount ? `내 소식 (${unreadCount}건 미확인)` : "내 소식"
              }
              onClick={() => {
                const prevSeen = notifSeen;
                const nowTs = Date.now();
                setNotifSeen(nowTs);
                try {
                  localStorage.setItem("snowlog:notif-seen", String(nowTs));
                } catch {
                  /* Storage is optional. */
                }
                show({ notifications: true, prevSeen });
              }}
            >
              <Bell />
              {unreadCount > 0 && (
                <span className="notif-dot">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          )}
          <button
            className="account"
            disabled={!me.name && me.demo === undefined && !accountError}
            onClick={
              accountError
                ? () => refresh((v) => v + 1)
                : me.name
                  ? () => navigate(3)
                  : () => login()
            }
          >
            <UserRound />
            {me.admin && <span className="manager-badge">매니저</span>}
            {accountError
              ? "연결 재시도"
              : me.name || (me.demo === undefined ? "확인 중…" : "로그인")}
          </button>
          <button
            className="primary add"
            onPointerEnter={loadEditor}
            onTouchStart={loadEditor}
            onClick={add}
          >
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
                me.name ? me.name + "님의 기록" : "마이페이지",
                "소통 게시판",
              ][page]
            }
            {page === 3 && me.admin && (
              <span className="manager-badge">매니저</span>
            )}
          </h2>
          {page === 3 && (
            <button
              onClick={() =>
                api("/logout", {}).then(() => {
                  clearFeedCache();
                  history.replaceState(null, "", "/");
                  location.reload();
                })
              }
            >
              로그아웃
            </button>
          )}
          {page !== 2 && page !== 4 && sort !== "popular" && (
            <label className="search">
              <Search />
              <input
                aria-label="지역·이름·소개 검색"
                placeholder="지역·이름·소개 검색"
                value={area}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          )}
        </div>
        {page === 3 && me.guest && (
          <div className="season-note guest-banner">
            <span>
              게스트 계정으로 이용 중이에요 · 정식 계정이나 카카오로 전환하면
              지금 기록이 그대로 이어져요.
            </span>
            <button
              type="button"
              className="primary"
              onClick={() => login("register")}
            >
              기록 저장·가입
            </button>
          </div>
        )}
        {page === 3 && me.name && (
          <AccountPanel
            me={me}
            onUpdated={() => {
              clearFeedCache();
              refresh((v) => v + 1);
            }}
            onWithdrawn={() => {
              clearFeedCache();
              history.replaceState(null, "", "/");
              location.reload();
            }}
            onOpenReports={() => show({ reports: true })}
          />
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
                onPointerEnter={() => {
                  if (page === 3) {
                    prefetchFeed(
                      seasonal(
                        "/posts?" +
                          new URLSearchParams({
                            area: queryArea,
                            sort: "recent",
                            filter: k,
                          }),
                      ),
                    );
                  } else if (k === "urgent" || k === "recent" || k === "popular") {
                    prefetchFeed(
                      seasonal(
                        "/posts?" +
                          new URLSearchParams({
                            area: k === "popular" ? "" : queryArea,
                            sort: k,
                            filter: "",
                          }),
                      ),
                    );
                  }
                }}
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
              <div className="view-segment" role="group" aria-label="보기 방식 선택">
                <button
                  type="button"
                  aria-pressed={artMode}
                  className={artMode ? "selected" : ""}
                  onClick={() => setArtMode(true)}
                >
                  <Sparkles />
                  캐릭터
                </button>
                <button
                  type="button"
                  aria-pressed={!artMode}
                  className={!artMode ? "selected" : ""}
                  onClick={() => setArtMode(false)}
                >
                  <Camera />
                  실제 사진
                </button>
              </div>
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
                onPointerEnter={() =>
                  prefetchFeed(
                    seasonal(
                      "/posts?" +
                        new URLSearchParams({
                          area: "",
                          sort: "popular",
                          period: k,
                          filter: "",
                        }),
                    ),
                  )
                }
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
              <div className="view-segment" role="group" aria-label="보기 방식 선택">
                <button
                  type="button"
                  aria-pressed={artMode}
                  className={artMode ? "selected" : ""}
                  onClick={() => setArtMode(true)}
                >
                  <Sparkles />
                  캐릭터
                </button>
                <button
                  type="button"
                  aria-pressed={!artMode}
                  className={!artMode ? "selected" : ""}
                  onClick={() => setArtMode(false)}
                >
                  <Camera />
                  실제 사진
                </button>
              </div>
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
        {(mapVisited || page === 1) && (
          <div style={{ display: page === 1 ? undefined : "none" }}>
            <Suspense fallback={<p className="lazy-note">지도를 불러오는 중…</p>}>
              <SnowMap
                version={rev}
                open={open}
                area={page === 1 ? area : ""}
                active={page === 1}
              />
            </Suspense>
          </div>
        )}
        {page === 1 ? null : page === 4 ? (
          <Suspense fallback={<p className="lazy-note">게시판을 불러오는 중…</p>}>
            <Board
              me={me}
              login={() => login()}
              initialPostId={boardPostId}
              onSelectPost={selectBoardPost}
            />
          </Suspense>
        ) : (
          <>
            <div
              className={
                (page === 2 ? "grid ranking" : "grid") +
                (feedRefreshing ? " refreshing" : "")
              }
              aria-busy={feedLoading || feedRefreshing || undefined}
            >
              {feedLoading
                ? Array.from({ length: 6 }, (_, i) => (
                    <div key={`sk-${i}`} className="pin-slot" aria-hidden="true">
                      <div className="card skeleton">
                        <div className="cover skeleton-cover" />
                        <div className="caption">
                          <div className="skeleton-line title" />
                          <div className="skeleton-line sub" />
                          <div className="skeleton-line meta-sk" />
                        </div>
                      </div>
                    </div>
                  ))
                : displayRows.map((p, i) => (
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
            {!feedLoading && !displayRows.length && (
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
            {!feedLoading && more && (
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
          ) : modal.notifications ? (
            <NotificationsModal
              items={notifications}
              lastSeen={modal.prevSeen ?? notifSeen}
              onOpenPost={(id) => open(id)}
              onOpenBoard={(bid) => {
                show(null);
                go(4);
                setBoardPostId(bid);
                pushUrl(buildTabUrl(4, bid));
                window.scrollTo(0, 0);
              }}
            />
          ) : modal.reports ? (
            <ReportsModal
              onOpenPost={(id) => open(id)}
              onChanged={() => {
                clearFeedCache();
                refresh((v) => v + 1);
              }}
            />
          ) : modal.login ? (
            <LoginModal
              me={me}
              resumed={modal.resumed}
              initialMode={modal.mode || "login"}
              onSuccess={() => {
                clearFeedCache();
                show(null);
                refresh((v) => v + 1);
              }}
            />
          ) : modal.edit ? (
            <Suspense fallback={<p className="lazy-note">등록 창을 여는 중…</p>}>
              <Editor
                resumed={modal.resumed}
                me={me}
                p={modal.edit}
                open={(id) => open(id, true)}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<p className="lazy-note">불러오는 중…</p>}>
              <Detail
                key={modal.id}
                id={modal.id}
                preview={displayRows.find((r) => r.id === modal.id) || null}
                me={me}
                close={close}
                login={login}
                edit={(edit) => show({ edit })}
                change={change}
                onLikeChange={(postId, liked, hearts) => {
                  patchFeedCache(postId, { liked, hearts });
                  set((cur) =>
                    cur.map((item) =>
                      String(item.id) === String(postId)
                        ? { ...item, liked, hearts }
                        : item,
                    ),
                  );
                }}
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
export { api, Picture, Badge, read, date, notify };
