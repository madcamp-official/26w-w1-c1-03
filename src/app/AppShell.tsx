"use client";
import dynamic from "next/dynamic";

const App = dynamic(() => import("../ui/main"), { ssr: false });

export default function AppShell({ initialId = null }: { initialId?: number | null }) {
  return <App initialId={initialId} />;
}
