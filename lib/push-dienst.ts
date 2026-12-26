// Verbindet lib/push-server.ts mit Netlify Blobs und web-push. Das
// VAPID-Schlüsselpaar entsteht beim ersten Aufruf und bleibt im Blob-Speicher,
// damit nichts von Hand konfiguriert werden muss.

import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { generateVAPIDKeys, sendNotification, WebPushError } from "web-push";
import type { AboEintrag, PushDienst } from "./push-server";

const ABSENDER = "https://nachwuchscoach.netlify.app";
const PRAEFIX = "abo/";

interface Vapid {
  publicKey: string;
  privateKey: string;
}

export function pushDienst(): PushDienst {
  const store = getStore({ name: "nachwuchscoach-push", consistency: "strong" });
  const schluessel = (endpoint: string) => PRAEFIX + createHash("sha256").update(endpoint).digest("hex");

  async function vapid(): Promise<Vapid> {
    const vorhanden = (await store.get("vapid", { type: "json" })) as Vapid | null;
    if (vorhanden) return vorhanden;
    // Bei gleichzeitigen Erstaufrufen gewinnt der erste; alle lesen danach dasselbe Paar.
    await store.setJSON("vapid", generateVAPIDKeys(), { onlyIfNew: true });
    return (await store.get("vapid", { type: "json" })) as Vapid;
  }

  return {
    oeffentlicherSchluessel: async () => (await vapid()).publicKey,
    speichern: async (endpoint, eintrag) => {
      await store.setJSON(schluessel(endpoint), eintrag);
    },
    lesen: async (endpoint) => (await store.get(schluessel(endpoint), { type: "json" })) as AboEintrag | null,
    loeschen: (endpoint) => store.delete(schluessel(endpoint)),
    alle: async () => {
      const { blobs } = await store.list({ prefix: PRAEFIX });
      const eintraege = await Promise.all(
        blobs.map(async (b) => (await store.get(b.key, { type: "json" })) as AboEintrag | null)
      );
      return eintraege.filter((e) => e !== null);
    },
    senden: async (abo, nachricht) => {
      try {
        const r = await sendNotification(abo, nachricht, {
          vapidDetails: { subject: ABSENDER, ...(await vapid()) },
          TTL: 12 * 60 * 60,
          urgency: "high",
        });
        return r.statusCode;
      } catch (e) {
        if (e instanceof WebPushError) return e.statusCode;
        throw e;
      }
    },
  };
}
