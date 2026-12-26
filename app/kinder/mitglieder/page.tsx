"use client";

import { useState } from "react";
import { Cake, Plus, Search, Shirt } from "lucide-react";
import { tagMonat } from "@/lib/datum";
import { alterAm } from "@/lib/geburtstage";
import { heuteIso, neueId } from "@/lib/gestaltung";
import { beteiligung, gruppeAm, gruppenSortiert, jahrgaenge, kindName, leeresKind, mitglieder } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Kind } from "@/lib/types";
import KindDialog from "@/components/kinder/KindDialog";
import KindKreis, { GruppenMarke } from "@/components/kinder/KindKreis";
import WechselKarte from "@/components/kinder/WechselKarte";
import { Knopf, Pille } from "@/components/ui";

const SORTIERUNGEN = [
  { wert: "name", label: "Vorname" },
  { wert: "nachname", label: "Nachname" },
  { wert: "alter", label: "Jüngste zuerst" },
  { wert: "geburtstag", label: "Geburtstag im Jahr" },
] as const;
type Sortierung = (typeof SORTIERUNGEN)[number]["wert"];

export default function MitgliederSeite() {
  const { daten } = useSpeicher();
  const [suche, setSuche] = useState("");
  const [gruppeId, setGruppeId] = useState<string | null>(null);
  const [sortierung, setSortierung] = useState<Sortierung>("name");
  const [dialog, setDialog] = useState<{ kind: Kind; neu: boolean } | null>(null);

  const heute = heuteIso();
  const gruppen = gruppenSortiert(daten.gruppen);
  const alle = mitglieder(daten);
  const vergleich: Record<Sortierung, (a: Kind, b: Kind) => number> = {
    name: () => 0,
    nachname: (a, b) => a.nachname.localeCompare(b.nachname, "de"),
    alter: (a, b) => (b.geburtstag ?? b.jahrgang).localeCompare(a.geburtstag ?? a.jahrgang),
    geburtstag: (a, b) => (a.geburtstag?.slice(5) ?? "99").localeCompare(b.geburtstag?.slice(5) ?? "99"),
  };
  const liste = alle
    .filter((k) => !gruppeId || gruppeAm(k, heute) === gruppeId)
    .filter((k) => `${kindName(k)} ${k.kontaktName}`.toLowerCase().includes(suche.trim().toLowerCase()))
    .sort((a, b) => vergleich[sortierung](a, b) || kindName(a).localeCompare(kindName(b), "de"));

  function anlegen() {
    const kind = leeresKind("mitglied", neueId("m"), Date.now(), heute);
    setDialog({ neu: true, kind: { ...kind, gruppen: gruppeId ? [{ gruppeId, ab: null }] : [] } });
  }

  return (
    <div className="space-y-4">
      <WechselKarte heute={heute} />
      <div className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-tinte-leise" />
          <input
            type="search"
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            placeholder="Kind suchen"
            aria-label="Kind suchen"
            className="h-12 w-full rounded-2xl border-2 border-linie bg-white pl-11 pr-3 font-semibold text-tinte placeholder:font-normal placeholder:text-tinte-leise focus:border-primaer focus:outline-none"
          />
        </label>
        <Knopf art="akzent" onClick={anlegen} className="!h-12 shrink-0">
          <Plus className="h-5 w-5" strokeWidth={3} />
          Mitglied
        </Knopf>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Pille aktiv={gruppeId === null} onClick={() => setGruppeId(null)}>
          Alle {alle.length}
        </Pille>
        {gruppen.map((g) => (
          <Pille key={g.id} aktiv={gruppeId === g.id} onClick={() => setGruppeId(gruppeId === g.id ? null : g.id)}>
            {g.name} {alle.filter((k) => gruppeAm(k, heute) === g.id).length}
          </Pille>
        ))}
        <select
          value={sortierung}
          onChange={(e) => setSortierung(e.target.value as Sortierung)}
          aria-label="Sortierung"
          className="ml-auto h-9 rounded-full border-2 border-linie bg-white px-3 text-sm font-bold text-tinte-weich focus:border-primaer focus:outline-none"
        >
          {SORTIERUNGEN.map((s) => (
            <option key={s.wert} value={s.wert}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {liste.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-10 text-center text-tinte-weich">
          {alle.length === 0 ? "Noch keine Mitglieder eingetragen." : "Kein Kind gefunden."}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {liste.map((k) => {
            const g = gruppeAm(k, heute);
            const b = beteiligung(daten, k, heute);
            return (
              <li key={k.id}>
                <button
                  type="button"
                  onClick={() => setDialog({ kind: k, neu: false })}
                  className="flex w-full items-center gap-3 rounded-2xl border-2 border-linie bg-white p-2.5 pr-4 text-left hover:border-linie-stark"
                >
                  <KindKreis k={k} gruppen={daten.gruppen} gruppeId={g} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-extrabold text-tinte">{kindName(k)}</span>
                      <GruppenMarke gruppen={daten.gruppen} gruppeId={g} />
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs font-bold text-tinte-weich">
                      {k.geburtstag ? (
                        <span className="inline-flex items-center gap-1">
                          <Cake className="h-3.5 w-3.5 text-tinte-leise" strokeWidth={2.4} />
                          {tagMonat(k.geburtstag)} {k.geburtstag.slice(0, 4)}, {alterAm(k.geburtstag, heute)} Jahre
                        </span>
                      ) : (
                        <span className="text-amber-700">
                          Geburtstag fehlt{jahrgaenge(k).length > 0 && `, Jahrgang ${k.jahrgang}`}
                        </span>
                      )}
                      {(k.trikot || k.trikotGroesse) && (
                        <span className={`inline-flex items-center gap-1 ${k.trikot === "fehlt" ? "text-amber-700" : ""}`}>
                          <Shirt className="h-3.5 w-3.5 text-tinte-leise" strokeWidth={2.4} />
                          {[k.trikotGroesse, k.trikot && k.trikot !== "vorhanden" && k.trikot].filter(Boolean).join(" ") || "vorhanden"}
                        </span>
                      )}
                    </span>
                  </span>
                  {b.gesamt > 0 && (
                    <span className="shrink-0 text-right">
                      <span className="block font-black text-tinte tabular">
                        {b.da}/{b.gesamt}
                      </span>
                      <span className="block text-[11px] font-bold text-tinte-leise">Trainings</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {dialog && (
        <KindDialog key={dialog.kind.id} kind={dialog.kind} neu={dialog.neu} heute={heute} schliessen={() => setDialog(null)} />
      )}
    </div>
  );
}
