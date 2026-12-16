import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";

const appName = process.env.NEXT_PUBLIC_APP_NAME || "RiveraBus";

export const metadata: Metadata = {
  title: `${appName} — Transporte Público de Rivera, Uruguay`,
  description:
    "Mapa en vivo y horarios offline de ómnibus urbanos, fronterizos, rurales (Interior Profundo) e interdepartamentales de Rivera, Uruguay.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: appName,
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0d9488",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased bg-slate-50 text-slate-900">
        <ServiceWorkerRegistrar />
        {children}
      </body>
    </html>
  );
}
