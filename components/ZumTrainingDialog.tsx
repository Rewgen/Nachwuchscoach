"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { datumKurz, heuteIso } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Training, Uebung } from "@/lib/types";
import { alleEintraege, passenderBaustein } from "@/lib/vorlagen";
import NeuesTrainingDialog from "./NeuesTrainingDialog";

/** Wählt ein anstehendes Training (oder legt eins an) und fügt die Übung in den passenden Baustein ein. */
export default function ZumTrainingDialog({ u, schliessen }: { u: Uebung; schliessen: () => void }) {
  const { daten, zumTraining } = useSpeicher();
  const [fertig, setFertig] = useState<{ training: string; baustein: string | null } | null>(null);
  const [neu, setNeu] = useState(false);

  const anstehend = daten.trainings
    .filter((t) => t.datum >= heuteIso())
    .sort((a, b) => a.datum.localeCompare(b.datum));

  function hinzufuegen(t: Training) {
    const d = datumKurz(t.datum);
    const baustein = zumTraining(t.id, u.id);
    setFertig({ training: t.titel || `${d.wochentag} ${d.tag}. ${d.monat}`, baustein });
    setTimeout(schliessen, 1100);
  }

  if (neu) {
    return (
      <NeuesTrainingDialog
        titel="Neues Training für diese Übung"
        schliessen={() => setNeu(false)}
        angelegt={(t) => {
          setNeu(false);
          // Training liegt erst nach dem nächsten Render im Speicher.
          setTimeout(() => hinzufuegen(t), 0);
        }}
      />
    );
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
            <p className="font-extrabold text-tinte">Hinzugefügt zu {fertig.training}</p>
            {fertig.baustein && <p className="text-sm text-tinte-weich">Baustein „{fertig.baustein}“</p>}
          </div>
        ) : (
          <>
            {anstehend.length > 0 && (
              <ul className="mb-4 space-y-2">
                {anstehend.map((t) => {
                  const d = datumKurz(t.datum);
                  const drin = alleEintraege(t).some((e) => e.uebungId === u.id);
                  const ziel = passenderBaustein(t, u);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        disabled={drin}
                        onClick={() => hinzufuegen(t)}
                        className="flex w-full items-center gap-3 rounded-2xl border-2 border-linie p-2.5 text-left hover:border-primaer disabled:opacity-60"
                      >
                        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primaer-hell text-primaer">
                          <span className="text-[10px] font-extrabold uppercase leading-none">{d.wochentag}</span>
                          <span className="text-lg font-black leading-tight">{d.tag}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-extrabold text-tinte">{t.titel || "Training"}</span>
                          <span className="block truncate text-xs text-tinte-leise">
                            {ziel ? `→ ${ziel.titel}` : `${d.tag}. ${d.monat}`}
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
            <button
              type="button"
              onClick={() => setNeu(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-linie-stark py-3 font-extrabold text-tinte-weich hover:border-primaer hover:text-primaer"
            >
              <Plus className="h-5 w-5" strokeWidth={3} />
              Neues Training anlegen
            </button>
          </>
        )}
      </div>
    </div>
  );
}
