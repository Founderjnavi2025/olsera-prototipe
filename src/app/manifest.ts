import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Oslera — Medical Learning",
    short_name: "Oslera",
    description: "Learn smarter with science-backed medical flashcards.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5F3EA",
    theme_color: "#183B32",
    orientation: "portrait",
    categories: ["education", "medical"],
    icons: [
      {
        src: "/oslera-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };
}
