import type { Metadata, Viewport } from "next";
import "./globals.css";
import PWARegister from "./pwa-register";

export const metadata: Metadata = {
  title: "Oslera — Medical Learning",
  description: "Learn smarter with science-backed medical flashcards.",
  applicationName: "Oslera",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/oslera-icon.svg",
    apple: "/oslera-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Oslera",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#183B32",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}<PWARegister /></body>
    </html>
  );
}
