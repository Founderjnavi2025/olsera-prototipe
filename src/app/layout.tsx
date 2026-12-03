import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulsaGratis — Agen Pulsa Murah & Distributor Produk Digital",
  description: "Daftar agen pulsa murah online. Distributor pulsa all operator, paket data, token PLN, dan voucher game dengan pembayaran QRIS.",
  applicationName: "PulsaGratis",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/pulsagratis-icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#126b50",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
