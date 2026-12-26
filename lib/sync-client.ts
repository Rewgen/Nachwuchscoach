// Abgleich eines Geräts mit der verschlüsselten Ablage: holen, entschlüsseln,
// mischen, bei Änderungen verschlüsselt zurücklegen. Legt ein anderes Gerät
// dazwischen etwas ab, meldet der Server 409 und es geht von vorn los.

import { entschluesseln, tresorAusCode, verschluesseln, type Tresor } from "./krypto";
import { gleicherStand, istDaten, LEERE_DATEN, mische } from "./sync";
import type { Daten } from "./types";
import { datenNormalisieren } from "./vorlagen";

export { codeGueltig, codeNormalisieren, neuerCode } from "./sync";

/** Fehler, die nicht an der Verbindung liegen. */
export class Abgleichfehler extends Error {}

/** Zuletzt bekannter Stand der Ablage, spart Übertragung bei „nichts Neues“. */
export interface Merkstand {
  etag: string;
  daten: Daten;
}

const VERSUCHE = 5;

let tresorCache: { code: string; tresor: Promise<Tresor> } | null = null;

function tresor(code: string): Promise<Tresor> {
  if (tresorCache?.code !== code) tresorCache = { code, tresor: tresorAusCode(code) };
  return tresorCache.tresor;
}

async function anfrage(koerper: Record<string, unknown>): Promise<{ status: number; inhalt: Record<string, unknown> }> {
  const res = await fetch("/api/sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(koerper),
  });
  if (res.status === 404) throw new Abgleichfehler("Sync-Server nicht erreichbar (nur in der Live-Version verfügbar).");
  if (!res.ok && res.status !== 409) throw new Abgleichfehler(`Der Sync-Server meldet Fehler ${res.status}.`);
  return { status: res.status, inhalt: await res.json() };
}

export async function abgleichen(
  code: string,
  lokal: () => Daten,
  bekannt: Merkstand | null,
  /** `eigenerCode`: hier erzeugt, also ohne Altbestand – der Code verlässt das Gerät dann nie. */
  { eigenerCode = false, mussExistieren = false } = {}
): Promise<Merkstand> {
  const t = await tresor(code);
  let merkstand = bekannt;

  for (let versuch = 0; versuch < VERSUCHE; versuch++) {
    const { inhalt } = await anfrage({ aktion: "holen", id: t.id, etag: merkstand?.etag });
    let alt: Daten | null = null;

    if (typeof inhalt.paket === "string") {
      const daten = await entschluesseln(t, inhalt.paket).catch(() => {
        throw new Abgleichfehler("Die Daten zu diesem Code lassen sich nicht entschlüsseln.");
      });
      merkstand = { etag: String(inhalt.etag), daten };
    } else if (!inhalt.gleich) {
      merkstand = null;
      // Noch keine verschlüsselte Ablage: Altbestand von vor dem Umzug übernehmen.
      if (!eigenerCode) {
        const { inhalt: antwort } = await anfrage({ aktion: "altLesen", code });
        if (istDaten(antwort.daten)) alt = antwort.daten;
      }
      if (!alt && mussExistieren) {
        throw new Abgleichfehler("Zu diesem Code gibt es keine Daten. Ist er richtig abgetippt?");
      }
    }

    const fern = alt ?? merkstand?.daten ?? LEERE_DATEN;
    const gemischt = datenNormalisieren(mische(fern, lokal()));
    if (merkstand && gleicherStand(gemischt, merkstand.daten)) return merkstand;

    const { status, inhalt: ergebnis } = await anfrage({
      aktion: "ablegen",
      id: t.id,
      paket: await verschluesseln(t, gemischt),
      etag: merkstand?.etag ?? null,
    });
    if (status === 409) {
      merkstand = null;
      continue;
    }
    if (alt) await anfrage({ aktion: "altLoeschen", code });
    return { etag: String(ergebnis.etag), daten: gemischt };
  }
  throw new Abgleichfehler("Mehrere Geräte speichern gerade gleichzeitig. Gleich geht es weiter.");
}
