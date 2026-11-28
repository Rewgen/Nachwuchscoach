"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, Plus, Rows3, Search, X } from "lucide-react";
import { ALTERSKLASSEN, farbe, ORTE, STUNDENTEILE } from "@/lib/gestaltung";
import { filterAktiv, uebungenFiltern } from "@/lib/filter";
import { LEERER_FILTER, useSpeicher, type UebungFilter } from "@/lib/speicher";
import type { Uebung } from "@/lib/types";
import { KategorieIcon } from "@/components/KategorieIcon";
import UebungKarte from "@/components/UebungKarte";
import UebungTabelle from "@/components/UebungTabelle";
import ZumTrainingDialog from "@/components/ZumTrainingDialog";
import { KnopfLink, LeerBild, Pille } from "@/components/ui";

const SORTIERUNGEN: { wert: UebungFilter["sortierung"]; label: string }[] = [
  { wert: "neu", label: "Neueste zuerst" },
  { wert: "name", label: "Name A–Z" },
  { wert: "kategorie", label: "Kategorie" },
  { wert: "dauer", label: "Kürzeste zuerst" },
];

export default function UebungenSeite() {
  const { bereit, daten, kategorien, kategorieNachId, filter, setFilter, ansicht, setAnsicht } = useSpeicher();
  const [dialogFuer, setDialogFuer] = useState<Uebung | null>(null);

  const treffer = useMemo(
    () => uebungenFiltern(daten.uebungen, filter, kategorieNachId),
    [daten.uebungen, filter, kategorieNachId]
  );

  if (!bereit) return null;

  const anzahl = daten.uebungen.length;
  const setze = <K extends keyof UebungFilter>(k: K, v: UebungFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));
  const genutzteKategorien = kategorien.filter((k) => daten.uebungen.some((u) => u.kategorien.includes(k.id)));

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-tinte sm:text-4xl">Meine Übungen</h1>
          <p className="mt-1 font-semibold text-tinte-weich">
            {anzahl === 0 ? "Deine Sammlung ist noch leer." : `${anzahl} ${anzahl === 1 ? "Übung" : "Übungen"} in deiner Sammlung`}
          </p>
        </div>
        {anzahl > 0 && (
          <div className="hidden sm:block">
            <KnopfLink href="/uebung/bearbeiten" art="akzent">
              <Plus className="h-5 w-5" strokeWidth={3} />
              Neue Übung
            </KnopfLink>
          </div>
        )}
      </div>

      {anzahl === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-12 text-center">
          <LeerBild className="w-64 max-w-full" />
          <h2 className="mt-4 text-2xl font-black text-tinte">Leg deine erste Übung an</h2>
          <p className="mt-2 max-w-md text-tinte-weich">
            Name, kurze Erklärung, Kategorie, Dauer und Material – fertig. Danach packst du sie mit einem Tipp in dein
            nächstes Training.
          </p>
          <KnopfLink href="/uebung/bearbeiten" art="akzent" groesse="gross" className="mt-6">
            <Plus className="h-5 w-5" strokeWidth={3} />
            Erste Übung anlegen
          </KnopfLink>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-tinte-leise" />
              <input
                type="search"
                value={filter.suche}
                onChange={(e) => setze("suche", e.target.value)}
                placeholder="Übung, Material oder Stichwort suchen"
                className="h-12 w-full rounded-2xl border-2 border-linie bg-white pl-11 pr-3 font-semibold text-tinte placeholder:font-normal placeholder:text-tinte-leise focus:border-primaer focus:outline-none"
              />
            </label>
            <div className="flex rounded-2xl border-2 border-linie bg-white p-1" role="group" aria-label="Ansicht">
              {(
                [
                  ["karten", LayoutGrid, "Karten"],
                  ["tabelle", Rows3, "Tabelle"],
                ] as const
              ).map(([wert, Icon, label]) => (
                <button
                  key={wert}
                  type="button"
                  onClick={() => setAnsicht(wert)}
                  aria-pressed={ansicht === wert}
                  title={label}
                  className={`flex items-center gap-1.5 rounded-xl px-3 text-sm font-extrabold ${
                    ansicht === wert ? "bg-tinte text-white" : "text-tinte-leise hover:text-tinte"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={2.4} />
                  <span className="hidden md:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {genutzteKategorien.length > 0 && (
            <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {genutzteKategorien.map((k) => {
                const aktiv = filter.kategorien.includes(k.id);
                return (
                  <Pille
                    key={k.id}
                    aktiv={aktiv}
                    farbe={farbe(k.farbe)}
                    onClick={() =>
                      setze("kategorien", aktiv ? filter.kategorien.filter((x) => x !== k.id) : [...filter.kategorien, k.id])
                    }
                  >
                    <KategorieIcon icon={k.icon} className="h-4 w-4" />
                    {k.name}
                  </Pille>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Auswahl
              label="Ort"
              wert={filter.ort ?? ""}
              optionen={ORTE.filter((o) => o.wert !== "beides")}
              onChange={(v) => setze("ort", (v || null) as UebungFilter["ort"])}
            />
            <Auswahl
              label="Stundenteil"
              wert={filter.stundenteil ?? ""}
              optionen={STUNDENTEILE}
              onChange={(v) => setze("stundenteil", (v || null) as UebungFilter["stundenteil"])}
            />
            <Auswahl
              label="Alter"
              wert={filter.alter[0] ?? ""}
              optionen={ALTERSKLASSEN}
              onChange={(v) => setze("alter", v ? [v as UebungFilter["alter"][number]] : [])}
            />
            <select
              value={filter.sortierung}
              onChange={(e) => setze("sortierung", e.target.value as UebungFilter["sortierung"])}
              aria-label="Sortierung"
              className="h-9 rounded-full border-2 border-linie bg-white px-3 text-sm font-bold text-tinte-weich focus:border-primaer focus:outline-none"
            >
              {SORTIERUNGEN.map((s) => (
                <option key={s.wert} value={s.wert}>
                  {s.label}
                </option>
              ))}
            </select>
            {filterAktiv(filter) && (
              <button
                type="button"
                onClick={() => setFilter({ ...LEERER_FILTER, sortierung: filter.sortierung })}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-extrabold text-primaer hover:bg-primaer-hell"
              >
                <X className="h-4 w-4" strokeWidth={3} />
                Filter löschen
              </button>
            )}
          </div>

          <div className="mt-6">
            {treffer.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-12 text-center">
                <p className="text-lg font-black text-tinte">Nichts gefunden</p>
                <p className="mt-1 text-tinte-weich">Probier ein anderes Stichwort oder lösche die Filter.</p>
              </div>
            ) : ansicht === "tabelle" ? (
              <UebungTabelle uebungen={treffer} zumTraining={setDialogFuer} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {treffer.map((u) => (
                  <UebungKarte key={u.id} u={u} zumTraining={() => setDialogFuer(u)} />
                ))}
              </div>
            )}
          </div>

          <KnopfLink
            href="/uebung/bearbeiten"
            art="akzent"
            className="print-verbergen fixed bottom-24 right-4 z-20 h-14 w-14 rounded-full !px-0 sm:hidden"
          >
            <Plus className="h-7 w-7" strokeWidth={3} />
            <span className="sr-only">Neue Übung</span>
          </KnopfLink>
        </>
      )}

      {dialogFuer && <ZumTrainingDialog u={dialogFuer} schliessen={() => setDialogFuer(null)} />}
    </div>
  );
}

function Auswahl({
  label,
  wert,
  optionen,
  onChange,
}: {
  label: string;
  wert: string;
  optionen: { wert: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={wert}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`h-9 rounded-full border-2 px-3 text-sm font-bold focus:outline-none ${
        wert ? "border-tinte bg-tinte text-white" : "border-linie bg-white text-tinte-weich"
      }`}
    >
      <option value="">{label}: alle</option>
      {optionen.map((o) => (
        <option key={o.wert} value={o.wert}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
