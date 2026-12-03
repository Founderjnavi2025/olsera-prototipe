import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "PulsaGratis — Agen Pulsa Murah & Distributor Produk Digital",
    short_name: "PulsaGratis",
    description: "Distributor pulsa, paket data, token listrik, dan voucher digital.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7F9F8",
    theme_color: "#126b50",
    orientation: "portrait",
    categories: ["shopping", "finance", "utilities"],
    icons: [
      {
        src: "/pulsagratis-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
