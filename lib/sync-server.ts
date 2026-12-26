// Server-Seite des Syncs: eine Ablage für verschlüsselte Pakete. Gemischt wird
// auf dem Gerät; der ETag verhindert, dass zwei Geräte sich überschreiben.

import { codeGueltig } from "./sync";

export interface Ablage {
  lesen: (id: string) => Promise<{ paket: string; etag: string } | null>;
  /** Liefert den neuen ETag oder null, wenn inzwischen ein anderer Stand liegt. */
  schreiben: (id: string, paket: string, etag: string | null) => Promise<string | null>;
  /** Unverschlüsselter Altbestand (bis Dezember 2026), Schlüssel = Code */
  altLesen: (code: string) => Promise<unknown>;
  altLoeschen: (code: string) => Promise<void>;
}

// Netlify-Funktionen nehmen höchstens 6 MB an.
const MAX_BYTES = 5_000_000;
const ID = /^[0-9a-f]{64}$/;
const PAKET = /^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/;

export const antwort = (status: number, inhalt: unknown) =>
  new Response(JSON.stringify(inhalt), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function koerperLesen(anfrage: Request, maxBytes: number): Promise<Record<string, unknown> | Response> {
  if (anfrage.method !== "POST") return antwort(405, { fehler: "Nur POST erlaubt" });
  const text = await anfrage.text();
  if (text.length > maxBytes) return antwort(413, { fehler: "Daten zu groß" });
  try {
    const k: unknown = JSON.parse(text);
    if (k && typeof k === "object") return k as Record<string, unknown>;
  } catch {
    // unten behandelt
  }
  return antwort(400, { fehler: "Ungültiges JSON" });
}

export async function verarbeiteSync(anfrage: Request, ablage: Ablage): Promise<Response> {
  const k = await koerperLesen(anfrage, MAX_BYTES);
  if (k instanceof Response) return k;

  if (k.aktion === "altLesen" || k.aktion === "altLoeschen") {
    if (typeof k.code !== "string" || !codeGueltig(k.code)) return antwort(400, { fehler: "Ungültiger Code" });
    if (k.aktion === "altLesen") return antwort(200, { daten: (await ablage.altLesen(k.code)) ?? null });
    await ablage.altLoeschen(k.code);
    return antwort(200, {});
  }

  if (k.aktion !== "holen" && k.aktion !== "ablegen") {
    return antwort(410, { fehler: "Veraltete App-Version – bitte neu laden" });
  }
  if (typeof k.id !== "string" || !ID.test(k.id)) return antwort(400, { fehler: "Ungültige ID" });

  if (k.aktion === "holen") {
    const stand = await ablage.lesen(k.id);
    if (!stand) return antwort(200, { paket: null });
    return antwort(200, stand.etag === k.etag ? { gleich: true } : stand);
  }

  if (typeof k.paket !== "string" || !PAKET.test(k.paket)) return antwort(400, { fehler: "Ungültiges Paket" });
  const etag = await ablage.schreiben(k.id, k.paket, typeof k.etag === "string" ? k.etag : null);
  return etag ? antwort(200, { etag }) : antwort(409, { fehler: "Anderer Stand vorhanden" });
}
