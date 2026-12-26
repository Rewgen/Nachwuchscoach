"use client";

import { useState } from "react";
import { Mail, Phone, Plus, UserPlus } from "lucide-react";
import { datumMittel } from "@/lib/datum";
import { heuteIso, neueId } from "@/lib/gestaltung";
import { alterAm } from "@/lib/geburtstage";
import { gruppenSortiert, kindName, leeresKind, passendeGruppe, warteliste } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Kind } from "@/lib/types";
import KindDialog from "@/components/kinder/KindDialog";
import { GruppenMarke } from "@/components/kinder/KindKreis";
import { Knopf, Pille } from "@/components/ui";

export default function WartelisteSeite() {
  const { daten } = useSpeicher();
  const [gruppeId, setGruppeId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: Kind; neu?: boolean; aufnahme?: boolean } | null>(null);

  const heute = heuteIso();
  const alle = warteliste(daten).map((kind, i) => ({ kind, platz: i + 1, gruppe: passendeGruppe(kind, daten.gruppen, heute) }));
  const liste = alle.filter((e) => !gruppeId || e.gruppe?.id === gruppeId);

  function aufnehmen(k: Kind) {
    const g = passendeGruppe(k, daten.gruppen, heute);
    setDialog({
      aufnahme: true,
      kind: { ...k, status: "mitglied", seit: heute, gruppen: g ? [{ gruppeId: g.id, ab: null }] : [] },
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {alle.length > 0 && (
          <>
            <Pille aktiv={gruppeId === null} onClick={() => setGruppeId(null)}>
              Alle {alle.length}
            </Pille>
            {gruppenSortiert(daten.gruppen).map((g) => (
              <Pille key={g.id} aktiv={gruppeId === g.id} onClick={() => setGruppeId(gruppeId === g.id ? null : g.id)}>
                passt zu {g.name} {alle.filter((e) => e.gruppe?.id === g.id).length}
              </Pille>
            ))}
          </>
        )}
        <Knopf
          art="akzent"
          className="w-full sm:ml-auto sm:w-auto"
          onClick={() => setDialog({ neu: true, kind: leeresKind("warteliste", neueId("w"), Date.now(), heute) })}
        >
          <Plus className="h-5 w-5" strokeWidth={3} />
          Auf die Warteliste setzen
        </Knopf>
      </div>

      {liste.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-10 text-center text-tinte-weich">
          {alle.length === 0
            ? "Die Warteliste ist leer. Kommt jemand vorbei, reichen für den Anfang ein Name und eine Telefonnummer."
            : "In dieser Altersgruppe wartet gerade niemand."}
        </p>
      ) : (
        <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {liste.map(({ kind: k, platz, gruppe }) => (
            <li key={k.id} className="flex flex-col rounded-3xl border-2 border-linie bg-white p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tinte text-sm font-black text-white tabular" title={`Platz ${platz}`}>
                  {platz}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="flex flex-wrap items-center gap-2 text-lg font-black leading-tight text-tinte">
                    {kindName(k)}
                    <GruppenMarke gruppen={daten.gruppen} gruppeId={gruppe?.id ?? null} />
                  </h2>
                  <p className="text-sm font-bold text-tinte-weich">
                    {[
                      k.geburtstag ? `${alterAm(k.geburtstag, heute)} Jahre` : k.jahrgang && `Jahrgang ${k.jahrgang}`,
                      k.kontaktAm && `Kontakt am ${datumMittel(k.kontaktAm, heute)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              {(k.kontaktName || k.telefon || k.email) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  {k.kontaktName && <span className="font-extrabold text-tinte">{k.kontaktName}</span>}
                  {k.telefon && (
                    <a href={`tel:${k.telefon.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-primaer-hell px-3 py-1.5 font-extrabold text-primaer-dunkel">
                      <Phone className="h-4 w-4" strokeWidth={2.6} />
                      {k.telefon}
                    </a>
                  )}
                  {k.email && (
                    <a href={`mailto:${k.email}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-primaer-hell px-3 py-1.5 font-extrabold text-primaer-dunkel">
                      <Mail className="h-4 w-4 shrink-0" strokeWidth={2.6} />
                      <span className="truncate">{k.email}</span>
                    </a>
                  )}
                </div>
              )}
              {k.notiz && <p className="mt-2 whitespace-pre-line text-sm text-tinte-weich">{k.notiz}</p>}
              <div className="mt-auto flex gap-2 pt-3">
                <Knopf groesse="klein" onClick={() => aufnehmen(k)}>
                  <UserPlus className="h-4 w-4" strokeWidth={2.6} />
                  Aufnehmen
                </Knopf>
                <Knopf art="weiss" groesse="klein" onClick={() => setDialog({ kind: k })}>
                  Bearbeiten
                </Knopf>
              </div>
            </li>
          ))}
        </ol>
      )}

      {dialog && (
        <KindDialog
          key={dialog.kind.id + dialog.kind.status}
          kind={dialog.kind}
          neu={dialog.neu}
          aufnahme={dialog.aufnahme}
          heute={heute}
          schliessen={() => setDialog(null)}
        />
      )}
    </div>
  );
}
