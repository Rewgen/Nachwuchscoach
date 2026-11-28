"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Clock, Plus } from "lucide-react";
import { datumKurz, heuteIso, neueId } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import { gesamtDauer } from "@/lib/training";
import type { Training } from "@/lib/types";
import { eingabeKlasse, Knopf, LeerBild } from "@/components/ui";

export default function TrainingsSeite() {
  const router = useRouter();
  const { bereit, daten, uebungNachId, trainingSpeichern } = useSpeicher();
  const [datum, setDatum] = useState(heuteIso(1));

  if (!bereit) return null;

  const heute = heuteIso();
  const anstehend = daten.trainings.filter((t) => t.datum >= heute).sort((a, b) => a.datum.localeCompare(b.datum));
  const vergangen = daten.trainings.filter((t) => t.datum < heute).sort((a, b) => b.datum.localeCompare(a.datum));

  function anlegen() {
    const jetzt = Date.now();
    const id = neueId("t");
    trainingSpeichern({ id, datum, titel: "", notiz: "", eintraege: [], gepackt: [], erstellt: jetzt, geaendert: jetzt });
    router.push(`/training?id=${id}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-black tracking-tight text-tinte sm:text-4xl">Trainings</h1>
      <p className="mt-1 font-semibold text-tinte-weich">Plane dein nächstes Training – mit Packliste für den Tag.</p>

      <div className="mt-6 flex flex-col gap-3 rounded-3xl border-2 border-linie bg-white p-4 sm:flex-row sm:items-center">
        <span className="font-black text-tinte">Neues Training am</span>
        <input type="date" value={datum} onChange={(e) => setDatum(e.target.value)} className={`${eingabeKlasse} sm:w-48`} aria-label="Datum" />
        <Knopf art="akzent" onClick={anlegen} disabled={!datum} className="sm:ml-auto">
          <Plus className="h-5 w-5" strokeWidth={3} />
          Anlegen
        </Knopf>
      </div>

      {daten.trainings.length === 0 ? (
        <div className="mt-8 flex flex-col items-center text-center">
          <LeerBild className="w-56 opacity-90" />
          <p className="mt-3 text-lg font-black text-tinte">Noch kein Training geplant</p>
          <p className="mt-1 max-w-sm text-tinte-weich">
            Leg oben ein Training an oder tippe bei einer Übung auf „Training“.
          </p>
        </div>
      ) : (
        <>
          <Abschnitt titel="Anstehend" leer="Kein anstehendes Training.">
            {anstehend.map((t) => (
              <TrainingZeile key={t.id} t={t} dauer={gesamtDauer(t, uebungNachId)} hervorgehoben={t === anstehend[0]} />
            ))}
          </Abschnitt>
          {vergangen.length > 0 && (
            <Abschnitt titel="Vergangen">
              {vergangen.map((t) => (
                <TrainingZeile key={t.id} t={t} dauer={gesamtDauer(t, uebungNachId)} />
              ))}
            </Abschnitt>
          )}
        </>
      )}
    </div>
  );
}

function Abschnitt({ titel, leer, children }: { titel: string; leer?: string; children: React.ReactNode[] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-tinte-leise">{titel}</h2>
      {children.length === 0 ? <p className="text-tinte-weich">{leer}</p> : <ul className="space-y-2.5">{children}</ul>}
    </section>
  );
}

function TrainingZeile({ t, dauer, hervorgehoben = false }: { t: Training; dauer: number; hervorgehoben?: boolean }) {
  const d = datumKurz(t.datum);
  const erledigt = t.eintraege.filter((e) => e.erledigt).length;
  return (
    <li>
      <Link
        href={`/training?id=${t.id}`}
        className={`flex items-center gap-4 rounded-3xl border-2 bg-white p-3 pr-4 transition hover:-translate-y-0.5 ${
          hervorgehoben ? "border-primaer" : "border-linie hover:border-linie-stark"
        }`}
      >
        <span
          className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl ${
            hervorgehoben ? "bg-primaer text-white" : "bg-papier text-tinte"
          }`}
        >
          <span className="text-[11px] font-extrabold uppercase leading-none opacity-80">{d.wochentag}</span>
          <span className="text-2xl font-black leading-tight">{d.tag}</span>
          <span className="text-[11px] font-extrabold leading-none opacity-80">{d.monat}</span>
        </span>
        <span className="min-w-0 flex-1">
          {hervorgehoben && <span className="text-xs font-black uppercase tracking-wide text-primaer">Nächstes Training</span>}
          <span className="block truncate text-lg font-black text-tinte">{t.titel || "Training"}</span>
          <span className="flex flex-wrap items-center gap-x-3 text-sm font-bold text-tinte-leise">
            <span>
              {t.eintraege.length} {t.eintraege.length === 1 ? "Übung" : "Übungen"}
            </span>
            {dauer > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {dauer} min
              </span>
            )}
            {erledigt > 0 && <span className="text-emerald-600">{erledigt} erledigt</span>}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 text-tinte-leise" strokeWidth={3} />
      </Link>
    </li>
  );
}
