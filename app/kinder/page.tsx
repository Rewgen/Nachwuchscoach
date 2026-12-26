"use client";

import { useEffect, useState } from "react";
import { plusTage, wochentag } from "@/lib/datum";
import { trainingsfrei } from "@/lib/ferien";
import { heuteIso } from "@/lib/gestaltung";
import { gruppenSortiert, kalender, mitglieder, naechsterTermin } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Termin } from "@/lib/types";
import AnwesenheitTabelle from "@/components/kinder/AnwesenheitTabelle";
import GeburtstagsKarte from "@/components/kinder/GeburtstagsKarte";
import TerminDialog from "@/components/kinder/TerminDialog";
import TerminKarte from "@/components/kinder/TerminKarte";
import TerminListe from "@/components/kinder/TerminListe";
import WechselKarte from "@/components/kinder/WechselKarte";
import { KnopfLink, LeerBild } from "@/components/ui";

const GRUPPE = "nwc2-gruppe";

export default function AnwesenheitSeite() {
  const { daten } = useSpeicher();
  const [gruppeId, setGruppeId] = useState<string | null>(null);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ termin?: Termin } | null>(null);
  useEffect(() => setGruppeId(localStorage.getItem(GRUPPE)), []);

  const heute = heuteIso();
  const gruppen = gruppenSortiert(daten.gruppen);
  const gruppe = gruppen.find((g) => g.id === gruppeId) ?? gruppen[0];

  if (mitglieder(daten).length === 0 || !gruppe) {
    return (
      <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-12 text-center">
        <LeerBild className="w-56 max-w-full" />
        <h2 className="mt-4 text-2xl font-black text-tinte">Noch keine Mitglieder</h2>
        <p className="mt-2 max-w-md text-tinte-weich">
          Trag deine Kinder ein oder lies die Import-Datei ein. Danach kannst du hier abhaken, wer im Training ist.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <KnopfLink href="/kinder/mitglieder" art="akzent">
            Mitglieder eintragen
          </KnopfLink>
          <KnopfLink href="/einstellungen#backup" art="weiss">
            Datei einlesen
          </KnopfLink>
        </div>
      </div>
    );
  }

  const naechster = naechsterTermin(daten, gruppe, heute);
  const termine = kalender(daten, gruppe, plusTage(heute, -370), plusTage(heute, 370)).flatMap((e) =>
    e.typ === "termin" ? [e.termin] : []
  );
  const aktuell = termine.find((t) => t.id === gewaehlt) ?? naechster ?? termine[termine.length - 1];
  const i = aktuell ? termine.findIndex((t) => t.id === aktuell.id) : -1;
  const waehlen = (t: Termin | undefined) => t && setGewaehlt(t.id);
  const vonHand = (t: Termin) =>
    t.art === "event" || wochentag(t.datum) !== gruppe.wochentag || trainingsfrei(t.datum) !== null;

  return (
    <div className="space-y-4">
      <GeburtstagsKarte heute={heute} />

      {gruppen.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Gruppe">
          {gruppen.map((g) => {
            const aktiv = g.id === gruppe.id;
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={aktiv}
                onClick={() => {
                  localStorage.setItem(GRUPPE, g.id);
                  setGruppeId(g.id);
                  setGewaehlt(null);
                }}
                className={`flex h-12 min-w-24 flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-5 text-lg font-black sm:flex-none ${
                  aktiv ? "border-primaer bg-primaer text-white" : "border-linie bg-white text-tinte-weich hover:border-linie-stark"
                }`}
              >
                {g.name}
                {g.uhrzeit && <span className="text-sm font-bold opacity-80 tabular">{g.uhrzeit}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {aktuell && (
            <TerminKarte
              t={aktuell}
              gruppe={gruppe}
              heute={heute}
              naechster={aktuell.id === naechster?.id}
              zurueck={i > 0 ? () => waehlen(termine[i - 1]) : undefined}
              vor={i >= 0 && i < termine.length - 1 ? () => waehlen(termine[i + 1]) : undefined}
              bearbeiten={vonHand(aktuell) ? () => setDialog({ termin: aktuell }) : undefined}
            />
          )}
          <WechselKarte heute={heute} />
          <AnwesenheitTabelle gruppe={gruppe} heute={heute} />
        </div>
        <TerminListe
          gruppe={gruppe}
          heute={heute}
          gewaehlt={aktuell?.id}
          waehlen={(t) => {
            waehlen(t);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          neu={() => setDialog({})}
        />
      </div>

      {dialog && (
        <TerminDialog
          vorhanden={dialog.termin}
          gruppe={gruppe}
          heute={heute}
          schliessen={() => setDialog(null)}
          gespeichert={(t) => {
            setDialog(null);
            setGewaehlt(t?.id ?? null);
          }}
        />
      )}
    </div>
  );
}
