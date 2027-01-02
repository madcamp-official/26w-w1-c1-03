import { useEffect, useRef } from "react";

// One continuous viewport, independent of the tile grid and camera motion.
export default function Snowfall() {
  const layer = useRef(null);
  useEffect(() => {
    const node = layer.current;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const resize = new ResizeObserver(() => {
      const w = node.clientWidth,
        h = node.clientHeight;
      if (!w || !h) return;
      const cap = w <= 700 ? 32 : 70;
      const total = Math.min(cap, Math.ceil((w * h) / 9000));
      const flakes = Array.from({ length: total }, () => {
        const el = document.createElement("i");
        const depth = Math.random(),
          speed = 10 + depth * 17,
          seconds = (h + 40) / speed;
        const crystal = Math.random() < 0.09;
        el.textContent = crystal ? "❄" : "";
        el.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--radius:${1.4 + depth * 3}px;--fall:${h + 40}px;--sway:${Math.random() * 46 - 23}px;--opacity:${0.38 + depth * 0.51};animation-duration:${seconds}s;animation-delay:-${Math.random() * seconds}s`;
        return el;
      });
      node.replaceChildren(...flakes);
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, []);
  return <div className="snowfall" ref={layer} aria-hidden="true" />;
}
