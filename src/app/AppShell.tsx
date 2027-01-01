"use client";
import dynamic from "next/dynamic";

function BootSkeleton() {
  return (
    <div className="app-boot" aria-busy="true" aria-label="화면을 불러오는 중">
      <div className="boot-bar" />
      <div className="boot-shell">
        <div className="boot-hero" />
        <div className="boot-grid">
          <div className="boot-card" />
          <div className="boot-card" />
          <div className="boot-card" />
        </div>
      </div>
    </div>
  );
}

const App = dynamic(() => import("../ui/main"), {
  ssr: false,
  loading: () => <BootSkeleton />,
});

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
