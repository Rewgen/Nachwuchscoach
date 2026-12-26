"use client";

import { Cake, Check, ChevronLeft, ChevronRight, Pencil, RotateCcw, XCircle } from "lucide-react";
import { plusTage, tagMonat } from "@/lib/datum";
import { geburtstageZwischen } from "@/lib/geburtstage";
import { datumLang } from "@/lib/gestaltung";
import { gruppeAm, kinderFuerTermin, kindName, status, terminZahlen } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Gruppe, Termin } from "@/lib/types";
import { eingabeKlasse, Knopf } from "@/components/ui";
import KindKreis from "./KindKreis";

/** Anwesenheit für einen Termin: Zeile antippen = da, daneben „Entschuldigt“. */
export default function TerminKarte({
  t,
  gruppe,
  heute,
  naechster,
  zurueck,
  vor,
  bearbeiten,
}: {
  t: Termin;
  gruppe: Gruppe;
  heute: string;
  naechster: boolean;
  zurueck?: () => void;
  vor?: () => void;
  /** Nur bei Terminen, die von Hand angelegt wurden. */
  bearbeiten?: () => void;
}) {
  const { daten, anwesenheitSetzen, terminSpeichern } = useSpeicher();
  const kinder = kinderFuerTermin(daten, t);
  const zahlen = terminZahlen(daten, t);
  const zukunft = t.datum > heute;
  const offen = kinder.filter((k) => !status(t, k.id));
  const geburtstage = new Map(
    geburtstageZwischen(daten, plusTage(t.datum, -13), t.datum).map((g) => [g.kind.id, g] as const)
  );

  const rang = t.datum === heute ? "Heute" : naechster ? "Nächster Termin" : zukunft ? "Geplant" : "Vergangen";
  const titel = t.titel || `Training ${t.gruppeId ? gruppe.name : ""}`.trim();

  return (
    <section className="overflow-hidden rounded-3xl border-2 border-linie bg-white">
      <div className="flex items-center gap-1 border-b-2 border-linie px-2 py-3.5">
        <Pfeil onClick={zurueck} label="Voriger Termin">
          <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
        </Pfeil>
        <div className="min-w-0 flex-1 text-center">
          <p className={`text-xs font-black ${t.datum === heute ? "text-akzent-dunkel" : "text-tinte-leise"}`}>
            {rang} · {titel}
          </p>
          <h2 className="text-xl font-black leading-tight text-tinte sm:text-2xl">
            {t.datumOffen ? "Datum noch offen" : datumLang(t.datum)}
          </h2>
          <p className="text-sm font-bold text-tinte-weich">
            {t.datumOffen
              ? `voraussichtlich um den ${tagMonat(t.datum)}`
              : t.art === "training" && gruppe.uhrzeit
                ? `${gruppe.uhrzeit} Uhr`
                : ""}
          </p>
        </div>
        <Pfeil onClick={vor} label="Nächster Termin">
          <ChevronRight className="h-6 w-6" strokeWidth={2.6} />
        </Pfeil>
      </div>

      {t.abgesagt ? (
        <div className="px-5 py-10 text-center">
          <XCircle className="mx-auto h-10 w-10 text-red-500" strokeWidth={2.2} />
          <p className="mt-2 text-lg font-black text-tinte">Fällt aus</p>
          {t.notiz && <p className="text-tinte-weich">{t.notiz}</p>}
          <Knopf art="weiss" className="mt-4" onClick={() => terminSpeichern({ ...t, abgesagt: false })}>
            <RotateCcw className="h-4 w-4" strokeWidth={2.6} />
            Findet doch statt
          </Knopf>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-3.5">
            {zukunft ? (
              <p className="font-bold text-tinte-weich">
                <span className="text-2xl font-black text-tinte tabular">{zahlen.gesamt - zahlen.entschuldigt}</span> von{" "}
                {zahlen.gesamt} erwartet
              </p>
            ) : (
              <p className="font-bold text-tinte-weich" aria-live="polite">
                <span className="text-2xl font-black text-emerald-700 tabular">{zahlen.da}</span> von {zahlen.gesamt} da
                {zahlen.entschuldigt > 0 && <> · {zahlen.entschuldigt} entschuldigt</>}
              </p>
            )}
            {!zukunft && offen.length > 0 && kinder.length > 1 && (
              <Knopf art="weiss" groesse="klein" className="ml-auto" onClick={() => anwesenheitSetzen(t, offen.map((k) => k.id), "da")}>
                <Check className="h-4 w-4" strokeWidth={3} />
                {offen.length === kinder.length ? "Alle da" : "Rest ist da"}
              </Knopf>
            )}
          </div>

          {kinder.length === 0 ? (
            <p className="px-5 py-8 text-center text-tinte-weich">In dieser Gruppe sind noch keine Mitglieder.</p>
          ) : (
            <ul className="space-y-1.5 p-3">
              {kinder.map((k) => {
                const s = status(t, k.id);
                const g = geburtstage.get(k.id);
                const inhalt = (
                  <>
                    <KindKreis k={k} gruppen={daten.gruppen} gruppeId={t.gruppeId ?? gruppeAm(k, t.datum)} />
                    <span className="min-w-0 flex-1">
                      <span className={`line-clamp-2 break-words font-extrabold leading-tight ${s === "entschuldigt" ? "text-tinte-leise" : "text-tinte"}`}>
                        {kindName(k)}
                      </span>
                      {g && (
                        <span className="flex items-center gap-1 text-xs font-bold text-akzent-dunkel">
                          <Cake className="h-3.5 w-3.5" strokeWidth={2.6} />
                          {g.datum === t.datum ? `Geburtstag, wird ${g.wird}` : `am ${tagMonat(g.datum)} ${g.wird} geworden`}
                        </span>
                      )}
                    </span>
                  </>
                );
                return (
                  <li key={k.id} className="flex items-stretch gap-1.5">
                    {zukunft ? (
                      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-papier/60 p-2">{inhalt}</div>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={s === "da"}
                        aria-label={`${kindName(k)} ist da`}
                        onClick={() => anwesenheitSetzen(t, [k.id], s === "da" ? null : "da")}
                        className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 p-2 text-left ${
                          s === "da" ? "border-emerald-500 bg-emerald-50" : "border-transparent bg-papier/60 hover:border-linie-stark"
                        }`}
                      >
                        {inhalt}
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            s === "da" ? "bg-emerald-600 text-white" : "border-2 border-linie-stark bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-5 w-5" strokeWidth={3.4} />
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-pressed={s === "entschuldigt"}
                      aria-label={`${kindName(k)} ${zukunft ? "abgemeldet" : "entschuldigt"}`}
                      onClick={() => anwesenheitSetzen(t, [k.id], s === "entschuldigt" ? null : "entschuldigt")}
                      className={`w-[5.6rem] shrink-0 rounded-2xl text-xs font-extrabold ${
                        s === "entschuldigt"
                          ? "bg-amber-400 text-amber-950"
                          : "bg-papier/60 text-tinte-leise hover:bg-papier hover:text-tinte"
                      }`}
                    >
                      {zukunft ? "Abgemeldet" : "Entschuldigt"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t-2 border-linie p-3">
            <input
              value={t.notiz}
              onChange={(e) => terminSpeichern({ ...t, notiz: e.target.value })}
              placeholder="Notiz zum Termin"
              aria-label="Notiz zum Termin"
              className={`${eingabeKlasse} min-w-48 flex-1`}
            />
            {bearbeiten && (
              <Knopf art="weiss" onClick={bearbeiten}>
                <Pencil className="h-4 w-4" strokeWidth={2.6} />
                Bearbeiten
              </Knopf>
            )}
            <Knopf art="gefahr" onClick={() => terminSpeichern({ ...t, abgesagt: true })}>
              Fällt aus
            </Knopf>
          </div>
        </>
      )}
    </section>
  );
}

function Pfeil({ onClick, label, children }: { onClick?: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-tinte-weich hover:bg-papier hover:text-tinte disabled:opacity-25"
    >
      {children}
    </button>
  );
}
