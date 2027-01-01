import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Share2,
  Copy,
  Download,
  Undo2,
  Trash2,
  Link2,
  ArrowLeft,
  Pencil,
  Sparkles,
  MessageCircle,
  Sticker,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "./toast";
import { brand, say, summer } from "./season";
import { noseOf, noseSvg } from "../lib/noses.mjs";

let kakaoSdkPromise = null;
function loadKakaoSdk(key) {
  if (!key) return Promise.reject(new Error("카카오 공유 키가 설정되지 않았어요."));
  if (window.Kakao) {
    if (!window.Kakao.isInitialized()) window.Kakao.init(key);
    return Promise.resolve(window.Kakao);
  }
  if (!kakaoSdkPromise) {
    kakaoSdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";
      s.async = true;
      s.onload = () => {
        if (!window.Kakao) return reject(new Error("카카오 SDK 로드 실패"));
        if (!window.Kakao.isInitialized()) window.Kakao.init(key);
        resolve(window.Kakao);
      };
      s.onerror = () => {
        kakaoSdkPromise = null;
        reject(new Error("카카오 SDK를 불러오지 못했어요."));
      };
      document.head.appendChild(s);
    });
  }
  return kakaoSdkPromise;
}

const CANVAS_W = 760;
const CANVAS_H = 960;
const CARD = { x: 86, y: 92, w: 588, h: 766 };
const PHOTO = { x: 118, y: 124, w: 524, h: 500 };

const WINTER_BACKGROUNDS = [
  { id: "cream", label: "크림", color: "#fffbf2", dot: "#e7decb" },
  { id: "pink", label: "딸기 핑크", color: "#f16598", dot: "rgba(255,255,255,0.22)" },
  { id: "sky", label: "겨울 하늘", color: "#cfe7f0", dot: "rgba(255,255,255,0.5)" },
  { id: "mint", label: "민트", color: "#d7efe4", dot: "rgba(255,255,255,0.5)" },
  { id: "butter", label: "버터", color: "#fff0bf", dot: "rgba(255,255,255,0.55)" },
];

const SUMMER_BACKGROUNDS = [
  { id: "sky", label: "바다 하늘", color: "#b9eef4", dot: "rgba(255,255,255,0.52)" },
  { id: "cream", label: "크림", color: "#fffbf2", dot: "#e7decb" },
  { id: "butter", label: "모래 버터", color: "#fbe6b0", dot: "rgba(255,255,255,0.55)" },
  { id: "mint", label: "민트", color: "#c9f4e4", dot: "rgba(255,255,255,0.5)" },
  { id: "pink", label: "산호 핑크", color: "#ff9b8f", dot: "rgba(255,255,255,0.28)" },
];

const WINTER_TAPES = [
  { id: "mint-stripe", label: "민트 줄무늬" },
  { id: "floral", label: "꽃무늬" },
  { id: "butter-check", label: "버터 체크" },
  { id: "coral-dot", label: "딸기 도트" },
  { id: "snow-sky", label: "눈송이 하늘" },
  { id: "none", label: "없음" },
];

const SUMMER_TAPES = [
  { id: "mint-stripe", label: "민트 줄무늬" },
  { id: "floral", label: "꽃무늬" },
  { id: "butter-check", label: "버터 체크" },
  { id: "coral-dot", label: "딸기 도트" },
  { id: "wave-sky", label: "바다 물결" },
  { id: "none", label: "없음" },
];

const TAPE_PLACES = [
  { id: "center", label: "가운데" },
  { id: "left", label: "왼쪽 대각선" },
  { id: "both", label: "양쪽 모서리" },
];

const STICKER_PACKS = {
  winter: [
    { name: "hello", label: "안녕" },
    { name: "joy", label: "신남" },
    { name: "love", label: "하트" },
    { name: "blank", label: "멍" },
    { name: "sulk", label: "심통" },
    { name: "shock", label: "헉" },
    { name: "melting", label: "녹는 중" },
    { name: "gone", label: "녹았음" },
  ],
  summer: [
    { name: "hello", label: "안녕" },
    { name: "joy", label: "신남" },
    { name: "love", label: "시원해" },
    { name: "blank", label: "멍" },
    { name: "sulk", label: "심통" },
    { name: "shock", label: "헉" },
    { name: "melting", label: "무너짐" },
    { name: "gone", label: "파도 끝" },
  ],
};

