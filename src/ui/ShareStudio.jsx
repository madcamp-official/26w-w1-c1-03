import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Share2,
  Copy,
  Check,
  Download,
  Undo2,
  Trash2,
  ArrowLeft,
  Pencil,
  Sparkles,
  Sticker,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  ZoomIn,
  ZoomOut,
  Mail,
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
  const [shareSheet, setShareSheet] = useState(null);
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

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
      const handFont =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--font-gaegu")
          .trim() || '"Gaegu", "Pretendard Variable", cursive, sans-serif';

      ctx.fillStyle = "#1b1a1c";
      ctx.font = `700 44px ${handFont}, "Pretendard Variable", cursive, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(p.name, cx, chinTop + (introText ? 58 : 74), CARD.w - 64);

      if (introText) {
        ctx.fillStyle = "#4b443d";
        ctx.font = `700 29px ${handFont}, "Pretendard Variable", cursive, sans-serif`;
        ctx.fillText(introText, cx, chinTop + 108, CARD.w - 68);
      }

      ctx.fillStyle = "#837b71";
      ctx.font = `700 21px ${handFont}, "Pretendard Variable", cursive, sans-serif`;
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
    if (!shareSheet) render(false);
  }, [render, shareSheet]);

  // 폰트 로드 완료 시 한 번 더 선명하게 렌더
  useEffect(() => {
    if (!shareSheet) {
      document.fonts?.ready.then(() => render(false)).catch(() => {});
    }
  }, [render, shareSheet]);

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

  async function openShareSheet() {
    setBusy(true);
    try {
      render(true);
      const canvas = canvasRef.current;
      const previewUrl = canvas.toDataURL("image/jpeg", 0.88);
      const blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png"),
      );
      render(false);
      if (!blob) throw new Error("폴라로이드 이미지를 만들지 못했어요.");

      let url = postUrl(p.id);
      let imageUrl = "";
      try {
        const res = await fetch("/api/shares", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            postId: p.id,
            image: previewUrl,
            memo: memo.trim(),
          }),
        });
        if (res.ok) {
          const saved = await res.json();
          if (saved?.url) url = saved.url;
          if (saved?.imageUrl) imageUrl = saved.imageUrl;
        }
      } catch {
        // 오프라인/일시 오류 시 기본 게시물 링크로 폴백
      }

      setCopied(false);
      setShareSheet({ url, imageUrl, previewUrl, blob });
    } catch (e) {
      toast(e?.message || "공유 카드를 만들지 못했어요.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function shareKakao(sheet) {
    setBusy(true);
    try {
      const Kakao = await loadKakaoSdk(kakaoKey);
      const shareUrl = sheet.url;
      let imageUrl = sheet.imageUrl;
      try {
        const file = new File([sheet.blob], `${filePrefix}-${p.id}.png`, {
          type: "image/png",
        });
        const uploaded = await Kakao.Share.uploadImage({ file: [file] });
        if (uploaded?.infos?.original?.url) {
          imageUrl = uploaded.infos.original.url;
        }
      } catch {
        // 서버 URL 폴백 사용
      }
      if (!imageUrl) {
        throw new Error("카카오 공유 이미지를 준비하지 못했어요.");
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
        e?.message || "카카오톡을 열지 못했어요. 링크 복사를 이용해 주세요.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function shareImageToApp(sheet, app) {
    setBusy(true);
    try {
      const file = new File([sheet.blob], `${filePrefix}-${p.id}.png`, {
        type: "image/png",
      });

      // 1. OS 이미지 직접 공유 지원 시 (모바일 iOS·Android, Edge/Safari 등): 순수 폴라로이드 이미지 파일로 바로 공유!
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }

      // 2. 파일 공유 미지원 환경 (일부 데스크톱 브라우저 등)
      if (app === "kakao" && kakaoKey) {
        await shareKakao(sheet);
        return;
      }

      // 클립보드 이미지 복사 + PNG 저장 후 해당 앱으로 이동
      let copiedImg = false;
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": sheet.blob }),
          ]);
          copiedImg = true;
        } catch {
          // 클립보드 실패 시 PNG 다운로드로 폴백
        }
      }
      if (!copiedImg) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(sheet.blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }

      const appMeta = {
        instagram: ["인스타그램", "https://www.instagram.com/"],
        facebook: [
          "Facebook",
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(sheet.url)}`,
        ],
        whatsapp: [
          "WhatsApp",
          `https://wa.me/?text=${encodeURIComponent(sheet.url)}`,
        ],
        x: [
          "X",
          `https://twitter.com/intent/tweet?url=${encodeURIComponent(sheet.url)}`,
        ],
        band: [
          "밴드",
          `https://band.us/plugin/share?body=${encodeURIComponent(sheet.url)}&route=${encodeURIComponent(sheet.url)}`,
        ],
        mail: [
          "이메일",
          `mailto:?subject=${encodeURIComponent(`${p.name} · ${appName}`)}&body=${encodeURIComponent(sheet.url)}`,
        ],
      }[app];

      if (appMeta) {
        const [label, href] = appMeta;
        if (app === "mail") location.href = href;
        else window.open(href, "_blank", "noopener,noreferrer");
        toast(
          copiedImg
            ? `폴라로이드 이미지를 복사했어요! ${label}에 바로 붙여넣어 공유하세요.`
            : `폴라로이드 이미지를 저장했어요! ${label}에 사진을 첨부해 공유하세요.`,
          "ok",
        );
      } else {
        toast(
          copiedImg
            ? "폴라로이드 이미지를 복사했어요! 원하는 앱에 바로 붙여넣으세요."
            : "폴라로이드 이미지를 저장했어요! 원하는 앱에 사진을 올려보세요.",
          "ok",
        );
      }
    } catch (e) {
      if (e?.name !== "AbortError") {
        toast("이미지 공유를 완료하지 못했어요. PNG 저장을 이용해 주세요.", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  async function copyShareLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("공유 링크를 복사했어요!", "ok");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.querySelector(".share-url-input");
      el?.select?.();
      toast("링크를 길게 눌러 복사해 주세요.");
    }
  }

  async function downloadImage(existingBlob = null) {
    setBusy(true);
    try {
      const blob = existingBlob || (await toBlob());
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

  const selectedSticker = stickers.find((st) => st.id === selectedStickerId);

  if (shareSheet) {
    const shareTitle = `${p.name} · ${appName}`;
    const shareDesc =
      memo.trim() ||
      `${p.area ? `${p.area}에서 만난 ` : ""}${say("눈사람")} '${p.name}'`;
    const hostLabel =
      typeof location !== "undefined" ? location.host : "snowlog.madcamp-kaist.org";

    return (
      <div className="share-studio share-sheet">
        <div className="studio-head">
          <button
            type="button"
            className="studio-back"
            onClick={() => setShareSheet(null)}
          >
            <ArrowLeft />
            다시 꾸미기
          </button>
          <h2>공유하기</h2>
        </div>

        <div className="sheet-preview-card">
          <div className="sheet-preview-media">
            <svg
              viewBox="0 0 760 960"
              role="img"
              aria-label={shareTitle + " 미리보기"}
            >
              <image
                href={shareSheet.previewUrl}
                x="0"
                y="0"
                width="760"
                height="960"
              />
            </svg>
          </div>
          <div className="sheet-preview-meta">
            <strong>{shareTitle}</strong>
            <p>{shareDesc}</p>
            <span>{hostLabel}</span>
          </div>
        </div>

        <div className="sheet-link-pill">
          <input
            type="text"
            readOnly
            className="share-url-input"
            aria-label="공유 링크"
            value={shareSheet.url}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className={"sheet-copy-btn" + (copied ? " done" : "")}
            onClick={() => copyShareLink(shareSheet.url)}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "복사됨" : "링크 복사"}
          </button>
        </div>

        <div className="sheet-apps" role="group" aria-label="이미지로 공유할 앱 선택">
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "kakao")}
          >
            <span className="sheet-app-circle kakao" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 4C7.03 4 3 7.13 3 11c0 2.48 1.66 4.66 4.16 5.9l-.95 3.55c-.08.3.26.54.52.36l4.23-2.84c.34.02.69.03 1.04.03 4.97 0 9-3.13 9-7s-4.03-7-9-7Z" />
              </svg>
            </span>
            <span>카카오톡</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "instagram")}
          >
            <span className="sheet-app-circle insta-app" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span>인스타그램</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "facebook")}
          >
            <span className="sheet-app-circle fb" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.24-1.46 1.5-1.46h1.5V4.45c-.26-.03-1.15-.11-2.19-.11-2.17 0-3.66 1.32-3.66 3.75v2.41H8.2v3h2.45V21h2.85Z" />
              </svg>
            </span>
            <span>Facebook</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "whatsapp")}
          >
            <span className="sheet-app-circle wa" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.04 3.5A8.46 8.46 0 0 0 4.7 16.2L3.5 20.5l4.42-1.16A8.47 8.47 0 1 0 12.04 3.5Zm4.95 11.97c-.21.58-1.22 1.11-1.68 1.18-.44.07-.99.1-1.6-.1-.37-.12-.84-.27-1.45-.54-2.56-1.1-4.23-3.67-4.36-3.84-.13-.17-1.04-1.38-1.04-2.64 0-1.25.66-1.87.89-2.12.23-.26.51-.32.68-.32h.49c.16 0 .37-.06.58.44.21.51.72 1.77.79 1.9.06.13.1.28.02.45-.09.17-.13.28-.26.43-.13.15-.27.34-.38.45-.13.13-.26.27-.11.53.15.26.67 1.1 1.44 1.78.99.88 1.82 1.15 2.08 1.28.26.13.41.11.56-.07.15-.17.64-.75.81-1.01.17-.26.34-.22.58-.13.23.09 1.49.7 1.74.83.26.13.43.19.49.3.06.11.06.62-.15 1.2Z" />
              </svg>
            </span>
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "x")}
          >
            <span className="sheet-app-circle x" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
              </svg>
            </span>
            <span>X</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "band")}
          >
            <span className="sheet-app-circle band" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8.5 5h4.2c2.5 0 4.3 1.3 4.3 3.4 0 1.4-.8 2.5-2.1 2.9 1.6.4 2.6 1.6 2.6 3.3 0 2.4-1.9 3.9-4.7 3.9H8.5V5Zm4 5.5c1 0 1.7-.6 1.7-1.5s-.7-1.5-1.7-1.5h-1.4v3h1.4Zm.3 5.5c1.1 0 1.9-.6 1.9-1.7s-.8-1.7-1.9-1.7h-1.7V16h1.7Z" />
              </svg>
            </span>
            <span>밴드</span>
          </button>
          <button
            type="button"
            className="sheet-app-btn"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "mail")}
          >
            <span className="sheet-app-circle mail" aria-hidden="true">
              <Mail />
            </span>
            <span>이메일</span>
          </button>
          {canNativeShare && (
            <button
              type="button"
              className="sheet-app-btn"
              disabled={busy}
              onClick={() => shareImageToApp(shareSheet, "native")}
            >
              <span className="sheet-app-circle more" aria-hidden="true">
                <Share2 />
              </span>
              <span>다른 앱</span>
            </button>
          )}
        </div>

        <div className="sheet-footer-actions">
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => shareImageToApp(shareSheet, "native")}
          >
            <Share2 />
            이미지로 바로 공유
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => downloadImage(shareSheet.blob)}
          >
            <Download />
            PNG 저장
          </button>
        </div>
      </div>
    );
  }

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
          onClick={openShareSheet}
        >
          <Share2 />
          {busy ? "공유 링크 만드는 중…" : "공유하기 (링크 · 카톡 · SNS)"}
        </button>
        <div className="studio-share-sub">
          <button type="button" disabled={busy} onClick={() => downloadImage()}>
            <Download />
            PNG 저장
          </button>
        </div>
      </div>
    </div>
  );
}
