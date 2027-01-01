"use client";
import dynamic from "next/dynamic";

const App = dynamic(() => import("../ui/main"), { ssr: false });

type Season = "winter" | "summer";

export default function AppShell({
  initialId = null,
  initialSeason = null,
}: {
  initialId?: number | null;
  initialSeason?: Season | null;
}) {
  return <App initialId={initialId} initialSeason={initialSeason} />;
}
