// Server-Seite der Geburtstags-Benachrichtigungen. Gespeichert werden nur die
// Push-Adresse des Geräts und Kalendertage – keine Namen, keine Geburtsjahre.

import { antwort, koerperLesen } from "./sync-server";

export interface Abo {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface AboEintrag {
  abo: Abo;
  /** Tage (YYYY-MM-DD), an denen eine Benachrichtigung rausgeht */
  tage: string[];
}

export interface PushDienst {
  oeffentlicherSchluessel: () => Promise<string>;
  speichern: (endpoint: string, eintrag: AboEintrag) => Promise<void>;
  lesen: (endpoint: string) => Promise<AboEintrag | null>;
  loeschen: (endpoint: string) => Promise<void>;
  alle: () => Promise<AboEintrag[]>;
  /** HTTP-Status des Push-Dienstes */
  senden: (abo: Abo, nachricht: string) => Promise<number>;
}

// Nur bekannte Push-Dienste: Der Server ruft diese Adresse später selbst auf.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

function endpointGueltig(x: unknown): x is string {
  if (typeof x !== "string" || x.length > 1000) return false;
  try {
    const url = new URL(x);
    return url.protocol === "https:" && PUSH_HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

function aboGueltig(x: unknown): x is Abo {
  const a = x as Abo | null;
  return (
    !!a &&
    endpointGueltig(a.endpoint) &&
    typeof a.keys?.p256dh === "string" &&
    a.keys.p256dh.length < 200 &&
    typeof a.keys?.auth === "string" &&
    a.keys.auth.length < 100
  );
}

const tageGueltig = (x: unknown): x is string[] =>
  Array.isArray(x) && x.length <= 800 && x.every((t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t));

const abgelaufen = (status: number) => status === 404 || status === 410;

export async function verarbeitePush(anfrage: Request, dienst: PushDienst): Promise<Response> {
  const k = await koerperLesen(anfrage, 50_000);
  if (k instanceof Response) return k;

  if (k.aktion === "schluessel") return antwort(200, { schluessel: await dienst.oeffentlicherSchluessel() });

  if (k.aktion === "anmelden") {
    if (!aboGueltig(k.abo) || !tageGueltig(k.tage)) return antwort(400, { fehler: "Ungültige Anmeldung" });
    const { endpoint, keys } = k.abo;
    await dienst.speichern(endpoint, { abo: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, tage: k.tage });
    return antwort(200, {});
  }

  if (!endpointGueltig(k.endpoint)) return antwort(400, { fehler: "Ungültige Anfrage" });

  if (k.aktion === "abmelden") {
    await dienst.loeschen(k.endpoint);
    return antwort(200, {});
  }
  if (k.aktion === "test") {
    const eintrag = await dienst.lesen(k.endpoint);
    if (!eintrag) return antwort(404, { fehler: "Dieses Gerät ist nicht angemeldet" });
    const status = await dienst.senden(eintrag.abo, JSON.stringify({ test: true })).catch(() => 0);
    if (abgelaufen(status)) await dienst.loeschen(k.endpoint);
    return status >= 200 && status < 300 ? antwort(200, {}) : antwort(502, { fehler: `Push-Dienst antwortet mit ${status}` });
  }
  return antwort(400, { fehler: "Unbekannte Aktion" });
}

/** Heutiges Datum in Deutschland, unabhängig von der Zeitzone des Servers. */
export const heuteBerlin = (jetzt = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(jetzt);

/** Täglicher Lauf: benachrichtigt alle Geräte, für die heute ein Tag eingetragen ist. */
export async function faelligeVersenden(dienst: PushDienst, tag: string): Promise<{ gesendet: number; fehler: number }> {
  let gesendet = 0;
  let fehler = 0;
  for (const { abo, tage } of await dienst.alle()) {
    if (!tage.includes(tag)) continue;
    const status = await dienst.senden(abo, JSON.stringify({ tag })).catch(() => 0);
    if (status >= 200 && status < 300) gesendet++;
    else fehler++;
    if (abgelaufen(status)) await dienst.loeschen(abo.endpoint);
  }
  return { gesendet, fehler };
}
