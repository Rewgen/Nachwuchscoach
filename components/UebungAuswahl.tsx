"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import { uebungenFiltern } from "@/lib/filter";
import { LEERER_FILTER, useSpeicher } from "@/lib/speicher";
import type { Training, Uebung } from "@/lib/types";
import { passung } from "@/lib/vorlagen";
import { KategorieAbzeichen } from "./KategorieIcon";
import { Knopf } from "./ui";

/** Bottom-Sheet: Übungen in einen Baustein legen – passende zuerst. */
export default function UebungAuswahl({
  t,
  bausteinId,
  schliessen,
}: {
  t: Training;
  bausteinId: string;
  schliessen: () => void;
}) {
  const { daten, kategorieNachId, trainingSpeichern } = useSpeicher();
  const [suche, setSuche] = useState("");
  const bs = t.bausteine.find((x) => x.id === bausteinId);

  const { passend, weitere } = useMemo(() => {
    const liste = uebungenFiltern(daten.uebungen, { ...LEERER_FILTER, suche, sortierung: "name" }, kategorieNachId);
    if (!bs) return { passend: [] as Uebung[], weitere: liste };
    const bewertet = liste.map((u) => ({ u, p: passung(u, bs) }));
    return {
      passend: bewertet.filter((x) => x.p > 0).sort((a, b) => b.p - a.p).map((x) => x.u),
      weitere: bewertet.filter((x) => x.p <= 0).map((x) => x.u),
    };
  }, [daten.uebungen, suche, kategorieNachId, bs]);

  if (!bs) return null;

  function umschalten(id: string) {
    if (!bs) return;
    const drin = bs.eintraege.some((e) => e.uebungId === id);
    trainingSpeichern({
      ...t,
      bausteine: t.bausteine.map((x) =>
        x.id === bs.id
          ? {
              ...x,
              eintraege: drin ? x.eintraege.filter((e) => e.uebungId !== id) : [...x.eintraege, { uebungId: id, erledigt: false }],
            }
          : x
      ),
    });
  }

  const zeile = (u: Uebung) => {
    const drin = bs.eintraege.some((e) => e.uebungId === u.id);
    const anderswo = t.bausteine.find((x) => x.id !== bs.id && x.eintraege.some((e) => e.uebungId === u.id));
    return (
      <li key={u.id}>
        <button
          type="button"
          onClick={() => umschalten(u.id)}
          className={`flex w-full items-center gap-3 rounded-2xl border-2 p-2 text-left transition ${
            drin ? "border-primaer bg-primaer-hell" : "border-transparent hover:bg-papier"
          }`}
        >
          <KategorieAbzeichen k={kategorieNachId.get(u.kategorien[0])} groesse={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-extrabold text-tinte">{u.name}</span>
            <span className="block truncate text-xs font-semibold text-tinte-leise">
              {[u.dauer != null ? `${u.dauer} min` : "", anderswo ? `schon in „${anderswo.titel}“` : u.kurz]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              drin ? "bg-primaer text-white" : "bg-papier text-tinte-weich"
            }`}
          >
            {drin ? <Check className="h-4.5 w-4.5" strokeWidth={3} /> : <Plus className="h-4.5 w-4.5" strokeWidth={3} />}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-tinte/40" onClick={schliessen} />
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <h2 className="text-lg font-black text-tinte">{bs.titel}</h2>
            <p className="text-sm text-tinte-weich">Übungen auswählen</p>
          </div>
          <button type="button" onClick={schliessen} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 pb-3 pt-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-tinte-leise" />
            <input
              type="search"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
              placeholder="Suchen"
              className="h-11 w-full rounded-2xl border-2 border-linie pl-11 pr-3 font-semibold focus:border-primaer focus:outline-none"
            />
          </label>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-3">
          {daten.uebungen.length === 0 && (
            <p className="py-8 text-center text-tinte-weich">
              Noch keine Übungen.{" "}
              <Link href="/uebung/bearbeiten" className="font-extrabold text-primaer">
                Erste anlegen
              </Link>
            </p>
          )}
          {passend.length > 0 && (
            <>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-akzent-dunkel">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.6} />
                Passt zum Baustein
              </h3>
              <ul className="mb-4 space-y-1.5">{passend.map(zeile)}</ul>
            </>
          )}
          {weitere.length > 0 && (
            <>
              {passend.length > 0 && (
                <h3 className="mb-1.5 text-xs font-black uppercase tracking-wider text-tinte-leise">Weitere Übungen</h3>
              )}
              <ul className="space-y-1.5">{weitere.map(zeile)}</ul>
            </>
          )}
        </div>
        <div className="border-t-2 border-linie p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Knopf onClick={schliessen} className="w-full">
            Fertig · {bs.eintraege.length} {bs.eintraege.length === 1 ? "Übung" : "Übungen"}
          </Knopf>
        </div>
      </div>
    </div>
  );
}
