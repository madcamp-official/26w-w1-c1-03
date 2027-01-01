import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Snowlog · Sandlog",
    short_name: "Snowlog",
    description:
      "우리 동네 눈사람과 바닷가 모래성을 기록하고 공유하는 계절 지도",
    start_url: "/",
    display: "standalone",
    background_color: "#fffbf2",
    theme_color: "#fffbf2",
    lang: "ko",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
