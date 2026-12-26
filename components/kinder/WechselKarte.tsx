"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { plusTage, tagMonat } from "@/lib/datum";
import { gruppeSetzen, jahrgaenge, kindName, wechselVorschlaege } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import { Knopf } from "@/components/ui";

const SPAETER = "nwc2-wechsel-spaeter";

/** Schlägt zum Jahreswechsel vor, wer altersmäßig in die nächste Gruppe gehört. */
export default function WechselKarte({ heute }: { heute: string }) {
  const { daten, kindSpeichern } = useSpeicher();
  const [ohne, setOhne] = useState<string[]>([]);
  const [verborgenBis, setVerborgenBis] = useState("9999");
  useEffect(() => setVerborgenBis(localStorage.getItem(SPAETER) ?? ""), []);

  const { ab, wechsel } = wechselVorschlaege(daten, heute);
  if (wechsel.length === 0 || verborgenBis > heute) return null;

  const gewaehlt = wechsel.filter((w) => !ohne.includes(w.kind.id));
  const ziele = [...new Set(wechsel.map((w) => w.nach.name))].join(" und ");

  return (
    <section className="rounded-3xl border-2 border-primaer/30 bg-primaer-hell p-4">
      <h2 className="flex items-center gap-2 font-black text-tinte">
        <ArrowUpRight className="h-5 w-5 text-primaer" strokeWidth={3} />
        {wechsel.length === 1 ? "Ein Kind wächst" : `${wechsel.length} Kinder wachsen`} aus der Gruppe heraus
      </h2>
      <p className="mt-1 text-sm text-tinte-weich">
        Vorschlag: {ab === heute ? "jetzt" : `ab ${tagMonat(ab)}`} zu {ziele}. Entferne den Haken bei allen, die noch bleiben.
      </p>
      <ul className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {wechsel.map(({ kind }) => (
          <li key={kind.id}>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1.5 font-bold text-tinte hover:bg-white/60">
              <input
                type="checkbox"
                checked={!ohne.includes(kind.id)}
                onChange={() => setOhne((o) => (o.includes(kind.id) ? o.filter((x) => x !== kind.id) : [...o, kind.id]))}
                className="h-5 w-5 accent-[#2f6feb]"
              />
              {kindName(kind)}
              <span className="text-sm text-tinte-leise">{jahrgaenge(kind)[0]}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Knopf
          disabled={gewaehlt.length === 0}
          onClick={() =>
            kindSpeichern(...gewaehlt.map(({ kind, nach }) => ({ ...kind, gruppen: gruppeSetzen(kind, nach.id, ab) })))
          }
        >
          {gewaehlt.length} {gewaehlt.length === 1 ? "Kind" : "Kinder"} wechseln
        </Knopf>
        <Knopf
          art="leise"
          onClick={() => {
            const bis = plusTage(heute, 14);
            localStorage.setItem(SPAETER, bis);
            setVerborgenBis(bis);
          }}
        >
          Später
        </Knopf>
      </div>
    </section>
  );
}