const STICKER_SPOTS = [
  { x: 542, y: 544, rot: 7 },
  { x: 214, y: 546, rot: -8 },
  { x: 552, y: 216, rot: -6 },
  { x: 208, y: 218, rot: 8 },
  { x: 380, y: 374, rot: -3 },
];

const PEN_COLORS = [
  { id: "ink", color: "#1b1a1c", label: "검정" },
  { id: "white", color: "#ffffff", label: "하양" },
  { id: "purple", color: "#8e3bb5", label: "보라" },
  { id: "blue", color: "#1e6fa8", label: "파랑" },
  { id: "pink", color: "#ee6c6c", label: "분홍" },
  { id: "orange", color: "#f2703d", label: "당근" },
  { id: "yellow", color: "#f2b22e", label: "노랑" },
];

const PEN_SIZES = [
  { id: "s", size: 5, label: "가늘게" },
  { id: "m", size: 9, label: "보통" },
  { id: "l", size: 15, label: "굵게" },
];

const stickerImageCache = new Map();
async function loadStickerImage(kind, name, nose = "pebble") {
  const key = `${kind}:${name}:${kind === "summer" ? nose : ""}`;
  if (stickerImageCache.has(key)) return stickerImageCache.get(key);
  const promise = (async () => {
    const src =
      kind === "summer" ? `/sand/${name}.svg` : `/character/${name}.svg`;
    const raw = await (await fetch(src)).text();
    const img = new Image();
    if (kind === "summer") {
      const inner =
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(raw);
      const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 470" width="470" height="470"><image href="${inner}" x="0" y="0" width="470" height="470"/><g transform="translate(20 60)">${noseSvg(name, nose)}</g></svg>`;
      img.src =
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(wrapped);
    } else {
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(raw);
    }
    await img.decode();
    return img;
  })();
  stickerImageCache.set(key, promise);
  promise.catch(() => stickerImageCache.delete(key));
  return promise;
}

