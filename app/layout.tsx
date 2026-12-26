import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { SpeicherProvider } from "@/lib/speicher";
import GeburtstagsWaechter from "@/components/GeburtstagsWaechter";
import Kopfzeile from "@/components/Kopfzeile";
import ServiceWorkerRegistrierung from "@/components/ServiceWorkerRegistrierung";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nachwuchscoach – Übungen & Trainings",
  description: "Übungen sammeln, Trainings planen und Anwesenheit, Mitglieder und Warteliste führen.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Nachwuchscoach", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fbf6ee",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={nunito.variable}>
      <body className="min-h-screen antialiased">
        <SpeicherProvider>
          <Kopfzeile />
          <GeburtstagsWaechter />
          <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-8">{children}</main>
        </SpeicherProvider>
        <ServiceWorkerRegistrierung />
      </body>
    </html>
  );
}
