import React, { useEffect, useState } from "react";
import { say } from "./season";

const listeners = new Set();
let seq = 0;

export function toast(message, kind = "info") {
  const text =
    typeof message === "string"
      ? message
      : message?.message || "오류가 발생했어요.";
  if (!text) return;
  const item = { id: ++seq, text, kind };
  listeners.forEach((fn) => fn(item));
}

export function ToastHost() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const timers = new Map();
    const push = (item) => {
      setItems((prev) => [...prev.slice(-2), item]);
      const t = setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        timers.delete(item.id);
      }, 3400);
      timers.set(item.id, t);
    };
    listeners.add(push);
    return () => {
      listeners.delete(push);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);
  if (!items.length) return null;
  return (
    <div className="toast-host" aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={"toast " + item.kind}
          onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
        >
          {say(item.text)}
        </button>
      ))}
    </div>
  );
}
