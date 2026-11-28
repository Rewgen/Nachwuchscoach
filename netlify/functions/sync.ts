// Sync-Endpunkt: speichert pro Sync-Code ein JSON-Dokument in Netlify Blobs.
// POST { code, daten } → mischt mit dem gespeicherten Stand, speichert, liefert das Ergebnis.
// Wer den Code kennt, hat Zugriff – der Code ist das Geheimnis (12 Zeichen, ~10^18 Möglichkeiten).

import { getStore } from "@netlify/blobs";
import { verarbeiteSync, type BlobSpeicher } from "../../lib/sync-server";

export default async (anfrage: Request): Promise<Response> => {
  const store = getStore({ name: "nachwuchscoach-sync", consistency: "strong" });
  const speicher: BlobSpeicher = {
    lesen: (code) => store.get(code, { type: "json" }),
    schreiben: (code, daten) => store.setJSON(code, daten).then(() => undefined),
  };
  return verarbeiteSync(anfrage, speicher);
};

export const config = { path: "/api/sync" };
