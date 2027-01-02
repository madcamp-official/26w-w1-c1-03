import React, { useEffect, useRef, useState } from "react";
import { NOSES } from "../lib/noses.mjs";
import { Character, characterUrl } from "./Art";
import { summer } from "./season";

const SUMMER_NOSES = NOSES.map(([id]) => id).filter((id) => id !== "none");
const ALL_MOODS = ["hello", "joy", "love", "shock", "sulk", "blank"];

const CAST = {
  winter: [
    {
      id: "left",
      base: "hello",
      moods: ["joy", "shock", "sulk", "love", "hello"],
      x: 118,
      y: 240,
      size: 202,
      hitW: 116,
      hitH: 158,
      anim: "hero-boing",
      label: "왼쪽 눈사람 인사하기",
      lines: [
        "안녕! 귤 떨어질라~",
        "간지러워 히히!",
        "으앗, 차가워!",
        "눈싸움할래?",
        "나도 사진 찍어줘!",
      ],
    },
    {
      id: "right",
      base: "love",
      moods: ["joy", "shock", "sulk", "blank", "love"],
      x: 424,
      y: 240,
      size: 206,
      hitW: 116,
      hitH: 158,
      anim: "hero-sway",
      label: "오른쪽 눈사람 쓰다듬기",
      lines: [
        "하트 뿅뿅 ♥",
        "따뜻하면 안 되는데…",
        "내일도 놀러와!",
        "당근 코 어때?",
        "포근해… 아니 추워야 해!",
      ],
    },
    {
      id: "center",
      base: "joy",
      moods: ["love", "shock", "hello", "sulk", "joy"],
      x: 272,
      y: 248,
      size: 258,
      hitW: 136,
      hitH: 184,
      anim: "hero-jump",
      label: "가운데 눈사람 점프시키기",
      lines: [
        "폴짝폴짝! 안 녹을래!",
        "우리 동네 1등 눈사람!",
        "신난다~ 눈 더 와라!",
        "로고 누르면 바다 간대!",
        "오늘 날씨 딱 좋아!",
      ],
    },
  ],
  summer: [
    {
      id: "left",
      base: "hello",
      moods: ["joy", "shock", "sulk", "love", "hello"],
      x: 110,
      y: 244,
      size: 214,
      hitW: 118,
      hitH: 158,
      anim: "hero-boing",
      label: "왼쪽 모래성 인사하기",
      lines: [
        "안녕! 깃발 흔들흔들~",
        "모래 묻는다 히히!",
        "으앗, 파도 온다!",
        "조개 코 어때?",
        "나도 사진 찍어줘!",
      ],
    },
    {
      id: "right",
      base: "love",
      moods: ["joy", "shock", "sulk", "blank", "love"],
      x: 430,
      y: 244,
      size: 218,
      hitW: 118,
      hitH: 158,
      anim: "hero-sway",
      label: "오른쪽 모래성 쓰다듬기",
      lines: [
        "아이스바 최고 ♥",
        "바다 바람 시원해~",
        "밀물 전에 또 와!",
        "코 바꿔봤어 어때?",
        "여름 바다 좋다~",
      ],
    },
    {
      id: "center",
      base: "joy",
      moods: ["love", "shock", "hello", "sulk", "joy"],
      x: 270,
      y: 256,
      size: 262,
      hitW: 138,
      hitH: 184,
      anim: "hero-jump",
      label: "가운데 모래성 점프시키기",
      lines: [
        "첨벙첨벙! 철벽 모래성!",
        "파도야 잠깐만 비켜!",
        "튼튼하게 쌓았지~",
        "로고 누르면 눈마을 간대!",
        "코가 계속 바뀌지롱!",
      ],
    },
  ],
};

