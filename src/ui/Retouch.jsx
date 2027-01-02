import { useEffect, useRef, useState } from "react";
import { Brush, Undo2 } from "lucide-react";
import { toCanvas } from "./retouch.js";
import { say } from "./season";

export function EraseToggle({ on, disabled, change }) {
  return (
    <div className="erase-option">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby="erase-note"
        className={"art-toggle" + (on ? " on" : "")}
        disabled={disabled}
        onClick={() => change(!on)}
      >
        사진에서 사람 지우기
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
        <span className="switch-state" aria-hidden="true">
          {on ? "ON" : "OFF"}
        </span>
      </button>
      <small id="erase-note">
        {on
          ? "사람과 그 그림자를 지운 사진으로 확인하고 저장해요. 지우는 일은 이 기기 안에서만 해요. 처음 한 번은 약 70MB를 내려받으니 와이파이를 추천해요."
          : say(
              "사람이 함께 찍혔다면 켜 주세요. 사람을 눈사람으로 잘못 읽는 일을 줄여요.",
            )}
      </small>
    </div>
  );
}

/** 자동으로 잘못 고른 곳을 손가락으로 칠해 고칩니다. photo는 보정 전 사진입니다. */
export function MaskBrush({ photo, mask, apply, cancel }) {
  const view = useRef(null);
  const work = useRef(null);
  const last = useRef(null);
  const rafRef = useRef(0);
  const [erase, setErase] = useState(true);
  const [size, setSize] = useState(6);
  const [ready, setReady] = useState(false);

  function draw() {
    if (!work.current || !view.current) return;
    const { image, paint } = work.current,
      g = view.current.getContext("2d");
    g.globalAlpha = 1;
    g.drawImage(image, 0, 0);
    g.globalAlpha = 0.55;
    g.drawImage(paint, 0, 0);
  }

  useEffect(() => {
    let live = true;
    toCanvas(photo).then((image) => {
      if (!live) return;
      const { width: w, height: h } = image;
      const paint = document.createElement("canvas");
      paint.width = w;
      paint.height = h;
      const g = paint.getContext("2d", { willReadFrequently: true });
      const red = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++)
        if (mask?.[i]) red.data.set([232, 60, 60, 255], i * 4);
      g.putImageData(red, 0, 0);
      work.current = { image, paint };
      view.current.width = w;
      view.current.height = h;
      draw();
      setReady(true);
    });
    return () => {
      live = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [photo, mask]);

  function scheduleDraw() {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      draw();
    });
  }
  function stroke(e) {
    if (!work.current || !last.current) return;
    const box = view.current.getBoundingClientRect(),
      { width: w, height: h } = view.current;
    const at = [
      ((e.clientX - box.left) * w) / box.width,
      ((e.clientY - box.top) * h) / box.height,
    ];
    const g = work.current.paint.getContext("2d");
    g.globalCompositeOperation = erase ? "source-over" : "destination-out";
    g.strokeStyle = "rgb(232, 60, 60)";
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = (Math.max(w, h) * size) / 100;
    g.beginPath();
    g.moveTo(...(last.current === true ? at : last.current));
    g.lineTo(...at);
    g.stroke();
    last.current = at;
    scheduleDraw();
  }
  function done() {
    const { paint } = work.current,
      { data } = paint
        .getContext("2d")
        .getImageData(0, 0, paint.width, paint.height);
    const next = new Uint8Array(data.length / 4);
    for (let i = 0; i < next.length; i++) next[i] = data[i * 4 + 3] > 127;
    apply(next);
  }
  return (
    <div className="mask-brush">
      <p>
        {say("빨간 곳이 지워져요. 눈사람까지 빨갛다면 되살리기로 칠해 주세요.")}
      </p>
      <canvas
        ref={view}
        role="img"
        aria-label="지울 곳을 칠하는 사진"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = true;
          stroke(e);
        }}
        onPointerMove={stroke}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
      />
      <div className="choice-group two" role="group" aria-label="붓 종류">
        {[
          [true, "지울 곳 칠하기", Brush],
          [false, "되살리기", Undo2],
        ].map(([value, label, Icon]) => (
          <button
            key={label}
            type="button"
            aria-pressed={erase === value}
            className={erase === value ? "selected" : ""}
            onClick={() => setErase(value)}
          >
            <Icon aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <label>
        붓 크기
        <input
          type="range"
          min="2"
          max="16"
          value={size}
          onChange={(e) => setSize(+e.target.value)}
        />
      </label>
      <div className="pair">
        <button type="button" onClick={cancel}>
          취소
        </button>
        <button
          type="button"
          className="primary"
          disabled={!ready}
          onClick={done}
        >
          이대로 지우기
        </button>
      </div>
    </div>
  );
}
