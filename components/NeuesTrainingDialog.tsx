"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { heuteIso } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Training } from "@/lib/types";
import { DAUER_OPTIONEN, STANDARD_VORLAGE_ID, trainingAusVorlage } from "@/lib/vorlagen";
import { eingabeKlasse, Knopf, Pille } from "./ui";

/** Letzte geplante Dauer als Vorbelegung, sonst 90 min. */
export function letzteDauer(trainings: Training[]): number {
  const t = [...trainings].sort((a, b) => b.erstellt - a.erstellt)[0];
  return t?.dauer ?? 90;
}

export default function NeuesTrainingDialog({
  schliessen,
  angelegt,
  titel = "Neues Training",
}: {
  schliessen: () => void;
  angelegt: (t: Training) => void;
  titel?: string;
}) {
  const { daten, vorlagen, uebungNachId, trainingSpeichern } = useSpeicher();
  const [datum, setDatum] = useState(heuteIso(1));
  const [dauer, setDauer] = useState(() => letzteDauer(daten.trainings));
  const [vorlageId, setVorlageId] = useState(
    vorlagen.some((v) => v.id === STANDARD_VORLAGE_ID) ? STANDARD_VORLAGE_ID : (vorlagen[0]?.id ?? "")
  );

  function anlegen() {
    const v = vorlagen.find((x) => x.id === vorlageId);
    const t = trainingAusVorlage(v, datum, dauer, daten, uebungNachId);
    trainingSpeichern(t);
    angelegt(t);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-tinte/40" onClick={schliessen} />
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 className="text-xl font-black text-tinte">{titel}</h2>
          <button type="button" onClick={schliessen} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-extrabold text-tinte">Datum</span>
              <input type="date" value={datum} onChange={(e) => setDatum(e.target.value)} className={eingabeKlasse} />
            </label>
            <div>
              <span className="mb-2 block text-sm font-extrabold text-tinte">Dauer</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {DAUER_OPTIONEN.map((d) => (
                  <Pille key={d} aktiv={dauer === d} onClick={() => setDauer(d)}>
                    {d}
                  </Pille>
                ))}
                <input
                  type="number"
                  inputMode="numeric"
                  min={15}
                  max={240}
                  value={DAUER_OPTIONEN.includes(dauer) ? "" : dauer}
                  onChange={(e) => e.target.value && setDauer(Math.max(15, Number(e.target.value)))}
                  placeholder="min"
                  aria-label="Eigene Dauer in Minuten"
                  className="h-9 w-16 rounded-full border-2 border-linie px-2 text-center text-sm font-bold focus:border-primaer focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-sm font-extrabold text-tinte">Vorlage</span>
            <ul className="space-y-2">
              {vorlagen.map((v) => {
                const aktiv = v.id === vorlageId;
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => setVorlageId(v.id)}
                      aria-pressed={aktiv}
                      className={`w-full rounded-2xl border-2 p-3 text-left transition ${
                        aktiv ? "border-primaer bg-primaer-hell/60" : "border-linie hover:border-linie-stark"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-black text-tinte">{v.name}</span>
                        {aktiv && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primaer text-white">
                            <Check className="h-4 w-4" strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className="mt-2 flex h-2 overflow-hidden rounded-full bg-papier">
                        {v.bausteine.map((bs, i) => (
                          <span
                            key={i}
                            className={["bg-amber-400", "bg-violet-400", "bg-primaer", "bg-sky-400", "bg-rose-400", "bg-emerald-400"][i % 6]}
                            style={{ width: `${bs.anteil}%` }}
                          />
                        ))}
                      </span>
                      <span className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-xs font-bold text-tinte-weich">
                        {v.bausteine.map((bs, i) => (
                          <span key={i}>
                            {bs.titel} <span className="text-tinte-leise tabular">{Math.max(5, Math.round((bs.anteil / 100) * dauer / 5) * 5)}′</span>
                          </span>
                        ))}
                      </span>
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => setVorlageId("")}
                  aria-pressed={vorlageId === ""}
                  className={`w-full rounded-2xl border-2 p-3 text-left font-bold ${
                    vorlageId === "" ? "border-primaer bg-primaer-hell/60 text-tinte" : "border-linie text-tinte-weich"
                  }`}
                >
                  Leer starten (ohne Bausteine)
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t-2 border-linie p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Knopf art="akzent" onClick={anlegen} disabled={!datum} className="w-full">
            Training anlegen
          </Knopf>
        </div>
      </div>
    </div>
  );
}
