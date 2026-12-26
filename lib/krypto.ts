// Ende-zu-Ende-Verschlüsselung für den Sync: Aus dem Code entstehen auf dem
// Gerät ein AES-Schlüssel und eine Ablage-ID. Der Server sieht nur die ID und
// den verschlüsselten Text, nie den Code.

import { istDaten } from "./sync";
import type { Daten } from "./types";

const SALZ = "nachwuchscoach-tresor-v1";
const RUNDEN = 600_000;

export interface Tresor {
  id: string;
  schluessel: CryptoKey;
}

const text = new TextEncoder();

export async function tresorAusCode(code: string): Promise<Tresor> {
  const basis = await crypto.subtle.importKey("raw", text.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: text.encode(SALZ), iterations: RUNDEN },
    basis,
    512
  );
  const schluessel = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]);
  const id = [...new Uint8Array(bits.slice(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { id, schluessel };
}

function zuBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const ausBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function verschluesseln(t: Tresor, daten: Daten): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const inhalt = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: text.encode(t.id) },
    t.schluessel,
    text.encode(JSON.stringify(daten))
  );
  return `v1.${zuBase64(iv)}.${zuBase64(new Uint8Array(inhalt))}`;
}

export async function entschluesseln(t: Tresor, paket: string): Promise<Daten> {
  const [version, iv, inhalt] = paket.split(".");
  if (version !== "v1" || !iv || !inhalt) throw new Error("Unbekanntes Format");
  const klar = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ausBase64(iv), additionalData: text.encode(t.id) },
    t.schluessel,
    ausBase64(inhalt)
  );
  const daten: unknown = JSON.parse(new TextDecoder().decode(klar));
  if (!istDaten(daten)) throw new Error("Unbekannter Inhalt");
  return daten;
}
