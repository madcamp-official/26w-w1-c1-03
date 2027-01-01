import { Preview } from "./Melt";
import { FeedLocation } from "./Location";
import { locate } from "./locate";
import SnowPhoto from "./Photo";
import React, { useEffect, useState, useRef } from "react";

import {
  Snowflake,
  Heart,
  MapPin,
  Map,
  Images,
  Trophy,
  UserRound,
  Plus,
  MessageCircle,
  X,
  Camera,
  LocateFixed,
  ArrowUpRight,
  Search,
} from "lucide-react";
import SnowMap from "./Map";
import Art from "./Art";
import "./style.css";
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
const notify = (e) => alert(e.message);
const date = (t) => new Date(+t).toLocaleString("ko-KR");
const stamp = () => Date.now();
const local = (t) =>
  new Date(+t - new Date(+t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const tabs = [
  ["사진 피드", Images],
  ["눈사람 지도", Map],
  ["인기 순위", Trophy],
  ["마이페이지", UserRound],
];
function Picture({ p, detail = false }) {
  if (p.image)
    return (
      <SnowPhoto
        src={
          (detail ? "/api/photo/posts/" : "/api/photo/art/") +
          p.id +
          "?v=" +
          (p.portrait ?? p.observed)
        }
        alt={detail ? p.name : p.name + " 일러스트"}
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
  return <Art i={p.sample} />;
}
function Badge({ p }) {
  return (
    <span
      className={"badge b" + ["생존 중", "녹는 중", "사라짐"].indexOf(p.status)}
    >
      ● {p.status}
    </span>
  );
}
export default function App() {
  const [me, user] = useState({}),
    [page, go] = useState(0),
    [sort, order] = useState("mix"),
    [center, near] = useState(null),
    [filter, choose] = useState("mine"),
    [area, search] = useState(""),
    [rows, set] = useState([]),
    [more, next] = useState(false),
    [rev, refresh] = useState(0),
    [modal, show] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    api("/me").then(user).catch(notify);
    const follow = () =>
      show(+location.hash.slice(1) ? { id: +location.hash.slice(1) } : null);
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const path =
    "/posts?" +
    new URLSearchParams({
      area,
      sort: page === 2 ? "popular" : sort,
      ...(page === 0 && sort === "mix" && center
        ? { lat: center.point[0].toFixed(3), lng: center.point[1].toFixed(3) }
        : {}),
      filter:
        page === 3 ? filter : page === 0 && filter === "archive" ? filter : "",
    });
  useEffect(() => {
    let live = true;
    if (page !== 1)
      api(path)
        .then((a) => {
          if (live) {
            fail("");
            set(a);
            next(a.length === 24);
          }
        })
        .catch((e) => {
          if (live) {
            set([]);
            fail(e.message);
          }
        });
    return () => {
      live = false;
    };
  }, [path, rev, page, me.name]);
  const open = (id) => {
    history.replaceState(null, "", "#" + id);
    show({ id });
    refresh((v) => v + 1);
  };
  const close = () => {
    history.replaceState(null, "", location.pathname);
    show(null);
    refresh((v) => v + 1);
  };
  function login() {
    show({ login: true });
  }
  function navigate(i) {
    if (i === 3 && !me.name) return login();
    go(i);
    choose("mine");
    order(i === 0 ? "mix" : "recent");
    search("");
    window.scrollTo(0, 0);
  }
  const add = () => (me.name ? show({ edit: {} }) : login());
  return (
    <>
      <header>
        <div className="shell bar">
          <button className="logo" onClick={() => navigate(0)}>
            <Snowflake />
            눈사람 지도
          </button>
          <nav>
            {tabs.map(([t, I], i) => (
              <button
                key={i}
                className={i === page ? "active" : ""}
                onClick={() => navigate(i)}
              >
                <I />
                {t}
              </button>
            ))}
          </nav>
          <button
            className="account"
            onClick={me.name ? () => navigate(3) : login}
          >
            <UserRound />
            {me.name || "로그인"}
          </button>
          <button className="primary add" onClick={add}>
            <Plus />
            눈사람 등록
          </button>
        </div>
      </header>
      <main className="shell">
        {page === 0 && (
          <section className="hero">
            <div>
              <b>❄ &nbsp; WINTER LOG</b>
              <h1>
                오늘 만난 눈사람을
                <br />
                지도에 남겨보세요
              </h1>
              <button onClick={() => navigate(1)}>
                지도에서 둘러보기 <ArrowUpRight />
              </button>
            </div>
            <Art />
          </section>
        )}
        <div className="line">
          <h2>
            {
              [
                "눈사람 피드",
                "눈사람 마을",
                "전국 인기 눈사람",
                me.name + "님의 기록",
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
          {page !== 2 && sort !== "popular" && (
            <label className="search">
              <Search />
              <input
                placeholder={sort === "mix" ? "지역 검색" : "지역 검색"}
                value={area}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          )}
        </div>
        {(page === 0 || page === 3) && (
          <div className="filters">
            {(page === 3
              ? [
                  ["mine", "내 눈사람"],
                  ["liked", "좋아요"],
                ]
              : [
                  ["mix", "추천"],
                  ["recent", "최신순"],
                  ["popular", "전국 인기순"],
                  ["archive", "아카이브"],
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
                  if (k === "popular") search("");
                  choose(k);
                  order(k === "mix" || k === "popular" ? k : "recent");
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {page === 0 && sort === "mix" && (
          <section className="nearby">
            <button onClick={() => show({ location: true })}>
              <LocateFixed />
              {center
                ? (center.gps ? "현재 위치" : "선택 위치") + " · 변경"
                : "주변 위치 설정"}
            </button>
            <small>
              {!center
                ? "위치를 정하면 주변 글과 전국 인기 글이 번갈아 나와요."
                : rows.some((p) => p.reason === "주변")
                  ? "10km 내 가까운 순과 전국 인기순을 번갈아 보여드려요."
                  : "10km 내 게시물이 없어 전국 인기순으로 보여드려요."}
            </small>
          </section>
        )}
        {page === 1 ? (
          <SnowMap version={rev} open={open} area={area} />
        ) : (
          <>
            <div className="grid">
              {rows.map((p, i) => (
                <button className="card" key={p.id} onClick={() => open(p.id)}>
                  <div className="cover">
                    <Picture p={p} />
                    <Badge p={p} />
                    {page === 0 && sort === "mix" && p.reason && (
                      <strong>
                        {p.reason === "주변"
                          ? "주변 " +
                            (p.km < 0.1 ? "100m 이내" : p.km.toFixed(1) + "km")
                          : p.reason === "인기"
                            ? "전국 인기"
                            : p.reason}
                      </strong>
                    )}
                    {page === 2 && <strong>#{i + 1}</strong>}
                  </div>
                  <div className="caption">
                    <h3>{p.name}</h3>
                    <div className="meta">
                      <MapPin />
                      <span>{p.area}</span>
                      <Heart fill={p.liked ? "#ff8796" : "none"} />
                      {p.hearts}
                      <MessageCircle />
                      {p.replies}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {!rows.length && <p>{error || "해당하는 눈사람이 없어요."}</p>}
            {more && (
              <button
                onClick={async () => {
                  const a = await api(path + "&offset=" + rows.length);
                  set([...rows, ...a]);
                  next(a.length === 24);
                }}
              >
                더 보기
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
            <FeedLocation
              center={center}
              apply={(c) => {
                near(c);
                search("");
                close();
              }}
            />
          ) : modal.login ? (
            <>
              <h2>눈사람 지도 로그인</h2>
              {me.kakao && (
                <form action="/api/auth/kakao">
                  <button className="yellow">카카오로 시작하기</button>
                </form>
              )}
              {me.demo && (
                <form action="/api/demo" method="POST">
                  <p>체험 로그인마다 새 계정이 생겨요.</p>
                  <button className="primary">체험 계정으로 시작</button>
                </form>
              )}
            </>
          ) : modal.edit ? (
            <Editor me={me} p={modal.edit} open={open} />
          ) : (
            <Detail
              key={modal.id}
              id={modal.id}
              me={me}
              close={close}
              login={login}
              edit={(edit) => show({ edit })}
            />
          )}
        </Dialog>
      )}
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
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button className="exit" aria-label="닫기" onClick={close}>
          <X />
        </button>
        {children}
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

function useCartoon(photo, enabled, attempt, strength, mode, expression) {
  const [result, set] = useState();
  useEffect(() => {
    if (!photo || !enabled) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const data = await api("/profile-preview", {
          photo,
          strength,
          mode,
          expression,
        });
        if (live) set({ photo, attempt, strength, mode, expression, ...data });
      } catch (e) {
        if (live)
          set({ photo, attempt, strength, mode, expression, error: e.message });
      }
    }, 180);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [photo, enabled, attempt, strength, mode, expression]);
  return result?.photo === photo &&
    result?.attempt === attempt &&
    result.mode === mode &&
    result.expression === expression &&
    result.strength === strength
    ? result
    : null;
}
function Editor({ me, p, open }) {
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
    ...p,
  }));
  const [attempt, retry] = useState(0);
  const [strength, setStrength] = useState(45);
  const [mode, setMode] = useState("subject");
  const [expression, express] = useState("auto");
  const profile = useCartoon(
    b.photo,
    me.cartoon,
    attempt,
    strength,
    mode,
    expression,
  );
  const waiting = b.photo && me.cartoon && !profile?.id;
  const [busy, wait] = useState(false);
  const patch = (o) => set((v) => ({ ...v, ...o }));
  const field = (k) => ({
    value: b[k] ?? "",
    onChange: (e) => patch({ [k]: e.target.value }),
  });
  const request = useRef(0);
  const [locationMode, change] = useState(p.gps ? "gps" : "map"),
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
    try {
      const meta = await import("exifr")
        .then((m) => m.parse(file, ["DateTimeOriginal", "CreateDate"]))
        .catch(() => null);
      const shot = +(meta?.DateTimeOriginal ?? meta?.CreateDate);
      patch({
        analysis: null,
        source: camera ? "camera" : "upload",
        photo: await read(file),

        instagram: "",
        taken: shot > 0 && shot <= stamp() ? shot : camera ? stamp() : b.taken,
      });
      if (camera && confirm("현재 위치를 등록 위치로 사용할까요?")) gps();
    } catch {
      alert("다른 사진을 선택하세요.");
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (waiting) return;
    if (!b.lat) return alert("지도에서 위치를 선택하세요");
    wait(true);
    try {
      const a = await api(
        p.id ? "/posts/" + p.id : "/posts",
        { ...b, profileId: profile?.id, instagram: b.instagram.split("?")[0] },
        p.id ? "PUT" : "POST",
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
      <h2>눈사람 {p.id ? "수정" : "등록"}</h2>
      <div className="pair">
        {[false, true].map((c) => (
          <label key={String(c)} className="upload">
            {c ? <Camera /> : <Images />}
            {c ? "직접 촬영" : "사진 선택"}
            <input
              hidden
              type="file"
              accept="image/*"
              capture={c ? "environment" : undefined}
              onChange={(e) => upload(e, c)}
            />
          </label>
        ))}
      </div>
      <small>
        {me.cartoon
          ? "사진을 고르면 앱 서버에서 눈사람을 찾아 카툰 효과를 입혀요."
          : "이 서버에는 스타일 변환 모델이 없어 기본 일러스트로 표시돼요."}
      </small>
      {b.photo ? (
        <>
          {me.cartoon && (
            <fieldset className="profile-choice">
              <legend>카툰 프로필</legend>
              <div
                className="position-mode"
                role="group"
                aria-label="변환 영역"
              >
                {[
                  ["subject", "눈사람만"],
                  ["full", "사진 전체"],
                ].map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    disabled={busy}
                    aria-pressed={mode === v}
                    className={mode === v ? "selected" : ""}
                    onClick={() => setMode(v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <small>
                {mode === "subject"
                  ? "실제 배경을 유지해요. 경계가 어색하면 사진 전체를 선택해 보세요."
                  : "눈사람과 배경을 함께 변환해요."}
              </small>
              <div
                className="position-mode"
                role="group"
                aria-label="카툰 강도"
              >
                {[
                  [25, "은은하게"],
                  [45, "보통"],
                  [70, "진하게"],
                ].map(([v, label]) => (
                  <button
                    type="button"
                    key={v}
                    disabled={busy}
                    className={strength === v ? "selected" : ""}
                    aria-pressed={strength === v}
                    onClick={() => setStrength(v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div role="status">
                {mode === "subject" && profile?.inked && (
                  <>
                    <small>표정</small>
                    <div
                      className="position-mode"
                      role="group"
                      aria-label="표정"
                    >
                      {[
                        ["auto", "사진 따라"],
                        ["happy", "활짝"],
                        ["sleepy", "시크"],
                      ].map(([v, t]) => (
                        <button
                          key={v}
                          disabled={busy}
                          type="button"
                          aria-pressed={v === expression}
                          className={v === expression ? "selected" : ""}
                          onClick={() => express(v)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                )}{" "}
                {profile?.art && mode === "subject" && !profile.inked && (
                  <small>
                    눈 위치가 불분명해 전경에만 카툰 효과를 입혔어요.
                  </small>
                )}{" "}
                {profile?.art ? (
                  <>
                    <div className="profile-result">
                      <SnowPhoto src={profile.art} alt="피드 카툰" />
                      <SnowPhoto src={profile.pin} alt="지도 프로필" />
                    </div>
                    <small>
                      피드와 지도에 이 그림이 표시돼요. 사진과 다른 부분이
                      있는지 확인해 주세요.
                    </small>
                  </>
                ) : (
                  profile?.error || "카툰 효과를 입히고 있어요…"
                )}
              </div>
              {profile?.error && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => retry((x) => x + 1)}
                >
                  다시 시도
                </button>
              )}
            </fieldset>
          )}
          <details open={!profile?.art}>
            <summary>상세 화면에 공개되는 실제 사진</summary>
            <SnowPhoto alt="등록 미리보기" src={b.photo} />
          </details>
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
      {b.photo && me.ai && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (!confirm("사진을 Gemini로 전송해 분석할까요?")) return;
            wait(true);
            try {
              const analysis = await api("/analyze", { photo: b.photo });
              patch({ ...analysis, analysis });
            } catch (e) {
              notify(e);
            } finally {
              wait(false);
            }
          }}
        >
          AI로 크기와 상태 추정
        </button>
      )}
      <div className="pair">
        <label>
          만난 방법
          <select {...field("maker")}>
            <option value="made">직접 만듦</option>
            <option value="found">발견함</option>
          </select>
        </label>
        <label>
          공개 범위
          <select {...field("visibility")}>
            <option value="approximate">대략적인 위치</option>
            <option value="exact">정확한 위치</option>
          </select>
        </label>
      </div>
      <label>
        이름
        <input
          required
          maxLength={35}
          placeholder="눈사람 이름"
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
          className={locationMode === "gps" ? "selected" : ""}
          onClick={gps}
        >
          <LocateFixed />
          현재 위치 사용
        </button>
        <button
          type="button"
          className={locationMode === "map" ? "selected" : ""}
          onClick={manual}
        >
          <MapPin />
          지도에서 선택
        </button>
      </div>
      <SnowMap pick={(x) => position(x)} pos={b.lat ? [b.lat, b.lng] : null} />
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
      <div className="pair">
        <label>
          높이 (cm)
          <input type="number" required min="1" max="500" {...field("size")} />
        </label>
        <label>
          몸통 지름 (cm)
          <input
            type="number"
            min="1"
            max="500"
            placeholder="높이와 형태로 추정"
            {...field("diameter")}
          />
        </label>
        {Object.entries({
          shape: ["형태", ["둥근형", "길쭉함"]],
          sun: [
            "햇빛",
            [
              [1, "양지"],
              [0.6, "반그늘"],
              [0.3, "그늘"],
            ],
          ],
          density: [
            "단단함",
            [
              [0.7, "부드러움"],
              [1, "보통"],
              [1.4, "단단함"],
            ],
          ],
          status: ["상태", ["생존 중", "녹는 중", "사라짐"]],
        }).map(([k, [title, opts]]) => (
          <label key={k}>
            {title}
            <select {...field(k)}>
              {opts.map((x) =>
                Array.isArray(x) ? (
                  <option key={x[0]} value={x[0]}>
                    {x[1]}
                  </option>
                ) : (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </label>
        ))}
      </div>
      <details className="site-options">
        <summary>바닥과 주변 환경 보정</summary>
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
      <small>
        사진에 촬영 시각이 있으면 자동으로 입력해요. 실제 시각과 햇빛 조건을
        확인해 주세요.
      </small>
      {b.lat && +b.size > 0 && b.status !== "사라짐" && <Preview b={b} />}
      <button
        disabled={busy || waiting || lookup.endsWith("…")}
        className="primary"
      >
        저장하기
      </button>
    </form>
  );
}

import Detail from "./Detail";
export { api, Picture, Badge, read, date, notify };
