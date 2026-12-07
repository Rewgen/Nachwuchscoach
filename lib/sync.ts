// Reine Sync-Logik, genutzt von App und Netlify-Funktion (netlify/functions/sync.ts).

import type { Daten } from "./types";

export const LEERE_DATEN: Daten = { kategorien: [], uebungen: [], trainings: [], vorlagen: [], geloescht: {} };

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

function mischeListe<T extends { id: string; geaendert: number }>(
  a: T[],
  b: T[],
  geloescht: Record<string, number>
): T[] {
  const nachId = new Map<string, T>();
  for (const e of [...a, ...b]) {
    const vorhanden = nachId.get(e.id);
    if (!vorhanden || e.geaendert > vorhanden.geaendert) nachId.set(e.id, e);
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
