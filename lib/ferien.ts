// Schulferien NRW (Quelle: Ferienordnung des Schulministeriums NRW) und
// gesetzliche Feiertage in NRW. An diesen Tagen fällt das Regeltraining aus.

import { plusTage } from "./datum";

export interface Ferien {
  name: string;
  von: string;
  bis: string;
}

export const FERIEN_NRW: Ferien[] = [
  { name: "Sommerferien", von: "2026-07-20", bis: "2026-09-01" },
  { name: "Herbstferien", von: "2026-10-17", bis: "2026-10-31" },
  { name: "Weihnachtsferien", von: "2026-12-23", bis: "2027-01-06" },
  { name: "Osterferien", von: "2027-03-22", bis: "2027-04-03" },
  { name: "Pfingstferien", von: "2027-05-18", bis: "2027-05-18" },
  { name: "Sommerferien", von: "2027-07-19", bis: "2027-08-31" },
  { name: "Herbstferien", von: "2027-10-23", bis: "2027-11-06" },
  { name: "Weihnachtsferien", von: "2027-12-24", bis: "2028-01-08" },
  { name: "Osterferien", von: "2028-04-10", bis: "2028-04-22" },
  { name: "Sommerferien", von: "2028-07-10", bis: "2028-08-22" },
];

/** Bis hierhin sind Ferien hinterlegt; danach erscheint ein Hinweis. */
export const FERIEN_BEKANNT_BIS = FERIEN_NRW[FERIEN_NRW.length - 1].bis;

/** Ostersonntag nach der Gaußschen Osterformel (Variante von Butcher/Meeus). */
export function ostersonntag(j: number): string {
  const a = j % 19;
  const b = Math.floor(j / 100);
  const c = j % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31);
  const tag = ((h + l - 7 * m + 114) % 31) + 1;
  return `${j}-${String(monat).padStart(2, "0")}-${String(tag).padStart(2, "0")}`;
}

export function feiertag(iso: string): string | null {
  const j = Number(iso.slice(0, 4));
  const fest: Record<string, string> = {
    "01-01": "Neujahr",
    "05-01": "Tag der Arbeit",
    "10-03": "Tag der Deutschen Einheit",
    "11-01": "Allerheiligen",
    "12-25": "1. Weihnachtstag",
    "12-26": "2. Weihnachtstag",
  };
  const name = fest[iso.slice(5)];
  if (name) return name;
  const o = ostersonntag(j);
  const beweglich: [number, string][] = [
    [-2, "Karfreitag"],
    [1, "Ostermontag"],
    [39, "Christi Himmelfahrt"],
    [50, "Pfingstmontag"],
    [60, "Fronleichnam"],
  ];
  return beweglich.find(([t]) => plusTage(o, t) === iso)?.[1] ?? null;
}

/** Grund, warum an diesem Tag kein Regeltraining ist – oder null. */
export function trainingsfrei(iso: string): string | null {
  return FERIEN_NRW.find((f) => iso >= f.von && iso <= f.bis)?.name ?? feiertag(iso);
}
