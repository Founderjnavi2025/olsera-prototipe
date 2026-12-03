import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oslera — Digital Distributor",
  description: "Platform distributor pulsa, paket data, token listrik, dan voucher digital.",
  applicationName: "Oslera",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/oslera-icon.svg" },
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
