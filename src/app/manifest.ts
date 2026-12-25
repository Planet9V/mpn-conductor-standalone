import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MPN Conservatory — Powered by Eigenia",
    short_name: "MPN·Eigenia",
    description:
      "McKenney-Lacan dramatic orchestration studio, psychometric score engraver, and multi-voice synthesis workstation — Powered by Eigenia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0A0B0E",
    theme_color: "#0A0B0E",
    categories: ["music", "entertainment", "education", "productivity"],
    icons: [
      {
        src: "/pwa-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
