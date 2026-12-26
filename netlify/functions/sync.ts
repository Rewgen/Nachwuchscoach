// Sync-Endpunkt: legt verschlüsselte Pakete in Netlify Blobs ab (Logik in lib/sync-server.ts).

import { getStore } from "@netlify/blobs";
import { verarbeiteSync, type Ablage } from "../../lib/sync-server";

export default async (anfrage: Request): Promise<Response> => {
  const tresor = getStore({ name: "nachwuchscoach-tresor", consistency: "strong" });
  const alt = getStore({ name: "nachwuchscoach-sync", consistency: "strong" });
  const ablage: Ablage = {
    lesen: async (id) => {
      const e = await tresor.getWithMetadata(id, { type: "text" });
      return e?.etag ? { paket: e.data, etag: e.etag } : null;
    },
    schreiben: async (id, paket, etag) => {
      const r = await tresor.set(id, paket, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
      return r.modified ? (r.etag ?? null) : null;
    },
    altLesen: (code) => alt.get(code, { type: "json" }),
    altLoeschen: (code) => alt.delete(code),
  };
  return verarbeiteSync(anfrage, ablage);
};

export const config = { path: "/api/sync" };
