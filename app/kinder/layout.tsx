"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mitglieder, warteliste } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";

/** Gemeinsamer Kopf für Anwesenheit, Mitglieder und Warteliste. */
export default function KinderLayout({ children }: { children: React.ReactNode }) {
  const pfad = usePathname();
  const { bereit, daten } = useSpeicher();
  if (!bereit) return null;

  const bereiche = [
    { href: "/kinder", label: "Anwesenheit" },
    { href: "/kinder/mitglieder", label: "Mitglieder", anzahl: mitglieder(daten).length },
    { href: "/kinder/warteliste", label: "Warteliste", anzahl: warteliste(daten).length },
  ];

  return (
    <div>
      <h1 className="sr-only">Kinder</h1>
      <nav aria-label="Kinder" className="mb-5 grid grid-cols-3 gap-1 rounded-2xl border-2 border-linie bg-white p-1 sm:inline-grid sm:min-w-[30rem]">
        {bereiche.map(({ href, label, anzahl }) => {
          const aktiv = pfad === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={aktiv ? "page" : undefined}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold sm:text-[15px] ${
                aktiv ? "bg-tinte text-white" : "text-tinte-weich hover:bg-papier hover:text-tinte"
              }`}
            >
              {label}
              {anzahl !== undefined && <span className={`tabular ${aktiv ? "text-white/70" : "text-tinte-leise"}`}>{anzahl}</span>}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
