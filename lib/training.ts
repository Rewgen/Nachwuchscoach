import { materialSchluessel } from "./gestaltung";
import type { Training, Uebung } from "./types";

export interface PackPosten {
  schluessel: string;
  name: string;
  /** Höchste Menge, die eine einzelne Übung braucht (Material wird wiederverwendet). */
  anzahl: number | null;
  /** Übungen, die das Material brauchen. */
  fuer: string[];
}

export function trainingsUebungen(t: Training, uebungen: Map<string, Uebung>): (Uebung | undefined)[] {
  return t.bausteine.flatMap((bs) => bs.eintraege.map((e) => uebungen.get(e.uebungId)));
}

export function packliste(t: Training, uebungen: Map<string, Uebung>): PackPosten[] {
  const posten = new Map<string, PackPosten>();
  for (const u of trainingsUebungen(t, uebungen)) {
    if (!u) continue;
    for (const eq of u.equipment) {
      if (!eq.name.trim()) continue;
      const s = materialSchluessel(eq.name);
      const p = posten.get(s) ?? { schluessel: s, name: eq.name.trim(), anzahl: null, fuer: [] };
      if (eq.anzahl != null) p.anzahl = Math.max(p.anzahl ?? 0, eq.anzahl);
      if (!p.fuer.includes(u.name)) p.fuer.push(u.name);
      posten.set(s, p);
    }
  }
  return [...posten.values()].sort((a, b) => a.name.localeCompare(b.name, "de"));
}

export function gesamtDauer(t: Training, uebungen: Map<string, Uebung>): number {
  return trainingsUebungen(t, uebungen).reduce((s, u) => s + (u?.dauer ?? 0), 0);
}
