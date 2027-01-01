import React from "react";

const palettes = [
  // 하늘, 지평선, 나무, 목도리
  ["#5fa9bd", "#e3f3f1", "#2c6f6c", "#f66e4b"],
  ["#8d8fc4", "#f3dfe6", "#4d4f86", "#8060d9"],
  ["#4f9f9b", "#e6f4e6", "#1f5a4a", "#ee546a"],
  ["#e58e7c", "#ffe9cf", "#8c4a5c", "#39487b"],
  ["#2f6483", "#f7d9b5", "#1d4459", "#ffb933"],
  ["#7fb6cd", "#eef6f4", "#39788c", "#0bb7be"],
];

// 눈을 얹은 둥근 전나무. 밑동이 (0, 0)에 놓입니다.
export function Fir({ x, y, s = 1, fill }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 4V-14H5V4Z" fill="#5d4440" />
      <path
        d="M0 -150Q-12 -118 -32 -98Q-26 -94 -19 -95Q-30 -68 -50 -52Q-42 -47 -31 -48Q-42 -24 -62 -8Q0 10 62 -8Q42 -24 31 -48Q42 -47 50 -52Q30 -68 19 -95Q26 -94 32 -98Q12 -118 0 -150Z"
        fill={fill}
      />
      <path
        d="M0 -150Q-12 -118 -32 -98Q-20 -101 -12 -108Q-4 -100 4 -108Q14 -99 32 -98Q12 -118 0 -150ZM-21 -89Q-32 -66 -50 -52Q-34 -54 -24 -64Q-12 -52 0 -63Q13 -52 24 -64Q34 -54 50 -52Q32 -66 21 -89Q11 -80 0 -87Q-11 -80 -21 -89Z"
        fill="#fff"
      />
    </g>
  );
}

// 480×320 화면의 가운데(240)에 서 있는 눈사람. 발밑은 y=290입니다.
export function Snowman({ i = 0, id = "b" + i }) {
  const [, , tree, red] = palettes[i];
  return (
    <g>
      <defs>
        <radialGradient id={id} cx=".35" cy=".3" r=".7">
          <stop stopColor="white" />
          <stop offset=".7" stopColor="#f8fcff" />
          <stop offset="1" stopColor="#c4def0" />
        </radialGradient>
      </defs>
      <path
        d="M183 214L118 159M128 169V143M300 211L362 149M345 166L374 165"
        stroke="#65443f"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <ellipse cx="240" cy="223" rx="83" ry="71" fill={`url(#${id})`} />
      <g transform={"rotate(" + (i % 2 ? 9 : -7) + " 240 140)"}>
        <circle cx="240" cy="119" r="61" fill={`url(#${id})`} />
        {[213, 267].map((x) => (
          <g key={x}>
            <circle cx={x} cy="117" r="6" fill="#213049" />
            <ellipse cx={x} cy="133" rx="11" ry="6" fill="#ffadab" />
          </g>
        ))}
        <path
          d="M230 143Q240 152 250 143"
          fill="none"
          stroke="#23344a"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M238 119L260 129L236 131Q229 125 238 119" fill="#ff922d" />
        {i === 0 ? (
          <>
            <ellipse cx="240" cy="47" rx="26" ry="20" fill="#ff9823" />
            <path d="M240 29Q246 8 268 18Q262 33 240 29" fill="#318854" />
          </>
        ) : (
          <>
            <path d="M181 93Q185 32 240 30T300 93Z" fill={red} />
            <circle cx="240" cy="29" r="17" fill="white" />
            <rect x="175" y="73" width="130" height="23" rx="11" fill={red} />
          </>
        )}
      </g>
      <path
        d="M191 166Q240 188 289 166M276 175L293 229"
        stroke={red}
        strokeWidth="23"
        strokeLinecap="round"
        fill="none"
      />
      {[211, 242].map((y) => (
        <circle key={y} cx="236" cy={y} r="7" fill={tree} />
      ))}
    </g>
  );
}

export default function Art({ i = 0 }) {
  const [sky, horizon, tree] = palettes[i];
  return (
    <svg
      viewBox="0 0 480 320"
      width="100%"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="예시 눈사람 일러스트"
    >
      <defs>
        <linearGradient id={"s" + i} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".72" stopColor={horizon} />
        </linearGradient>
      </defs>
      <rect width="480" height="320" fill={"url(#s" + i + ")"} />
      <circle cx={i % 2 ? 148 : 384} cy="72" r="30" fill="#fff6d3" />
      <path
        d="M0 190Q60 120 108 128Q150 136 190 176Q262 112 330 116Q400 122 480 186V320H0"
        fill={tree}
        opacity=".22"
      />
      <path d="M0 226Q90 190 210 214T480 200V320H0" fill={tree} opacity=".3" />
      {[22, 84, 138, 346, 404, 462].map((x, j) => (
        <Fir
          key={x}
          x={x}
          y={236 + ((j * 7) % 9)}
          s={0.5 + (((j + i) * 37) % 50) / 100}
          fill={tree}
        />
      ))}
      <path d="M-10 246Q110 222 236 246T490 238V330H-10" fill="#f6fbfb" />
      <ellipse
        cx={i % 2 ? 266 : 228}
        cy="289"
        rx="112"
        ry="13"
        fill="#cfe3ea"
      />
      <g transform={"translate(" + (i % 2 ? 26 : -12) + " 0)"}>
        <Snowman i={i} />
      </g>
      {Array.from({ length: 26 }, (_, n) => (
        <circle
          key={n}
          cx={(n * 137) % 480}
          cy={(n * n * 31) % 230}
          r={(n % 3) + 1}
          fill="white"
          opacity=".8"
        />
      ))}
    </svg>
  );
}
