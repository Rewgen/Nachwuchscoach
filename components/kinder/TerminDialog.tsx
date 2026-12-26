"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { neueId } from "@/lib/gestaltung";
import { gruppenSortiert, neuerTermin, regelTerminId } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Gruppe, Termin } from "@/lib/types";
import Dialog from "@/components/Dialog";
import { eingabeKlasse, Feld, Knopf, Pille } from "@/components/ui";

/** Zusätzliches Training oder Sondertermin (Ausflug, Sportabzeichenfest …). */
export default function TerminDialog({
  vorhanden,
  gruppe,
  heute,
  schliessen,
  gespeichert,
}: {
  vorhanden?: Termin;
  gruppe: Gruppe;
  heute: string;
  schliessen: () => void;
  gespeichert: (t: Termin | null) => void;
}) {
  const { daten, terminSpeichern, terminLoeschen } = useSpeicher();
  const [t, setT] = useState<Termin>(
    () => vorhanden ?? neuerTermin({ id: neueId("s"), gruppeId: null, datum: heute, art: "event" })
  );
  const setze = (teil: Partial<Termin>) => setT((alt) => ({ ...alt, ...teil }));

  function speichern() {
    let fertig: Termin = { ...t, titel: t.titel.trim() };
    if (!vorhanden && fertig.art === "training") {
      // Gleiche ID wie ein Regeltermin, damit am selben Tag nichts doppelt entsteht.
      const id = regelTerminId(fertig.gruppeId ?? gruppe.id, fertig.datum);
      fertig = daten.termine.find((x) => x.id === id) ?? { ...fertig, id, gruppeId: fertig.gruppeId ?? gruppe.id };
      fertig = { ...fertig, abgesagt: false };
    }
    terminSpeichern(fertig);
    gespeichert(fertig);
  }

  // Datum und Gruppe eines Trainings stecken in seiner ID; ändern heißt löschen und neu anlegen.
  const festgelegt = Boolean(vorhanden) && t.art === "training";
  const unvollstaendig = !t.datum || (t.art === "event" && !t.titel.trim());

  return (
    <Dialog
      titel={vorhanden ? "Termin bearbeiten" : "Neuer Termin"}
      schliessen={schliessen}
      fuss={
        <>
          {vorhanden && (
            <Knopf
              art="gefahr"
              onClick={() => {
                if (!confirm(`„${t.titel || "Training"}“ mit allen Einträgen löschen?`)) return;
                terminLoeschen(t.id);
                gespeichert(null);
              }}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.6} />
              Löschen
            </Knopf>
          )}
          <Knopf onClick={speichern} disabled={unvollstaendig} className="flex-1">
            Speichern
          </Knopf>
        </>
      }
    >
      {!vorhanden && (
        <Feld label="Was ist es?">
          <div className="flex flex-wrap gap-2">
            <Pille aktiv={t.art === "event"} onClick={() => setze({ art: "event", gruppeId: null })}>
              Sondertermin
            </Pille>
            <Pille aktiv={t.art === "training"} onClick={() => setze({ art: "training", gruppeId: gruppe.id, datumOffen: false })}>
              Zusätzliches Training
            </Pille>
          </div>
        </Feld>
      )}
      {t.art === "event" && (
        <Feld label="Name">
          <input
            value={t.titel}
            onChange={(e) => setze({ titel: e.target.value })}
            placeholder="z. B. Sportabzeichenfest"
            className={eingabeKlasse}
            aria-label="Name des Termins"
          />
        </Feld>
      )}
      <Feld label="Datum">
        <input
          type="date"
          value={t.datum}
          onChange={(e) => setze({ datum: e.target.value })}
          disabled={festgelegt}
          className={`${eingabeKlasse} disabled:text-tinte-leise`}
          aria-label="Datum"
        />
        {t.art === "event" && (
          <label className="mt-2 flex cursor-pointer items-center gap-2.5 text-sm font-bold text-tinte-weich">
            <input
              type="checkbox"
              checked={t.datumOffen}
              onChange={(e) => setze({ datumOffen: e.target.checked })}
              className="h-5 w-5 accent-[#2f6feb]"
            />
            Datum steht noch nicht fest
          </label>
        )}
      </Feld>
      {!festgelegt && (
        <Feld label="Für wen?">
          <div className="flex flex-wrap gap-2">
            {t.art === "event" && (
              <Pille aktiv={t.gruppeId === null} onClick={() => setze({ gruppeId: null })}>
                Alle Gruppen
              </Pille>
            )}
            {gruppenSortiert(daten.gruppen).map((g) => (
              <Pille key={g.id} aktiv={t.gruppeId === g.id} onClick={() => setze({ gruppeId: g.id })}>
                {g.name}
              </Pille>
            ))}
          </div>
        </Feld>
      )}
    </Dialog>
  );
}
