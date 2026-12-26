"use client";

import { Check } from "lucide-react";
import { beteiligung, gruppeAm, istErfasst, istMitgliedAm, kinderFuerTermin, kindName, mitglieder, status, terminZahlen } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Gruppe } from "@/lib/types";

/** Überblick wie in der Excel-Liste: Kinder in Zeilen, eingetragene Termine in Spalten. */
export default function AnwesenheitTabelle({ gruppe, heute }: { gruppe: Gruppe; heute: string }) {
  const { daten } = useSpeicher();
  const termine = daten.termine
    .filter((t) => (t.gruppeId === gruppe.id || t.gruppeId === null) && t.datum <= heute && istErfasst(t))
    .sort((a, b) => b.datum.localeCompare(a.datum))
    .slice(0, 12)
    .reverse();
  if (termine.length === 0) return null;

  const kinder = mitglieder(daten)
    .filter((k) => gruppeAm(k, heute) === gruppe.id)
    .sort((a, b) => kindName(a).localeCompare(kindName(b), "de"));

  return (
    <section className="overflow-hidden rounded-3xl border-2 border-linie bg-white">
      <h2 className="px-4 pt-3.5 font-black text-tinte">Übersicht {gruppe.name}</h2>
      <div className="overflow-x-auto p-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs font-extrabold text-tinte-leise">
              <th className="sticky left-0 bg-white px-2 py-2 text-left">Kind</th>
              {termine.map((t) => (
                <th key={t.id} className="px-1.5 py-2 text-center tabular" title={t.titel || "Training"}>
                  {Number(t.datum.slice(8))}.{Number(t.datum.slice(5, 7))}.
                </th>
              ))}
              <th className="px-2 py-2 text-right">Trainings</th>
            </tr>
          </thead>
          <tbody>
            {kinder.map((k) => {
              const b = beteiligung(daten, k, heute);
              return (
                <tr key={k.id} className="border-t border-linie">
                  <th className="sticky left-0 max-w-40 truncate bg-white px-2 py-1.5 text-left font-bold text-tinte">{kindName(k)}</th>
                  {termine.map((t) => {
                    const s = status(t, k.id);
                    const erwartet = s || (istMitgliedAm(k, t.datum) && kinderFuerTermin(daten, t).includes(k));
                    return (
                      <td key={t.id} className="px-1.5 py-1.5 text-center">
                        {s === "da" ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" strokeWidth={3.4} aria-label="da" />
                        ) : s === "entschuldigt" ? (
                          <span className="font-black text-amber-600" title="entschuldigt">
                            E
                          </span>
                        ) : erwartet ? (
                          <span className="text-tinte-leise" title="gefehlt">
                            –
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-right font-extrabold text-tinte tabular">
                    {b.gesamt > 0 ? `${b.da}/${b.gesamt}` : ""}
                  </td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-linie text-xs font-extrabold text-tinte-weich">
              <th className="sticky left-0 bg-white px-2 py-2 text-left">Anwesend</th>
              {termine.map((t) => (
                <td key={t.id} className="px-1.5 py-2 text-center tabular">
                  {terminZahlen(daten, t).da}
                </td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
