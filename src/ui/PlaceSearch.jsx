import React, { useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";

/**
 * 지도에서 위치를 고를 때 장소명·주소(예: 강남역, 카이스트, 해운대)로 빠르게 이동하는 검색창.
 * <form> 내부에서도 안전하게 동작하도록 button type="button"과 Enter 가로채기를 사용합니다.
 */
export default function PlaceSearch({
  onPick,
  placeholder = "장소·주소 검색 (예: 강남역, 카이스트, 해운대)",
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);
  const seqRef = useRef(0);

  async function runSearch() {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setEmpty(false);
      return;
    }
    const seq = ++seqRef.current;
    setBusy(true);
    setEmpty(false);
    try {
      const r = await fetch("/api/places?" + new URLSearchParams({ q }));
      const data = r.ok ? await r.json() : [];
      if (seqRef.current !== seq) return;
      const list = Array.isArray(data) ? data : [];
      setResults(list);
      setEmpty(list.length === 0);
    } catch {
      if (seqRef.current === seq) {
        setResults([]);
        setEmpty(true);
      }
    } finally {
      if (seqRef.current === seq) setBusy(false);
    }
  }

  function pick(item) {
    setResults([]);
    setEmpty(false);
    setQuery(item.name);
    onPick?.(item);
  }

  return (
    <div className="place-search">
      <div className="place-search-row">
        <div className="place-search-field">
          <Search aria-hidden="true" />
          <input
            type="text"
            value={query}
            maxLength={60}
            placeholder={placeholder}
            aria-label="지도 장소 검색"
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value.trim()) {
                setResults([]);
                setEmpty(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                runSearch();
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="place-search-clear"
              aria-label="검색어 지우기"
              onClick={() => {
                setQuery("");
                setResults([]);
                setEmpty(false);
              }}
            >
              <X />
            </button>
          )}
        </div>
        <button
          type="button"
          className="secondary place-search-btn"
          disabled={busy || query.trim().length < 2}
          onClick={runSearch}
        >
          {busy ? "찾는 중…" : "검색"}
        </button>
      </div>
      {results.length > 0 && (
        <ul className="place-search-list" role="listbox" aria-label="장소 검색 결과">
          {results.map((item, idx) => (
            <li key={`${item.lat}-${item.lng}-${idx}`}>
              <button
                type="button"
                className="place-search-item"
                onClick={() => pick(item)}
              >
                <MapPin aria-hidden="true" />
                <span>
                  <strong>{item.name}</strong>
                  {item.address && <small>{item.address}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {empty && (
        <p className="place-search-empty" role="status">
          ‘{query.trim()}’에 해당하는 장소를 찾지 못했어요. 시·구·역 이름으로 다시
          검색해 보세요.
        </p>
      )}
    </div>
  );
}
