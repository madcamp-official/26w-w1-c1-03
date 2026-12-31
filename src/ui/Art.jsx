import React from "react";
export default function Art({ i = 0 }) {
  const [sky, tree, red] = [
    ["#8cc8ee", "#417fa0", "#f66e4b"],
    ["#c7b9ef", "#675993", "#8060d9"],
    ["#8fcfc8", "#247673", "#ee546a"],
    ["#ffb7a7", "#b55f7d", "#39487b"],
    ["#8ca7e8", "#3c5c9f", "#ffb933"],
    ["#abcaeb", "#4e87ad", "#0bb7be"],
  ][i];
  return (
    <svg
      viewBox="0 0 480 320"
      width="100%"
      role="img"
      aria-label="예시 눈사람 일러스트"
    >
      <defs>
        <linearGradient id={"s" + i} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <radialGradient id={"b" + i} cx=".35" cy=".3" r=".7">
          <stop stopColor="white" />
          <stop offset=".7" stopColor="#f8fcff" />
          <stop offset="1" stopColor="#c4def6" />
        </radialGradient>
      </defs>
      <rect width="480" height="320" fill={"url(#s" + i + ")"} />
      <circle cx={i % 2 ? 94 : 384} cy="76" r="37" fill="#fffbdf" />
      <path
        d="M0 178L100 97L186 164L326 100L480 175V320H0"
        fill={tree}
        opacity=".24"
      />
      {[18, 70, 130, 330, 399, 470].map((x, j) => (
        <g
          key={x}
          transform={
            "translate(" +
            x +
            " 246) scale(" +
            (0.5 + (((j + i) * 37) % 75) / 100) +
            ")"
          }
        >
          <path
            d="M0 -155L-36 -94H-22L-51 -48H-32L-62 0H62L32 -48H51L22 -94H36Z"
            fill={tree}
          />
          <path
            d="M0 -155L-36 -94L0 -108L36 -94ZM-22 -94L-51 -48L0 -66L51 -48L22 -94L0 -81Z"
            fill="#fff"
            opacity=".88"
          />
        </g>
      ))}
      <path d="M0 220Q76 201 213 232T480 210V320H0" fill="#f0f9ff" />
      <ellipse cx="239" cy="287" rx="123" ry="15" fill="#cee5f7" />
      <g transform={"translate(" + (i % 2 ? 26 : -12) + " 0)"}>
        <path
          d="M183 214L118 159M128 169V143M300 211L362 149M345 166L374 165"
          stroke="#65443f"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <ellipse cx="240" cy="223" rx="83" ry="71" fill={"url(#b" + i + ")"} />
        <g transform={"rotate(" + (i % 2 ? 9 : -7) + " 240 140)"}>
          <circle cx="240" cy="119" r="61" fill={"url(#b" + i + ")"} />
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
      {Array.from({ length: 46 }, (_, n) => (
        <circle
          key={n}
          cx={(n * 137) % 480}
          cy={(n * n * 31) % 304}
          r={(n % 4) + 1}
          fill="white"
          opacity=".8"
        />
      ))}
    </svg>
  );
}
