"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Cloud, CloudOff, LayoutGrid, RefreshCw, Settings2, TriangleAlert, Users } from "lucide-react";
import { offeneGlueckwuensche } from "@/lib/geburtstage";
import { heuteIso } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";

const BEREICHE = [
  { href: "/", label: "Übungen", Icon: LayoutGrid, passt: (p: string) => p === "/" || p.startsWith("/uebung") },
  { href: "/trainings", label: "Trainings", Icon: CalendarDays, passt: (p: string) => p.startsWith("/training") },
  { href: "/kinder", label: "Kinder", Icon: Users, passt: (p: string) => p.startsWith("/kinder") },
  { href: "/einstellungen", label: "Einstellungen", Icon: Settings2, passt: (p: string) => p.startsWith("/einstellungen") },
];

export default function Kopfzeile() {
  const pfad = usePathname();
  const { bereit, daten } = useSpeicher();
  const geburtstage = bereit ? offeneGlueckwuensche(daten, heuteIso()) : 0;

  return (
    <>
      <header className="print-verbergen sticky top-0 z-30 border-b-2 border-linie bg-papier/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-lg font-black tracking-tight text-tinte">Nachwuchscoach</span>
          </Link>
          <div className="flex items-center gap-2">
            <nav className="hidden items-center gap-1 sm:flex">
              {BEREICHE.map(({ href, label, Icon, passt }) => {
                const aktiv = passt(pfad);
                return (
                  <Link
                    key={href}
                    href={href}
                    title={label}
                    className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-[15px] font-extrabold transition-colors ${
                      aktiv ? "bg-tinte text-white" : "text-tinte-weich hover:bg-black/5 hover:text-tinte"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" strokeWidth={2.4} />
                    <span className="sr-only md:not-sr-only">{label}</span>
                    {href === "/kinder" && <GeburtstagsZahl anzahl={geburtstage} klasse="-right-1 -top-1" />}
                  </Link>
                );
              })}
            </nav>
            <SyncAnzeige />
          </div>
        </div>
      </header>

      <nav className="print-verbergen fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-2 border-linie bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {BEREICHE.map(({ href, label, Icon, passt }) => {
          const aktiv = passt(pfad);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[11px] font-extrabold ${
                aktiv ? "text-primaer" : "text-tinte-leise"
              }`}
            >
              <span className={`relative flex h-8 w-14 items-center justify-center rounded-full ${aktiv ? "bg-primaer-hell" : ""}`}>
                <Icon className="h-5 w-5" strokeWidth={2.4} />
                {href === "/kinder" && <GeburtstagsZahl anzahl={geburtstage} klasse="right-1.5 -top-0.5" />}
              </span>
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function GeburtstagsZahl({ anzahl, klasse }: { anzahl: number; klasse: string }) {
  if (anzahl === 0) return null;
  return (
    <span
      className={`absolute ${klasse} flex h-5 min-w-5 items-center justify-center rounded-full bg-akzent px-1 text-[11px] font-black text-white tabular`}
      aria-label={`${anzahl} ${anzahl === 1 ? "Geburtstag" : "Geburtstage"}`}
    >
      {anzahl}
    </span>
  );
}

function SyncAnzeige() {
  const { sync, bereit } = useSpeicher();
  if (!bereit || sync.status === "aus") return null;
  const info = {
    ok: { Icon: Cloud, text: "Synchronisiert", klasse: "text-emerald-600" },
    laeuft: { Icon: RefreshCw, text: "Synchronisiere …", klasse: "text-primaer animate-spin" },
    offline: { Icon: CloudOff, text: "Offline – wird nachgereicht", klasse: "text-amber-600" },
    fehler: { Icon: TriangleAlert, text: sync.meldung || "Sync-Fehler", klasse: "text-red-600" },
  }[sync.status];
  return (
    <Link
      href="/einstellungen"
      title={info.text}
      aria-label={info.text}
      className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5"
    >
      <info.Icon className={`h-5 w-5 ${info.klasse}`} strokeWidth={2.4} />
    </Link>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden>
      <rect width="36" height="36" rx="11" fill="#2F6FEB" />
      <path d="M11 27 L18 9 L25 27 Z" fill="#FF7A2F" />
      <rect x="14.5" y="17" width="7" height="3" fill="#fff" />
      <rect x="9" y="25.5" width="18" height="3" rx="1.5" fill="#fff" />
    </svg>
  );
}
