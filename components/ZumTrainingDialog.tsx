"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { datumKurz, heuteIso, neueId } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Uebung } from "@/lib/types";
import { eingabeKlasse, Knopf } from "./ui";

/** Wählt ein anstehendes Training (oder legt eins an) und fügt die Übung hinzu. */
export default function ZumTrainingDialog({ u, schliessen }: { u: Uebung; schliessen: () => void }) {
  const { daten, zumTraining, trainingSpeichern } = useSpeicher();
  const [datum, setDatum] = useState(heuteIso(1));
  const [fertig, setFertig] = useState<string | null>(null);

  const anstehend = daten.trainings
    .filter((t) => t.datum >= heuteIso())
    .sort((a, b) => a.datum.localeCompare(b.datum));

  function hinzufuegen(trainingId: string, titel: string) {
    zumTraining(trainingId, u.id);
    setFertig(titel);
    setTimeout(schliessen, 900);
  }

  function neuesTraining() {
    const jetzt = Date.now();
    const id = neueId("t");
    trainingSpeichern({
      id,
      datum,
      titel: "",
      notiz: "",
      eintraege: [{ uebungId: u.id, erledigt: false }],
      gepackt: [],
      erstellt: jetzt,
      geaendert: jetzt,
    });
    setFertig("neues Training");
    setTimeout(schliessen, 900);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-tinte/40" onClick={schliessen} />
      <div className="relative w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-tinte">Zum Training hinzufügen</h2>
            <p className="text-sm text-tinte-weich">{u.name}</p>
          </div>
          <button type="button" onClick={schliessen} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>

        {fertig ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-8 w-8" strokeWidth={3} />
            </span>
            <p className="font-extrabold text-tinte">Hinzugefügt zu {fertig}</p>
          </div>
        ) : (
          <>
            {anstehend.length > 0 && (
              <ul className="mb-4 space-y-2">
                {anstehend.map((t) => {
                  const d = datumKurz(t.datum);
                  const drin = t.eintraege.some((e) => e.uebungId === u.id);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        disabled={drin}
                        onClick={() => hinzufuegen(t.id, t.titel || `${d.wochentag} ${d.tag}. ${d.monat}`)}
                        className="flex w-full items-center gap-3 rounded-2xl border-2 border-linie p-2.5 text-left hover:border-primaer disabled:opacity-60"
                      >
                        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primaer-hell text-primaer">
                          <span className="text-[10px] font-extrabold uppercase leading-none">{d.wochentag}</span>
                          <span className="text-lg font-black leading-tight">{d.tag}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-extrabold text-tinte">{t.titel || "Training"}</span>
                          <span className="text-xs text-tinte-leise">
                            {d.tag}. {d.monat} · {t.eintraege.length} Übungen
                          </span>
                        </span>
                        {drin ? (
                          <span className="text-xs font-bold text-emerald-600">schon drin</span>
                        ) : (
                          <Plus className="h-5 w-5 text-primaer" strokeWidth={3} />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="rounded-2xl bg-papier p-3.5">
              <p className="mb-2 text-sm font-extrabold text-tinte">Neues Training anlegen</p>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={datum}
                  onChange={(e) => setDatum(e.target.value)}
                  className={`${eingabeKlasse} py-2`}
                  aria-label="Datum"
                />
                <Knopf onClick={neuesTraining} disabled={!datum} className="shrink-0">
                  Anlegen
                </Knopf>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