function Particle({ kind, x, y, dx, dy, color, delay }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const duration = 880;
    const start = performance.now() + delay;

    // 일부 브라우저·GPU에서 SVG <g> 내부 CSS 변수(@keyframes var(--dx)) 보간이
    // 무시되어 파티클이 고정되는 문제를 막기 위해 SVG transform/opacity 속성을 직접 갱신합니다.
    const tick = (now) => {
      if (now < start) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const raw = (now - start) / duration;
      const t = raw >= 1 ? 1 : raw;
      const ease = 1 - (1 - t) * (1 - t) * (1 - t);
      const curX = (dx * ease).toFixed(2);
      const curY = (dy * ease).toFixed(2);
      const curScale = (0.35 + 0.7 * ease).toFixed(3);
      const curRot = (24 * ease).toFixed(2);
      const curOpacity =
        t < 0.18 ? t / 0.18 : Math.max(0, 1 - (t - 0.18) / 0.82);

      el.setAttribute(
        "transform",
        `translate(${curX} ${curY}) scale(${curScale}) rotate(${curRot})`,
      );
      el.setAttribute("opacity", curOpacity.toFixed(3));

      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dx, dy, delay]);

  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <g
        ref={ref}
        className="hero-burst"
        opacity="0"
        transform="translate(0 0) scale(0.35) rotate(0)"
      >
        {kind === "heart" ? (
          <path
            d="M0 5 C-8 -1 -10 -8 -5 -10 C-2 -11 0 -8 0 -6 C0 -8 2 -11 5 -10 C10 -8 8 -1 0 5Z"
            fill={color}
            stroke="#1b1a1c"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ) : kind === "star" ? (
          <path
            d="M0 -9 L2.4 -2.6 L9 -2.2 L3.8 1.8 L5.6 8.4 L0 4.6 L-5.6 8.4 L-3.8 1.8 L-9 -2.2 L-2.4 -2.6 Z"
            fill={color}
            stroke="#1b1a1c"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        ) : kind === "drop" ? (
          <path
            d="M0 -9 C5 -2 7 3 0 8 C-7 3 -5 -2 0 -9Z"
            fill={color}
            stroke="#1b1a1c"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        ) : (
          <g stroke="#1b1a1c" strokeWidth="1.5" strokeLinecap="round">
            <circle r="6" fill={color} />
            <circle cx="-1.8" cy="-1.6" r="1.5" fill="#ffffff" stroke="none" />
          </g>
        )}
      </g>
    </g>
  );
}