function drawTapeStrip(ctx, style, cx, cy, w, h, angleDeg) {
  if (style === "none") return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.globalAlpha = 0.93;

  // 마스킹 테이프 찢어진 양 끝 경로
  const hw = w / 2,
    hh = h / 2;
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw, -hh);
  for (let y = -hh + 6; y <= hh; y += 8) {
    ctx.lineTo(hw - (y % 16 === 0 ? 4 : 0), y);
  }
  ctx.lineTo(hw, hh);
  ctx.lineTo(-hw, hh);
  for (let y = hh - 6; y >= -hh; y -= 8) {
    ctx.lineTo(-hw + (y % 16 === 0 ? 4 : 0), y);
  }
  ctx.closePath();

  // 바탕색
  if (style === "mint-stripe") ctx.fillStyle = "#eef9f4";
  else if (style === "floral") ctx.fillStyle = "#fff8ec";
  else if (style === "butter-check") ctx.fillStyle = "#fff4cc";
  else if (style === "coral-dot") ctx.fillStyle = "#fff2ef";
  else if (style === "wave-sky") ctx.fillStyle = "#b9eef4";
  else ctx.fillStyle = "#e3f3fa";
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (style === "mint-stripe") {
    ctx.strokeStyle = "#8bcbb4";
    ctx.lineWidth = 10;
    for (let x = -hw - 60; x < hw + 60; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, -hh - 10);
      ctx.lineTo(x + 28, hh + 10);
      ctx.stroke();
    }
  } else if (style === "floral") {
    const colors = ["#f27b6d", "#6ea5d8", "#f4b942", "#90c27e"];
    for (let i = 0; i < 11; i++) {
      const fx = -hw + 18 + i * 20;
      const fy = (i % 2 === 0 ? -7 : 8) + ((i * 3) % 5) - 2;
      const c = colors[i % colors.length];
      ctx.fillStyle = c;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 5.2, fy + Math.sin(a) * 5.2, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe58a";
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "butter-check") {
    ctx.fillStyle = "rgba(247, 185, 66, 0.36)";
    for (let x = -hw; x < hw; x += 20) ctx.fillRect(x, -hh, 10, h);
    for (let y = -hh; y < hh; y += 20) ctx.fillRect(-hw, y, w, 10);
  } else if (style === "coral-dot") {
    ctx.fillStyle = "#ef6c6c";
    for (let x = -hw + 12; x < hw; x += 22) {
      for (let y = -hh + 11; y < hh; y += 20) {
        ctx.beginPath();
        ctx.arc(x + (y > 0 ? 11 : 0), y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === "wave-sky") {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    for (let row = -1; row <= 1; row += 2) {
      ctx.beginPath();
      for (let x = -hw - 12; x <= hw + 12; x += 28) {
        const y = row * 7;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 7, y - 5, x + 14, y);
        ctx.quadraticCurveTo(x + 21, y + 5, x + 28, y);
      }
      ctx.stroke();
    }
  } else if (style === "snow-sky") {
    ctx.fillStyle = "#ffffff";
    for (let x = -hw + 14; x < hw; x += 26) {
      ctx.beginPath();
      ctx.arc(x, -6, 3.2, 0, Math.PI * 2);
      ctx.arc(x + 12, 9, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(27, 26, 28, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawStickerItem(ctx, st, selected, exporting) {
  if (!st.img) return;
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate((st.rot * Math.PI) / 180);
  if (st.flip) ctx.scale(-1, 1);

  // 사진 위에서도 선명히 떠 보이도록 은은한 스티커 그림자
  ctx.save();
  ctx.shadowColor = "rgba(27, 26, 28, 0.28)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 5;
  ctx.drawImage(st.img, -st.size / 2, -st.size / 2, st.size, st.size);
  ctx.restore();

  if (selected && !exporting) {
    ctx.save();
    if (st.flip) ctx.scale(-1, 1);
    const pad = 6;
    ctx.strokeStyle = "#f2703d";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(
      -st.size / 2 - pad,
      -st.size / 2 - pad,
      st.size + pad * 2,
      st.size + pad * 2,
    );
    ctx.restore();
  }
  ctx.restore();
}

function drawStroke(ctx, stroke) {
  const pts = stroke.points;
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, stroke.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
  ctx.restore();
}

function postUrl(id) {
  return location.origin + "/post/" + id;
}

export default function ShareStudio({
  p,
  estimate,
  kakaoKey,
  fallbackSvg,
  onBack,
}) {
  const isSummer = summer();
  const appName = brand();
  const filePrefix = appName.toLowerCase();
  const backgrounds = isSummer ? SUMMER_BACKGROUNDS : WINTER_BACKGROUNDS;
  const tapes = isSummer ? SUMMER_TAPES : WINTER_TAPES;
  const sandNose = noseOf(p.shore?.nose);

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const dragRef = useRef(null);
  const stickerSeqRef = useRef(0);

  const [photoImg, setPhotoImg] = useState(null);
  const [bg, setBg] = useState(() => (isSummer ? "sky" : "cream"));
  const [tape, setTape] = useState("mint-stripe");
  const [tapePlace, setTapePlace] = useState("center");
  const [stickerPack, setStickerPack] = useState(() =>
    isSummer ? "summer" : "winter",
  );
  const [stickers, setStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const [penColor, setPenColor] = useState("#1b1a1c");
  const [penSize, setPenSize] = useState(9);
  const [memo, setMemo] = useState(() => (p.intro ? p.intro.trim() : ""));
  const [strokes, setStrokes] = useState([]);
  const [busy, setBusy] = useState(false);

  // 눈사람/모래성 사진 또는 SVG 일러스트를 캔버스용 이미지로 로드
  useEffect(() => {
    let live = true;
    async function loadPhoto() {
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        if (p.image) {
          img.src = "/api/photo/posts/" + p.id + "?v=" + p.observed;
          await img.decode();
          if (live) setPhotoImg(img);
          return;
        }
        const svg = fallbackSvg
          ? new DOMParser().parseFromString(fallbackSvg, "image/svg+xml")
              .documentElement
          : document.querySelector("article .cover svg")?.cloneNode(true);
        if (!svg || svg.nodeName.toLowerCase() !== "svg") return;
        const images = Array.from(svg.querySelectorAll("image"));
        await Promise.all(
          images.map(async (figure) => {
            const href =
              figure.getAttribute("href") ||
              figure.getAttribute("xlink:href");
            if (!href || href.startsWith("data:")) return;
            const res = await fetch(href);
            if (!res.ok) return;
            const type = res.headers.get("content-type") || "";
            if (type.includes("svg") || href.endsWith(".svg")) {
              const raw = await res.text();
              figure.setAttribute(
                "href",
                "data:image/svg+xml;charset=utf-8," + encodeURIComponent(raw),
              );
            } else {
              const blob = await res.blob();
              const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              figure.setAttribute("href", String(dataUrl));
            }
          }),
        );
        svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        svg.setAttribute("width", "600");
        svg.setAttribute("height", "400");
        const serialized = new XMLSerializer().serializeToString(svg);
        img.src =
          "data:image/svg+xml;charset=utf-8," + encodeURIComponent(serialized);
        await img.decode();
        if (live) setPhotoImg(img);
      } catch {
        // fallback cleanly without photo
      }
    }
    loadPhoto();
    return () => {
      live = false;
    };
  }, [p.id, p.image, p.observed, fallbackSvg]);

  // 캔버스 전체 렌더 (exporting=true일 때는 스티커 선택 테두리를 숨김)
  const render = useCallback(
    (exporting = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const theme = backgrounds.find((b) => b.id === bg) || backgrounds[0];

      // 1. 배경색 + 은은한 도트
      ctx.fillStyle = theme.color;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = theme.dot;
      for (let y = 24; y < CANVAS_H; y += 30) {
        for (let x = 24; x < CANVAS_W; x += 30) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. 살짝 기울어진 폴라로이드 전체(그림자·사진·캡션·테이프)
      ctx.save();
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.rotate((-1.6 * Math.PI) / 180);
      ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);

      ctx.save();
      ctx.shadowColor = "rgba(27, 26, 28, 0.22)";
      ctx.shadowBlur = 26;
      ctx.shadowOffsetX = 6;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(CARD.x, CARD.y, CARD.w, CARD.h);
      ctx.restore();

      ctx.strokeStyle = "rgba(27, 26, 28, 0.14)";
      ctx.lineWidth = 2;
      ctx.strokeRect(CARD.x, CARD.y, CARD.w, CARD.h);

      // 3. 사진 영역
      ctx.fillStyle = "#eef8fa";
      ctx.fillRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
      if (photoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
        ctx.clip();
        const scale = Math.max(
          PHOTO.w / photoImg.width,
          PHOTO.h / photoImg.height,
        );
        const dw = photoImg.width * scale;
        const dh = photoImg.height * scale;
        ctx.drawImage(
          photoImg,
          PHOTO.x + (PHOTO.w - dw) / 2,
          PHOTO.y + (PHOTO.h - dh) / 2,
          dw,
          dh,
        );
        ctx.restore();
      } else {
        ctx.fillStyle = "#5d5c62";
        ctx.font = '700 26px "Gaegu", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(p.name, PHOTO.x + PHOTO.w / 2, PHOTO.y + PHOTO.h / 2);
        ctx.textAlign = "left";
      }
      ctx.strokeStyle = "rgba(27, 26, 28, 0.15)";
      ctx.lineWidth = 2;
      ctx.strokeRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);

      // 4. 하단 폴라로이드 손글씨 캡션 (이름 → 중간 크기 소개 → 지역 · 시간)
      const cx = CARD.x + CARD.w / 2;
      const chinTop = PHOTO.y + PHOTO.h;
      const introText = memo.trim();

      ctx.fillStyle = "#1b1a1c";
      ctx.font = '700 44px "Gaegu", "Pretendard Variable", cursive, sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(p.name, cx, chinTop + (introText ? 58 : 74), CARD.w - 64);

      if (introText) {
        ctx.fillStyle = "#4b443d";
        ctx.font =
          '700 29px "Gaegu", "Pretendard Variable", cursive, sans-serif';
        ctx.fillText(introText, cx, chinTop + 108, CARD.w - 68);
      }

      ctx.fillStyle = "#837b71";
      ctx.font = '700 21px "Gaegu", "Pretendard Variable", cursive, sans-serif';
      ctx.fillText(
        `${p.area ? `${p.area} · ` : ""}${p.status === "사라짐" ? "추억관" : estimate}`,
        cx,
        chinTop + (introText ? 156 : 126),
        CARD.w - 64,
      );

      ctx.fillStyle = "#a59d93";
      ctx.font = '700 18px "Pretendard Variable", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(appName, CARD.x + CARD.w - 28, CARD.y + CARD.h - 22);
      ctx.textAlign = "left";

      // 5. 마스킹 테이프
      if (tape !== "none") {
        if (tapePlace === "center") {
          drawTapeStrip(
            ctx,
            tape,
            CARD.x + CARD.w / 2,
            CARD.y + 4,
            210,
            48,
            -3,
          );
        } else if (tapePlace === "left") {
          drawTapeStrip(ctx, tape, CARD.x + 56, CARD.y + 24, 196, 44, -34);
        } else {
          drawTapeStrip(ctx, tape, CARD.x + 54, CARD.y + 24, 178, 42, -34);
          drawTapeStrip(
            ctx,
            tape,
            CARD.x + CARD.w - 54,
            CARD.y + 24,
            178,
            42,
            34,
          );
        }
      }
      ctx.restore();

      // 6. 사용자가 붙인 캐릭터 스티커 레이어
      for (const st of stickers) {
        drawStickerItem(ctx, st, st.id === selectedStickerId, exporting);
      }

      // 7. 사용자가 펜으로 그린 손그림 레이어
      for (const s of strokes) drawStroke(ctx, s);
    },
    [
      bg,
      tape,
      tapePlace,
      memo,
      stickers,
      selectedStickerId,
      strokes,
      photoImg,
      p.name,
      p.area,
      p.status,
      estimate,
      appName,
      backgrounds,
    ],
  );

  useEffect(() => {
    render(false);
  }, [render]);

  // 폰트 로드 완료 시 한 번 더 선명하게 렌더
  useEffect(() => {
    document.fonts?.ready.then(() => render(false)).catch(() => {});
  }, [render]);

  async function addSticker(kind, name) {
    try {
      const img = await loadStickerImage(kind, name, sandNose);
      const id = ++stickerSeqRef.current;
      const spot = STICKER_SPOTS[(id - 1) % STICKER_SPOTS.length];
      const jitterX = ((id * 19) % 25) - 12;
      const jitterY = ((id * 13) % 21) - 10;
      const next = {
        id,
        kind,
        name,
        img,
        x: spot.x + jitterX,
        y: spot.y + jitterY,
        size: 168,
        rot: spot.rot,
        flip: false,
      };
      setStickers((prev) => [...prev, next]);
      setSelectedStickerId(id);
    } catch {
      toast("스티커를 불러오지 못했어요.", "error");
    }
  }

  function updateSelectedSticker(fn) {
    if (!selectedStickerId) return;
    setStickers((prev) =>
      prev.map((st) => (st.id === selectedStickerId ? fn(st) : st)),
    );
  }

  function removeSelectedSticker() {
    if (!selectedStickerId) return;
    setStickers((prev) => prev.filter((st) => st.id !== selectedStickerId));
    setSelectedStickerId(null);
  }

  function hitSticker(pt) {
    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      const half = st.size * 0.44;
      if (Math.abs(pt.x - st.x) <= half && Math.abs(pt.y - st.y) <= half) {
        return st;
      }
    }
    return null;
  }

  function getPoint(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  function onPointerDown(e) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const hit = hitSticker(pt);
    if (hit) {
      setSelectedStickerId(hit.id);
      // 잡은 스티커를 맨 위로 올리고 이동 시작
      setStickers((prev) => [
        ...prev.filter((s) => s.id !== hit.id),
        hit,
      ]);
      dragRef.current = { id: hit.id, ox: pt.x - hit.x, oy: pt.y - hit.y };
      return;
    }
    setSelectedStickerId(null);
    drawingRef.current = true;
    setStrokes((prev) => [
      ...prev,
      { color: penColor, size: penSize, points: [pt] },
    ]);
  }

  function onPointerMove(e) {
    if (dragRef.current) {
      const pt = getPoint(e);
      const { id, ox, oy } = dragRef.current;
      const nx = Math.min(CANVAS_W - 24, Math.max(24, pt.x - ox));
      const ny = Math.min(CANVAS_H - 24, Math.max(24, pt.y - oy));
      setStickers((prev) =>
        prev.map((st) => (st.id === id ? { ...st, x: nx, y: ny } : st)),
      );
      return;
    }
    if (!drawingRef.current) return;
    const pt = getPoint(e);
    setStrokes((prev) => {
      if (!prev.length) return prev;
      const copy = prev.slice();
      const last = copy[copy.length - 1];
      copy[copy.length - 1] = { ...last, points: [...last.points, pt] };
      return copy;
    });
  }

  function onPointerUp(e) {
    if (dragRef.current) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }
    if (!drawingRef.current) return;
    drawingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  async function toBlob() {
    render(true);
    const blob = await new Promise((resolve) =>
      canvasRef.current.toBlob((b) => resolve(b), "image/png"),
    );
    render(false);
    if (!blob) throw new Error("폴라로이드 이미지를 만들지 못했어요.");
    return blob;
  }

  async function shareKakao() {
    setBusy(true);
    try {
      const Kakao = await loadKakaoSdk(kakaoKey);
      const blob = await toBlob();
      const file = new File([blob], `${filePrefix}-${p.id}.png`, {
        type: "image/png",
      });
      const shareUrl = postUrl(p.id);
      const uploaded = await Kakao.Share.uploadImage({ file: [file] });
      const imageUrl = uploaded?.infos?.original?.url;
      if (!imageUrl) {
        throw new Error("카카오 서버에 폴라로이드 이미지를 올리지 못했어요.");
      }
      Kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: p.name,
          description:
            memo.trim() ||
            (p.area ? `${p.area}의 ${say("눈사람")}` : say("우리 동네 눈사람")),
          imageUrl,
          imageWidth: CANVAS_W,
          imageHeight: CANVAS_H,
          link: {
            mobileWebUrl: shareUrl,
            webUrl: shareUrl,
          },
        },
        buttons: [
          {
            title: say("눈사람 보러가기"),
            link: {
              mobileWebUrl: shareUrl,
              webUrl: shareUrl,
            },
          },
        ],
      });
    } catch (e) {
      toast(
        e?.message ||
          "카카오 링크 카드를 열지 못했어요. 사진으로 바로 공유를 이용해 주세요.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function shareNative() {
    setBusy(true);
    try {
      const blob = await toBlob();
      const file = new File([blob], `${filePrefix}-${p.id}.png`, {
        type: "image/png",
      });
      const shareUrl = postUrl(p.id);
      const title = `${p.name} · ${appName}`;
      const text = `${p.name} 보러가기\n${shareUrl}`;
      if (navigator.canShare?.({ files: [file], title, text })) {
        await navigator.share({ files: [file], title, text });
        return;
      }
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        toast(
          "폴라로이드 사진을 복사했어요! 카톡·인스타 등에 Ctrl+V로 바로 보내세요.",
          "ok",
        );
        return;
      }
      toast("이 브라우저는 직접 사진 공유를 지원하지 않아요. PNG 저장을 이용해 주세요.");
    } catch (e) {
      if (e?.name !== "AbortError")
        toast("공유를 완료하지 못했어요. 이미지 복사나 PNG 저장을 이용해 주세요.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function copyImage() {
    setBusy(true);
    try {
      const blob = await toBlob();
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        toast("이 브라우저는 이미지 복사를 지원하지 않아요. 저장 버튼을 눌러 주세요.", "error");
        return;
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast("폴라로이드 이미지를 복사했어요! 카톡·메신저에 바로 붙여넣으세요.", "ok");
    } catch {
      toast("이미지 복사에 실패했어요. PNG 저장을 이용해 주세요.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function downloadImage() {
    setBusy(true);
    try {
      const blob = await toBlob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${filePrefix}-${p.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("폴라로이드 이미지를 저장했어요!", "ok");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(postUrl(p.id));
      toast(say("눈사람 링크를 복사했어요!"), "ok");
    } catch {
      toast(postUrl(p.id));
    }
  }

  const shareText = encodeURIComponent(
    `${p.area ? `${p.area}에서 만난 ` : ""}${say("눈사람")} '${p.name}' · ${appName}`,
  );
  const encodedUrl = encodeURIComponent(postUrl(p.id));
  const selectedSticker = stickers.find((st) => st.id === selectedStickerId);

  return (
    <div className="share-studio">
      <div className="studio-head">
        <button type="button" className="studio-back" onClick={onBack}>
          <ArrowLeft />
          돌아가기
        </button>
        <h2>폴라로이드 꾸며서 공유</h2>
      </div>

      <p className="studio-tip">
        <Pencil /> 스티커를 붙여 드래그로 옮기거나, 빈 곳에 손가락·마우스로 자유롭게 그려 보세요!
      </p>

      <div className="studio-stage">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="studio-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      </div>

      <div className="studio-tools">
        <div className="studio-row">
          <span className="studio-label">소개 한 줄</span>
          <input
            className="studio-memo"
            maxLength={40}
            placeholder={say("눈사람 소개나 한마디를 적어 보세요")}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </div>

        <div className="studio-row">
          <div className="studio-label-bar">
            <span className="studio-label">
              <Sticker /> 캐릭터 스티커
            </span>
            <div className="studio-pack-tabs" role="group" aria-label="스티커 종류">
              <button
                type="button"
                className={stickerPack === "winter" ? "selected" : ""}
                onClick={() => setStickerPack("winter")}
              >
                눈사람
              </button>
              <button
                type="button"
                className={stickerPack === "summer" ? "selected" : ""}
                onClick={() => setStickerPack("summer")}
              >
                모래성
              </button>
            </div>
          </div>
          <div className="studio-sticker-grid">
            {STICKER_PACKS[stickerPack].map((item) => (
              <button
                key={`${stickerPack}-${item.name}`}
                type="button"
                className="sticker-pick"
                onClick={() => addSticker(stickerPack, item.name)}
              >
                {stickerPack === "summer" ? (
                  <svg viewBox="0 0 470 470" aria-hidden="true">
                    <image
                      href={`/sand/${item.name}.svg`}
                      x="0"
                      y="0"
                      width="470"
                      height="470"
                    />
                    <g
                      transform="translate(20 60)"
                      dangerouslySetInnerHTML={{
                        __html: noseSvg(item.name, sandNose),
                      }}
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 430 430" aria-hidden="true">
                    <image
                      href={`/character/${item.name}.svg`}
                      x="0"
                      y="0"
                      width="430"
                      height="430"
                    />
                  </svg>
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          {selectedSticker && (
            <div className="sticker-edit-bar">
              <span>선택한 스티커</span>
              <div className="sticker-edit-btns">
                <button
                  type="button"
                  aria-label="스티커 작게"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      size: Math.max(84, s.size - 24),
                    }))
                  }
                >
                  <ZoomOut />
                </button>
                <button
                  type="button"
                  aria-label="스티커 크게"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      size: Math.min(280, s.size + 24),
                    }))
                  }
                >
                  <ZoomIn />
                </button>
                <button
                  type="button"
                  aria-label="왼쪽으로 기울이기"
                  onClick={() =>
                    updateSelectedSticker((s) => ({ ...s, rot: s.rot - 15 }))
                  }
                >
                  <RotateCcw />
                </button>
                <button
                  type="button"
                  aria-label="오른쪽으로 기울이기"
                  onClick={() =>
                    updateSelectedSticker((s) => ({ ...s, rot: s.rot + 15 }))
                  }
                >
                  <RotateCw />
                </button>
                <button
                  type="button"
                  aria-label="좌우 반전"
                  onClick={() =>
                    updateSelectedSticker((s) => ({ ...s, flip: !s.flip }))
                  }
                >
                  <FlipHorizontal2 />
                </button>
                <button
                  type="button"
                  aria-label="선택 스티커 삭제"
                  onClick={removeSelectedSticker}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          )}
          {stickers.length > 0 && (
            <div className="sticker-footer">
              <small>붙인 스티커 {stickers.length}개 · 사진 위에서 드래그해 옮기세요</small>
              <button
                type="button"
                className="sticker-clear-all"
                onClick={() => {
                  setStickers([]);
                  setSelectedStickerId(null);
                }}
              >
                스티커 비우기
              </button>
            </div>
          )}
        </div>

        <div className="studio-row">
          <span className="studio-label">
            <Sparkles /> 마스킹 테이프
          </span>
          <div className="studio-pills">
            {tapes.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tape === t.id ? "selected" : ""}
                onClick={() => setTape(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tape !== "none" && (
            <div className="studio-pills sub">
              {TAPE_PLACES.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  className={tapePlace === pl.id ? "selected" : ""}
                  onClick={() => setTapePlace(pl.id)}
                >
                  {pl.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="studio-row">
          <span className="studio-label">마커 펜 그리기</span>
          <div className="studio-pen-bar">
            <div className="pen-colors">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label + " 펜"}
                  className={"pen-dot" + (penColor === c.color ? " active" : "")}
                  style={{ background: c.color }}
                  onClick={() => setPenColor(c.color)}
                />
              ))}
            </div>
            <div className="pen-actions">
              {PEN_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={penSize === s.size ? "selected" : ""}
                  onClick={() => setPenSize(s.size)}
                >
                  {s.label}
                </button>
              ))}
              <button
                type="button"
                aria-label="실행 취소"
                disabled={!strokes.length}
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              >
                <Undo2 />
              </button>
              <button
                type="button"
                aria-label="그린 그림 모두 지우기"
                disabled={!strokes.length}
                onClick={() => setStrokes([])}
              >
                <Trash2 />
              </button>
            </div>
          </div>
        </div>

        <div className="studio-row">
          <span className="studio-label">배경색</span>
          <div className="studio-pills">
            {backgrounds.map((b) => (
              <button
                key={b.id}
                type="button"
                className={bg === b.id ? "selected" : ""}
                onClick={() => setBg(b.id)}
              >
                <i className="bg-swatch" style={{ background: b.color }} />
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="studio-share-box">
        <button
          type="button"
          className="primary studio-share-main"
          disabled={busy}
          onClick={shareNative}
        >
          <Share2 />
          사진으로 바로 공유 (카톡 · 인스타 등)
        </button>
        <div className="studio-share-grid">
          <button type="button" disabled={busy} onClick={copyImage}>
            <Copy />
            사진 복사
          </button>
          <button type="button" disabled={busy} onClick={downloadImage}>
            <Download />
            PNG 저장
          </button>
          {kakaoKey && (
            <button
              type="button"
              className="studio-kakao-chip"
              disabled={busy}
              onClick={shareKakao}
            >
              <MessageCircle />
              카톡 카드
            </button>
          )}
          <button type="button" onClick={copyLink}>
            <Link2 />
            링크 복사
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`}
            target="_blank"
            rel="noreferrer"
          >
            X 공유 ↗
          </a>
          <a
            href={`https://band.us/plugin/share?body=${shareText}%0A${encodedUrl}&route=${encodedUrl}`}
            target="_blank"
            rel="noreferrer"
          >
            밴드 공유 ↗
          </a>
        </div>
      </div>
    </div>
  );
}
