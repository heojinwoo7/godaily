import type { MetadataRoute } from "next";

// 아이폰 홈 화면에 추가하면 주소창 없이 앱처럼 열린다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Godaily",
    short_name: "Godaily",
    description: "나만의 일기",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#fafaf9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