// 손그림 3인방(겨울 눈사람 / 여름 모래성)이 눌러보면 반응하는 스티커 일러스트 무대
export default function Scene({ onSay }) {
  const isSummer = summer();
  const cast = isSummer ? CAST.summer : CAST.winter;
  const [moods, setMoods] = useState({});
  const [noses, setNoses] = useState({
    left: "pebble",
    center: "pebble",
    right: "pebble",
  });
  const [pulses, setPulses] = useState({});
  const [particles, setParticles] = useState([]);
  const [party, setParty] = useState(false);

  const countsRef = useRef({ left: 0, center: 0, right: 0 });
  const touchedRef = useRef(new Set());
  const timersRef = useRef({});
  const seqRef = useRef(0);
  const readyMoodsRef = useRef(new Set(["hello", "joy", "love"]));
  const preloadImgsRef = useRef([]);

  useEffect(() => {
    const timers = timersRef.current;
    const ready = readyMoodsRef.current;
    let alive = true;
    // 클릭 시 표정 SVG가 처음 로딩되며 잠깐 사라지지 않도록 마운트 시 미리 디코딩해 둡니다.
    preloadImgsRef.current = ALL_MOODS.map((name) => {
      const img = new Image();
      const markReady = () => {
        if (alive) ready.add(name);
      };
      img.onload = () => {
        if (img.decode) img.decode().then(markReady, markReady);
        else markReady();
      };
      img.src = characterUrl(name, false);
      if (img.complete) markReady();
      return img;
    });
    return () => {
      alive = false;
      preloadImgsRef.current = [];
      Object.values(timers).forEach(clearTimeout);
    };
  }, [isSummer]);

  function spawnBurst(cx, cy, extra = false) {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const winterKinds = [
      ["heart", "#ee6c6c"],
      ["star", "#ffe58a"],
      ["snow", "#ffffff"],
      ["snow", "#f9a03f"],
      ["star", "#d7efe4"],
    ];
    const summerKinds = [
      ["drop", "#7fdbe8"],
      ["star", "#ff7f6e"],
      ["heart", "#ff7f6e"],
      ["star", "#fbe6b0"],
      ["drop", "#ffffff"],
    ];
    const palette = isSummer ? summerKinds : winterKinds;
    const count = extra ? 9 : 5;
    const created = Array.from({ length: count }, (_, idx) => {
      const id = ++seqRef.current;
      const spread = extra ? 170 : 96;
      const dx = Math.round(((idx / (count - 1)) - 0.5) * spread + ((id % 3) - 1) * 10);
      const dy = -38 - ((idx * 17) % 34);
      const [kind, color] = palette[(id + idx) % palette.length];
      return {
        id,
        kind,
        color,
        x: cx + (extra ? (idx - 4) * 32 : 0),
        y: cy,
        dx,
        dy,
        delay: (idx % 3) * 45,
      };
    });
    setParticles((prev) => [...prev.slice(-14), ...created]);
    const ids = new Set(created.map((p) => p.id));
    const tKey = "p_" + seqRef.current;
    timersRef.current[tKey] = setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      delete timersRef.current[tKey];
    }, 1050);
  }

  function poke(member) {
    const n = (countsRef.current[member.id] =
      (countsRef.current[member.id] || 0) + 1);
    touchedRef.current.add(member.id);

    const rawMood = member.moods[(n - 1) % member.moods.length];
    const nextMood = readyMoodsRef.current.has(rawMood)
      ? rawMood
      : member.base;
    const talkId = ++seqRef.current;

    setMoods((prev) => ({ ...prev, [member.id]: nextMood }));
    setPulses((prev) => ({ ...prev, [member.id]: n }));

    if (isSummer) {
      const nextNose = SUMMER_NOSES[n % SUMMER_NOSES.length];
      setNoses((prev) => ({ ...prev, [member.id]: nextNose }));
    }

    // 애니메이션 종료 후 클래스만 정리해 hover 효과가 자연스럽게 이어지게 합니다.
    // (표정은 사용자가 다시 누를 때까지 유지되어 혼자 바뀌지 않습니다.)
    clearTimeout(timersRef.current["a_" + member.id]);
    timersRef.current["a_" + member.id] = setTimeout(() => {
      setPulses((prev) =>
        prev[member.id] === n ? { ...prev, [member.id]: 0 } : prev,
      );
    }, 660);

    // 3명 다 눌러보면 파티 이스터에그! (다른 캐릭터의 표정은 건드리지 않고 축하 연출만 표시)
    const triggerParty = touchedRef.current.size >= 3;
    if (triggerParty) {
      touchedRef.current.clear();
      setParty(true);
      spawnBurst(270, 118, true);
      onSay?.({
        id: talkId,
        from: "center",
        text: isSummer ? "와아! 모래성 파티! 🌊✨" : "와아! 눈사람 파티! ❄️✨",
        sub: isSummer
          ? "로고를 누르면 눈 오는 마을로 갈 수 있어!"
          : "로고를 누르면 여름 바다로 갈 수 있어!",
        party: true,
      });
      clearTimeout(timersRef.current.party);
      timersRef.current.party = setTimeout(() => {
        setParty(false);
      }, 2200);
    } else {
      spawnBurst(member.x, member.y - member.size * 0.56);
      const line = member.lines[(n - 1) % member.lines.length];
      onSay?.({
        id: talkId,
        from: member.id,
        text: line,
        party: false,
      });
    }
  }

  return (
    <svg
      className={"hero-stage" + (party ? " hero-party" : "")}
      viewBox="0 0 540 280"
      aria-label={
        isSummer
          ? "눌러볼 수 있는 모래성 친구들"
          : "눌러볼 수 있는 눈사람 친구들"
      }
    >
      {!isSummer && (
        <>
          <circle cx="72" cy="46" r="5" fill="#ffffff" opacity="0.9" />
          <circle cx="150" cy="30" r="3.5" fill="#ffffff" opacity="0.75" />
          <circle cx="268" cy="24" r="4.5" fill="#ffffff" opacity="0.85" />
          <circle cx="404" cy="38" r="5.5" fill="#ffffff" opacity="0.9" />
          <circle cx="478" cy="64" r="3.5" fill="#ffffff" opacity="0.8" />
          <circle cx="42" cy="112" r="3.5" fill="#ffffff" opacity="0.7" />
          <circle cx="502" cy="128" r="4" fill="#ffffff" opacity="0.75" />
          <path
            d="M-12 224 Q130 194 270 214 T552 206 V296 H-12 Z"
            fill="#fffbf2"
            stroke="#1b1a1c"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <ellipse cx="118" cy="238" rx="48" ry="8" fill="#1b1a1c" opacity="0.08" />
          <ellipse cx="272" cy="246" rx="64" ry="10" fill="#1b1a1c" opacity="0.1" />
          <ellipse cx="424" cy="238" rx="48" ry="8" fill="#1b1a1c" opacity="0.08" />
        </>
      )}

      {cast.map((m) => {
        const activePulse = pulses[m.id];
        const animClass = activePulse
          ? activePulse % 2 === 1
            ? m.anim
            : `${m.anim}-b`
          : "";
        const bodyCls = [
          "hero-pal-body",
          m.id === "center" && !activePulse ? "hop" : "",
          animClass,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <g
            key={m.id}
            className="hero-pal"
            role="button"
            tabIndex={0}
            aria-label={m.label}
            onClick={() => poke(m)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                poke(m);
              }
            }}
          >
            <g className={bodyCls} pointerEvents="none">
              <Character
                name={moods[m.id] || m.base}
                nose={isSummer ? noses[m.id] : undefined}
                x={m.x}
                y={m.y}
                size={m.size}
              />
            </g>
            <rect
              className="hero-hit"
              x={m.x - m.hitW / 2}
              y={m.y - m.hitH - 4}
              width={m.hitW}
              height={m.hitH}
              rx={m.hitW / 2}
              fill="transparent"
              pointerEvents="all"
            />
          </g>
        );
      })}

      {particles.map((pt) => (
        <Particle key={pt.id} {...pt} />
      ))}
    </svg>
  );
}
