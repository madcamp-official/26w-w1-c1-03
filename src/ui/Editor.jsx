import React, { Suspense, lazy, useRef, useState } from "react";
import { Camera, Images, LocateFixed, MapPin } from "lucide-react";
import CameraCapture, { markCamera } from "./CameraCapture";
import { Preview } from "./Melt";
import { locate } from "./locate";
import SnowPhoto from "./Photo";
import Traits from "./Traits";
import { FacePicker, NosePicker, WetPicker } from "./Sand";
import { TidePreview } from "./Tide";
import { say, summer } from "./season";
import { toast } from "./toast";
import { EraseToggle, MaskBrush } from "./Retouch.jsx";
import { eraseMask, erasePeople, rememberErase, wantsErase } from "./retouch.js";
import PlaceSearch from "./PlaceSearch";
import { api, Picture, read, notify } from "./main";

const SnowMap = lazy(() => import("./Map"));

const stamp = () => Date.now();
const MAX_ALIVE_DAYS = () => (summer() ? 7 : 30);
const isOldShot = (taken) =>
  Number.isFinite(+taken) && stamp() - +taken > MAX_ALIVE_DAYS() * 86400000;
const local = (t) =>
  new Date(+t - new Date(+t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

export default function Editor({ me, p, open, resumed }) {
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
    const nextTaken =
      shot > 0 && shot <= stamp()
        ? shot
        : p.id
          ? b.taken
          : stamp();
    const oldShot = isOldShot(nextTaken);
    patch({
      analysis: null,
      traits: {},
      source: camera ? "camera" : "upload",
      photo,
      instagram: "",
      taken: nextTaken,
      status: oldShot ? "사라짐" : p.id ? b.status : "생존 중",
    });
    if (oldShot) {
      toast(
        `촬영한 지 ${MAX_ALIVE_DAYS()}일이 지난 사진이라 자동으로 '${say("사라짐")}(추억관)'으로 등록돼요.`,
      );
    }
    setAi("");
    setVerifiedPhoto("");
    if (camera) gps();
    else if (Number.isFinite(spot?.latitude + spot?.longitude)) {
      toast("사진에 남은 위치를 불러왔어요. 지도에서 확인해 주세요.");
      position([spot.latitude, spot.longitude]);
    }
    if (summer() && !camera && !(shot > 0))
      toast("사진에 찍은 시각이 없어요. 찍은 때를 직접 맞춰 주세요.");
    setBrush(false);
    setCut({ original: photo });
    if (erase) await cutPeople(photo);
    else if (me.ai) await analyze(photo);
  }
  // 사람을 지우는 보정. 원본은 들고 있다가 끄면 그대로 되돌립니다.
  const [erase, setErase] = useState(wantsErase);
  const [cut, setCut] = useState({});
  const [brush, setBrush] = useState(false);
  const analyses = useRef(new Map());
  async function takePhoto(photo) {
    patch({ photo });
    if (!me.ai) return;
    // 이미 확인한 사진은 하루 분석 한도를 아끼려고 다시 보내지 않습니다.
    const known = analyses.current.get(photo);
    if (known) accept(known, photo);
    else await analyze(photo);
  }
  const loading = (progress) => setCut((v) => ({ ...v, progress }));
  async function cutPeople(original) {
    wait(true);
    setCut({ original, state: "working" });
    try {
      const { mask, photo } = await erasePeople(original, loading);
      setCut({ original, mask, photo, state: mask ? "done" : "none" });
      await takePhoto(photo);
    } catch (e) {
      console.error("사람 지우기 실패:", e);
      setCut({ original, state: "failed" });
      await takePhoto(original);
    } finally {
      wait(false);
    }
  }
  async function toggleErase(on) {
    setErase(on);
    rememberErase(on);
    setBrush(false);
    if (!cut.original || !b.photo) return;
    if (!on) await takePhoto(cut.original);
    else if (cut.photo) await takePhoto(cut.photo);
    else await cutPeople(cut.original);
  }
  async function applyMask(mask) {
    setBrush(false);
    wait(true);
    setCut({ ...cut, state: "working" });
    try {
      const photo = await eraseMask(cut.original, mask, loading);
      const some = mask.some(Boolean);
      setCut({ ...cut, mask, photo, state: some ? "done" : "none" });
      await takePhoto(photo);
    } catch {
      setCut(cut);
      toast("사진을 고치지 못했어요. 다시 시도해 주세요.", "error");
    } finally {
      wait(false);
    }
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
  async function position([lat, lng], gpsFlag = false) {
    const n = ++request.current;
    change(gpsFlag ? "gps" : "map");
    patch({ lat, lng, gps: gpsFlag, area: "" });
    info("지역 확인 중…");
    const area = await api(
      `/area?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
    ).catch(() => "");
    if (n !== request.current) return;
    patch({ area });
    info(area ? "" : "지역을 찾지 못했어요. 직접 입력해 주세요.");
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
  function accept(analysis, photo) {
    if (summer())
      set((v) => ({
        ...v,
        size: analysis.size,
        status: isOldShot(v.taken) ? "사라짐" : analysis.status,
        analysis,
        shore: { ...v.shore, wet: analysis.wet ?? v.shore?.wet },
      }));
    else
      set((v) => ({
        ...v,
        ...analysis,
        status: isOldShot(v.taken) ? "사라짐" : analysis.status,
        analysis,
      }));
    if (photo) setVerifiedPhoto(photo);
    setAi("done");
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
      if (photo) analyses.current.set(photo, analysis);
      accept(analysis, photo);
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
      <EraseToggle on={erase} disabled={busy} change={toggleErase} />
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
          {brush ? (
            <MaskBrush
              photo={cut.original}
              mask={cut.mask}
              apply={applyMask}
              cancel={() => setBrush(false)}
            />
          ) : (
            <SnowPhoto alt="등록 미리보기" src={b.photo} />
          )}
          {erase && cut.state && !brush && (
            <div className="erase-result">
              <span role="status">
                {
                  {
                    working:
                      cut.progress < 1
                        ? `자연스럽게 채우는 도구를 내려받는 중이에요… ${Math.round(cut.progress * 100)}%`
                        : "사람을 지우고 자연스럽게 채우는 중이에요…",
                    done:
                      blocked && ai && ai !== "reading"
                        ? say(
                            "눈사람을 알아보지 못했어요. 눈사람까지 지워졌다면 손으로 고치거나 보정을 꺼 주세요.",
                          )
                        : "사람을 지운 사진이에요.",
                    none: "지울 사람을 찾지 못해 사진을 그대로 뒀어요.",
                    failed:
                      "보정 도구를 불러오지 못했어요. 지울 곳을 직접 칠하거나, 보정을 끄고 원본을 올려 주세요.",
                  }[cut.state]
                }
              </span>
              {cut.state !== "working" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setBrush(true)}
                >
                  손으로 고치기
                </button>
              )}
            </div>
          )}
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
        </>
      )}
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
      <PlaceSearch
        onPick={(item) => position([item.lat, item.lng], false)}
      />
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
      {b.lat && (
        <label>
          지역
          <input
            required
            placeholder={
              lookup === "지역 확인 중…"
                ? "선택한 위치의 지역을 찾는 중…"
                : "예: 대전광역시 유성구"
            }
            {...field("area")}
          />
        </label>
      )}
      <small>
        {b.visibility === "exact"
          ? "정확한 위치로 저장합니다. 민감한 장소는 피하세요."
          : "대략적 위치(약 1km 격자)로 안전하게 저장합니다."}
      </small>
      <label>
        이름 (선택)
        <input
          maxLength={35}
          placeholder="비워두면 귀여운 이름이 자동으로 지어져요"
          {...field("name")}
        />
      </label>
      <label>
        한 줄 소개 (선택)
        <textarea
          rows={2}
          maxLength={500}
          placeholder={say("만난 장소나 특징을 짧게 남겨 보세요")}
          {...field("intro")}
        />
      </label>
      <details className="editor-more" open={Boolean(p.id)}>
        <summary>
          <span>세부 설정 · 크기 · 상태 · 캐릭터 꾸미기</span>
          <small>
            약 {b.size}cm ·{" "}
            {summer()
              ? say(b.status)
              : `${b.sun == 1 ? "양지" : b.sun == 0.6 ? "반그늘" : "그늘"} · ${b.status}`}
            {" · "}
            {b.visibility === "exact" ? "정확한 위치" : "대략적 위치"}
          </small>
        </summary>
        <div className="editor-more-body">
          {summer() && (
            <>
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
            촬영 또는 제작 시각
            <input
              required
              type="datetime-local"
              value={local(b.taken)}
              onChange={(e) => {
                if (!e.target.value) return;
                const nextTaken = new Date(e.target.value).getTime();
                patch({
                  taken: nextTaken,
                  ...(isOldShot(nextTaken) ? { status: "사라짐" } : {}),
                });
              }}
            />
          </label>
          {isOldShot(b.taken) && (
            <small>
              촬영한 지 {MAX_ALIVE_DAYS()}일이 지난 사진은 자동으로{" "}
              <b>{say("사라짐")}</b>(추억관) 상태로 저장돼요.
            </small>
          )}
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
                    {opts.map(([val, label]) => {
                      const locked =
                        k === "status" &&
                        isOldShot(b.taken) &&
                        val !== "사라짐";
                      return (
                        <button
                          key={String(val)}
                          type="button"
                          disabled={locked}
                          className={
                            String(b[k]) === String(val) ? "selected" : ""
                          }
                          onClick={() => patch({ [k]: val })}
                        >
                          {label}
                        </button>
                      );
                    })}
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
                  {
                    normal: "보통",
                    fresh: "깨끗한 새 눈",
                    dirty: "흙이 섞인 눈",
                  },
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
        </div>
      </details>
      <small>
        {summer()
          ? "사진에 촬영 시각이 있으면 자동으로 입력해요. 필요하면 위 세부 설정에서 조정할 수 있어요."
          : "사진과 위치만 넣어도 기본값으로 바로 저장할 수 있어요. 필요하면 세부 설정을 열어 보정해 주세요."}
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
        disabled={cameraOpen || busy || brush || blocked || lookup.endsWith("…")}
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
