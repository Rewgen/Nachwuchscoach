// Zusammenführen zweier Datenstände (Geräte, Backup) und Sync-Codes.

import type { Daten, Termin } from "./types";

export const LEERE_DATEN: Daten = {
  kategorien: [],
  uebungen: [],
  trainings: [],
  vorlagen: [],
  gruppen: [],
  kinder: [],
  termine: [],
  geloescht: {},
};

// Ohne leicht verwechselbare Zeichen (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function neuerCode(): string {
  const zufall = new Uint32Array(12);
  crypto.getRandomValues(zufall);
  const z = [...zufall].map((n) => ALPHABET[n % ALPHABET.length]).join("");
  return `${z.slice(0, 4)}-${z.slice(4, 8)}-${z.slice(8, 12)}`;
}

export function codeNormalisieren(eingabe: string): string {
  const roh = eingabe.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return roh.length === 12 ? `${roh.slice(0, 4)}-${roh.slice(4, 8)}-${roh.slice(8, 12)}` : eingabe.trim().toUpperCase();
}

export function codeGueltig(code: string): boolean {
  return new RegExp(`^[${ALPHABET}]{4}-[${ALPHABET}]{4}-[${ALPHABET}]{4}$`).test(code);
}

function neuere<T extends { geaendert: number }>(a: T, b: T): T {
  return b.geaendert > a.geaendert ? b : a;
}

/** Anwesenheit pro Kind mischen: zwei Geräte dürfen denselben Termin abhaken. */
function mischeTermin(a: Termin, b: Termin): Termin {
  const anwesenheit = { ...a.anwesenheit };
  for (const [kindId, e] of Object.entries(b.anwesenheit)) {
    if (!anwesenheit[kindId] || e.z > anwesenheit[kindId].z) anwesenheit[kindId] = e;
  }
  return { ...neuere(a, b), anwesenheit };
}

function mischeListe<T extends { id: string; geaendert: number }>(
  a: T[],
  b: T[],
  geloescht: Record<string, number>,
  mischeEintrag: (a: T, b: T) => T = neuere
): T[] {
  const nachId = new Map<string, T>();
  for (const e of [...a, ...b]) {
    const vorhanden = nachId.get(e.id);
    nachId.set(e.id, vorhanden ? mischeEintrag(vorhanden, e) : e);
  }
  return [...nachId.values()].filter((e) => !(geloescht[e.id] >= e.geaendert));
}

/** Pro Eintrag gewinnt die neueste Version; Löschungen schlagen ältere Stände. */
export function mische(a: Daten, b: Daten): Daten {
  const geloescht: Record<string, number> = { ...a.geloescht };
  for (const [id, zeit] of Object.entries(b.geloescht ?? {})) {
    geloescht[id] = Math.max(geloescht[id] ?? 0, zeit);
  }
  return {
    kategorien: mischeListe(a.kategorien ?? [], b.kategorien ?? [], geloescht),
    uebungen: mischeListe(a.uebungen ?? [], b.uebungen ?? [], geloescht),
    trainings: mischeListe(a.trainings ?? [], b.trainings ?? [], geloescht),
    vorlagen: mischeListe(a.vorlagen ?? [], b.vorlagen ?? [], geloescht),
    gruppen: mischeListe(a.gruppen ?? [], b.gruppen ?? [], geloescht),
    kinder: mischeListe(a.kinder ?? [], b.kinder ?? [], geloescht),
    termine: mischeListe(a.termine ?? [], b.termine ?? [], geloescht, mischeTermin),
    geloescht,
  };
}

/** Grobe Formprüfung für Daten aus Netz oder Backup-Datei. */
export function istDaten(x: unknown): x is Daten {
  if (!x || typeof x !== "object") return false;
  const d = x as Record<string, unknown>;
  return (
    Array.isArray(d.kategorien) &&
    Array.isArray(d.uebungen) &&
    Array.isArray(d.trainings) &&
    typeof d.geloescht === "object" &&
    d.geloescht !== null
  );
}

/** Reihenfolge-unabhängiger Vergleich, damit nur echte Änderungen hochgeladen werden. */
export function gleicherStand(a: Daten, b: Daten): boolean {
  return kanonisch(a) === kanonisch(b);
}

function kanonisch(wert: unknown): string {
  if (Array.isArray(wert)) {
    const teile = wert.map(kanonisch);
    const mitId = wert.length > 0 && wert.every((x) => x && typeof x === "object" && "geaendert" in x);
    return `[${(mitId ? teile.sort() : teile).join(",")}]`;
  }
  if (wert && typeof wert === "object") {
    const o = wert as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${kanonisch(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(wert);
}
