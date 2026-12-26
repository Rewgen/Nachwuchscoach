// Rechnen mit ISO-Tagen (YYYY-MM-DD) ohne Zeitzonen-Fallen: intern immer UTC.

const TAG_MS = 86_400_000;

const zuMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const ausMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const plusTage = (iso: string, tage: number) => ausMs(zuMs(iso) + tage * TAG_MS);

/** Tage von a bis b (positiv, wenn b später liegt). */
export const tageZwischen = (a: string, b: string) => Math.round((zuMs(b) - zuMs(a)) / TAG_MS);

/** 0 = Sonntag … 6 = Samstag */
export const wochentag = (iso: string) => new Date(zuMs(iso)).getUTCDay();

export const jahr = (iso: string) => Number(iso.slice(0, 4));

export const istSchaltjahr = (j: number) => (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;

export const WOCHENTAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

/** „Mo, 11. Januar“ – mit Jahr, wenn es nicht das aktuelle ist. */
export function datumMittel(iso: string, heute?: string): string {
  const d = new Date(`${iso}T12:00:00`);
  const mitJahr = heute !== undefined && jahr(iso) !== jahr(heute);
  return d.toLocaleDateString("de-DE", {
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(mitJahr ? { year: "numeric" } : {}),
  });
}

/** „11. Januar“ */
export function tagMonat(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
}

export function relativ(iso: string, heute: string): string {
  const t = tageZwischen(heute, iso);
  if (t === 0) return "heute";
  if (t === 1) return "morgen";
  if (t === -1) return "gestern";
  if (t > 0) return t < 14 ? `in ${t} Tagen` : `in ${Math.round(t / 7)} Wochen`;
  return t > -14 ? `vor ${-t} Tagen` : `vor ${Math.round(-t / 7)} Wochen`;
}
