import type { Altersklasse, Kategorie, Ort, Stundenteil } from "./types";

/** Kategorie-Farben: kräftig für Flächen, hell für Hintergründe. */
export const FARBEN: Record<string, { name: string; kraeftig: string; hell: string; text: string }> = {
  orange: { name: "Orange", kraeftig: "#F2711C", hell: "#FFEBDD", text: "#9A3B05" },
  gruen: { name: "Grün", kraeftig: "#21A65B", hell: "#DDF5E6", text: "#0F5E31" },
  blau: { name: "Blau", kraeftig: "#2F6FEB", hell: "#E0EAFF", text: "#173F95" },
  rot: { name: "Rot", kraeftig: "#E5484D", hell: "#FDE3E4", text: "#8E1F23" },
  lila: { name: "Lila", kraeftig: "#8E5BE8", hell: "#EEE5FF", text: "#4C2593" },
  gelb: { name: "Gelb", kraeftig: "#E8A400", hell: "#FFF3CC", text: "#7A5500" },
  tuerkis: { name: "Türkis", kraeftig: "#0FA3A3", hell: "#D8F4F2", text: "#075C5C" },
  pink: { name: "Pink", kraeftig: "#E04E9A", hell: "#FCE3F0", text: "#85205A" },
  braun: { name: "Braun", kraeftig: "#A2683A", hell: "#F3E6DA", text: "#5E3815" },
  grau: { name: "Grau", kraeftig: "#5F6B7A", hell: "#E9ECF0", text: "#333B46" },
};

export const farbe = (schluessel: string | undefined) => FARBEN[schluessel ?? ""] ?? FARBEN.grau;

/** Startset – feste IDs, `geaendert: 0`, damit Änderungen anderer Geräte immer gewinnen. */
export const START_KATEGORIEN: Kategorie[] = [
  { id: "k-rennen", name: "Rennen", farbe: "orange", icon: "zap", geaendert: 0 },
  { id: "k-springen", name: "Springen", farbe: "gruen", icon: "hase", geaendert: 0 },
  { id: "k-werfen", name: "Werfen", farbe: "blau", icon: "ball", geaendert: 0 },
  { id: "k-ausdauer", name: "Ausdauer", farbe: "rot", icon: "herz", geaendert: 0 },
  { id: "k-koordination", name: "Koordination", farbe: "lila", icon: "puzzle", geaendert: 0 },
  { id: "k-spiel", name: "Spiel", farbe: "gelb", icon: "wuerfel", geaendert: 0 },
  { id: "k-kraeftigung", name: "Kräftigung", farbe: "tuerkis", icon: "hantel", geaendert: 0 },
];

export const ORTE: { wert: Ort; label: string }[] = [
  { wert: "drinnen", label: "Halle" },
  { wert: "draussen", label: "Draußen" },
  { wert: "beides", label: "Beides" },
];

export const STUNDENTEILE: { wert: Stundenteil; label: string }[] = [
  { wert: "aufwaermen", label: "Aufwärmen" },
  { wert: "hauptteil", label: "Hauptteil" },
  { wert: "abschluss", label: "Abschluss" },
];

export const ALTERSKLASSEN: { wert: Altersklasse; label: string }[] = [
  { wert: "u8", label: "U8" },
  { wert: "u10", label: "U10" },
  { wert: "u12", label: "U12" },
  { wert: "u14", label: "U14+" },
];

export const ortLabel = (o: Ort | null) => ORTE.find((x) => x.wert === o)?.label ?? "";
export const teilLabel = (t: Stundenteil | null) => STUNDENTEILE.find((x) => x.wert === t)?.label ?? "";
export const alterLabel = (a: Altersklasse[]) =>
  ALTERSKLASSEN.filter((x) => a.includes(x.wert))
    .map((x) => x.label)
    .join(" · ");

/** Vorschläge fürs Equipment-Feld (ergänzt um alles, was schon benutzt wurde). */
export const EQUIPMENT_VORSCHLAEGE = [
  "Hütchen",
  "Reifen",
  "Softbälle",
  "Tennisbälle",
  "Schlagbälle",
  "Medizinbälle",
  "Mini-Hürden",
  "Staffelstäbe",
  "Springseile",
  "Leibchen",
  "Koordinationsleiter",
  "Turnmatten",
  "Weichbodenmatte",
  "Langbänke",
  "Kastenteile",
  "Zauberschnur",
  "Maßband",
  "Stoppuhr",
  "Pfeife",
  "Schaumstoffwürfel",
  "Heuler/Vortex",
];

export function datumLang(iso: string): string {
  if (!iso) return "Ohne Datum";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
}

export function datumKurz(iso: string): { tag: string; monat: string; wochentag: string } {
  const d = new Date(`${iso}T12:00:00`);
  return {
    tag: String(d.getDate()),
    monat: d.toLocaleDateString("de-DE", { month: "short" }).replace(".", ""),
    wochentag: d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", ""),
  };
}

export function heuteIso(versatzTage = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + versatzTage);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const t = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${t}`;
}

export const neueId = (praefix: string) =>
  `${praefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const materialSchluessel = (name: string) => name.trim().toLowerCase();
