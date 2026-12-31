// Read each list in order. A post can occupy only one slot, even if it
// ranks first in both lists. Slice after mixing to keep page boundaries stable.
export function mix(rows, located, offset = 0, size = 24) {
  const local = rows
    .filter((p) => p.eligible !== false && (!located || p.km <= 10))
    .sort((a, b) => a.local_rank - b.local_rank);
  const popular = [...rows].sort((a, b) => a.pop_rank - b.pop_rank);
  const seen = new Set(),
    result = [];
  let i = 0,
    j = 0;
  while (
    result.length < offset + size &&
    (i < local.length || j < popular.length)
  ) {
    while (i < local.length && seen.has(local[i].id)) i++;
    if (i < local.length) {
      const p = local[i++];
      seen.add(p.id);
      result.push({ ...p, reason: located ? "주변" : "최신" });
    }
    while (j < popular.length && seen.has(popular[j].id)) j++;
    if (j < popular.length) {
      const p = popular[j++];
      seen.add(p.id);
      result.push({ ...p, reason: "인기" });
    }
  }
  return result.slice(offset, offset + size);
}
