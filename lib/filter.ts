import type { UebungFilter } from "./speicher";
import type { Kategorie, Uebung } from "./types";

function normalisiere(s: string): string {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

export function filterAktiv(f: UebungFilter): boolean {
  return (
    f.suche.trim() !== "" || f.kategorien.length > 0 || f.ort !== null || f.alter.length > 0 || f.stundenteil !== null
  );
}

export function uebungenFiltern(
  uebungen: Uebung[],
  f: UebungFilter,
  kategorieNachId: Map<string, Kategorie>
): Uebung[] {
  const woerter = normalisiere(f.suche).split(/\s+/).filter(Boolean);
  const treffer = uebungen.filter((u) => {
    if (woerter.length) {
      const text = normalisiere(
        [
          u.name,
          u.kurz,
          u.ablauf,
          ...u.equipment.map((e) => e.name),
          ...u.kategorien.map((k) => kategorieNachId.get(k)?.name ?? ""),
        ].join(" ")
      );
      if (!woerter.every((w) => text.includes(w))) return false;
    }
    if (f.kategorien.length && !u.kategorien.some((k) => f.kategorien.includes(k))) return false;
    if (f.ort && u.ort !== f.ort && u.ort !== "beides") return false;
    if (f.alter.length && !u.alter.some((a) => f.alter.includes(a))) return false;
    if (f.stundenteil && u.stundenteil !== f.stundenteil) return false;
    return true;
  });

  const nachName = (a: Uebung, b: Uebung) => a.name.localeCompare(b.name, "de");
  const erstKategorie = (u: Uebung) => kategorieNachId.get(u.kategorien[0])?.name ?? "￿";
  switch (f.sortierung) {
    case "name":
      return treffer.sort(nachName);
    case "dauer":
      return treffer.sort((a, b) => (a.dauer ?? 999) - (b.dauer ?? 999) || nachName(a, b));
    case "kategorie":
      return treffer.sort((a, b) => erstKategorie(a).localeCompare(erstKategorie(b), "de") || nachName(a, b));
    default:
      return treffer.sort((a, b) => b.erstellt - a.erstellt);
  }
}
