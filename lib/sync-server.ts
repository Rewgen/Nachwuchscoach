import { codeGueltig, istDaten, LEERE_DATEN, mische } from "./sync";

export interface BlobSpeicher {
  lesen: (code: string) => Promise<unknown>;
  schreiben: (code: string, daten: unknown) => Promise<void>;
}

const MAX_BYTES = 2_000_000;

const antwort = (status: number, inhalt: unknown) =>
  new Response(JSON.stringify(inhalt), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function verarbeiteSync(anfrage: Request, speicher: BlobSpeicher): Promise<Response> {
  if (anfrage.method !== "POST") return antwort(405, { fehler: "Nur POST erlaubt" });

  const text = await anfrage.text();
  if (text.length > MAX_BYTES) return antwort(413, { fehler: "Daten zu groß" });

  let koerper: unknown;
  try {
    koerper = JSON.parse(text);
  } catch {
    return antwort(400, { fehler: "Ungültiges JSON" });
  }
  const { code, daten } = (koerper ?? {}) as { code?: unknown; daten?: unknown };
  if (typeof code !== "string" || !codeGueltig(code)) return antwort(400, { fehler: "Ungültiger Code" });
  if (!istDaten(daten)) return antwort(400, { fehler: "Ungültige Daten" });

  const gespeichert = await speicher.lesen(code);
  const ergebnis = mische(istDaten(gespeichert) ? gespeichert : LEERE_DATEN, daten);
  await speicher.schreiben(code, ergebnis);
  return antwort(200, { daten: ergebnis, neu: !istDaten(gespeichert) });
}
