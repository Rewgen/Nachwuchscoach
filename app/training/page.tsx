"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Backpack, Check, Copy, LayoutTemplate, Plus, Printer, Trash2, X } from "lucide-react";
import { datumLang, heuteIso, neueId } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import { gesamtDauer, packliste } from "@/lib/training";
import type { Baustein, Training } from "@/lib/types";
import {
  AMPEL_STIL,
  alleEintraege,
  ampel,
  ampelText,
  bausteinDauer,
  DAUER_OPTIONEN,
  leererBaustein,
  minutenVerteilen,
  hauptteilErgaenzen,
  vorAbschlussEinfuegen,
  vorlageAusTraining,
} from "@/lib/vorlagen";
import BausteinKarte from "@/components/BausteinKarte";
import UebungAuswahl from "@/components/UebungAuswahl";
import { eingabeKlasse, Knopf, Pille } from "@/components/ui";

const BALKEN_FARBEN = ["bg-amber-400", "bg-violet-400", "bg-primaer", "bg-sky-400", "bg-rose-400", "bg-emerald-400"];

export default function TrainingSeite() {
  return (
    <Suspense fallback={null}>
      <Inhalt />
    </Suspense>
  );
}

function Inhalt() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { bereit, daten, uebungNachId, trainingSpeichern, trainingLoeschen, vorlageSpeichern } = useSpeicher();
  const [auswahlFuer, setAuswahlFuer] = useState<string | null>(null);
  const [vorlageDialog, setVorlageDialog] = useState(false);

  if (!bereit) return null;
  const t = daten.trainings.find((x) => x.id === id);
  if (!t) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-black text-tinte">Dieses Training gibt es nicht (mehr).</p>
        <Link href="/trainings" className="mt-3 inline-block font-extrabold text-primaer">
          Zu den Trainings
        </Link>
      </div>
    );
  }

  const speichere = (teil: Partial<Training>) => trainingSpeichern({ ...t, ...teil });
  const bausteinAendern = (bid: string, teil: Partial<Baustein>) =>
    speichere({ bausteine: t.bausteine.map((x) => (x.id === bid ? { ...x, ...teil } : x)) });
  const verschieben = (i: number, r: -1 | 1) => {
    const j = i + r;
    const neu = [...t.bausteine];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    speichere({ bausteine: neu });
  };

  const geplant = gesamtDauer(t, uebungNachId);
  const richtzeitSumme = t.bausteine.reduce((s, x) => s + x.minuten, 0);
  const a = ampel(geplant, t.dauer);
  const pack = packliste(t, uebungNachId);
  const gepackt = new Set(t.gepackt);
  const eintraege = alleEintraege(t);
  const erledigt = eintraege.filter((e) => e.erledigt).length;

  function alsKopie() {
    if (!t) return;
    const jetzt = Date.now();
    const neuId = neueId("t");
    trainingSpeichern({
      ...t,
      id: neuId,
      datum: heuteIso(1),
      bausteine: t.bausteine.map((x) => ({ ...x, id: neueId("b"), eintraege: x.eintraege.map((e) => ({ ...e, erledigt: false })) })),
      gepackt: [],
      erstellt: jetzt,
      geaendert: jetzt,
    });
    router.push(`/training?id=${neuId}`);
  }

  return (
    <div className="print-flaeche">
      <Link
        href="/trainings"
        className="print-verbergen mb-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-tinte-weich hover:text-tinte"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={3} />
        Alle Trainings
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <input
            type="date"
            value={t.datum}
            onChange={(e) => e.target.value && speichere({ datum: e.target.value })}
            className="print-verbergen rounded-lg bg-primaer-hell px-2 py-1 text-sm font-extrabold text-primaer focus:outline-none"
            aria-label="Datum"
          />
          <p className="hidden text-sm font-extrabold text-tinte-weich print:block">{datumLang(t.datum)}</p>
          <input
            value={t.titel}
            onChange={(e) => speichere({ titel: e.target.value })}
            placeholder={datumLang(t.datum)}
            aria-label="Titel"
            className="mt-1 w-full bg-transparent text-3xl font-black tracking-tight text-tinte placeholder:text-tinte focus:outline-none sm:text-4xl"
          />
        </div>
        <div className="print-verbergen flex flex-wrap gap-2">
          <Knopf art="weiss" groesse="klein" onClick={() => window.print()}>
            <Printer className="h-4 w-4" strokeWidth={2.6} />
            Drucken
          </Knopf>
          <Knopf art="weiss" groesse="klein" onClick={() => setVorlageDialog(true)}>
            <LayoutTemplate className="h-4 w-4" strokeWidth={2.6} />
            Als Vorlage
          </Knopf>
          <Knopf art="weiss" groesse="klein" onClick={alsKopie} title="Training kopieren">
            <Copy className="h-4 w-4" strokeWidth={2.6} />
            Kopieren
          </Knopf>
          <Knopf
            art="gefahr"
            groesse="klein"
            onClick={() => {
              if (confirm("Training wirklich löschen?")) {
                trainingLoeschen(t.id);
                router.replace("/trainings");
              }
            }}
            aria-label="Training löschen"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2.6} />
          </Knopf>
        </div>
      </div>

      {/* Zeitplan */}
      <div className="mb-6 rounded-3xl border-2 border-linie bg-white p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="print-verbergen flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-sm font-black text-tinte">Dauer</span>
            {DAUER_OPTIONEN.map((d) => (
              <Pille
                key={d}
                aktiv={t.dauer === d}
                onClick={() => speichere({ dauer: d, bausteine: minutenVerteilen(t.bausteine, d) })}
              >
                {d}
              </Pille>
            ))}
            <input
              type="number"
              inputMode="numeric"
              min={15}
              max={240}
              defaultValue={DAUER_OPTIONEN.includes(t.dauer) ? "" : t.dauer}
              key={t.dauer}
              onBlur={(e) => {
                const d = Number(e.target.value);
                if (d >= 15) speichere({ dauer: d, bausteine: minutenVerteilen(t.bausteine, d) });
              }}
              placeholder="min"
              aria-label="Eigene Dauer in Minuten"
              className="h-9 w-16 rounded-full border-2 border-linie px-2 text-center text-sm font-bold focus:border-primaer focus:outline-none"
            />
          </div>
          <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold tabular ${AMPEL_STIL[a].klasse}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${AMPEL_STIL[a].punkt}`} />
            Übungen {ampelText(geplant, t.dauer)}
          </span>
        </div>
        {t.bausteine.length > 0 && (
          <>
            <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
              {t.bausteine.map((bs, i) => {
                const ba = ampel(bausteinDauer(bs, uebungNachId), bs.minuten);
                return (
                  <span
                    key={bs.id}
                    title={`${bs.titel}: ${bs.minuten} min`}
                    className={`${BALKEN_FARBEN[i % BALKEN_FARBEN.length]} ${ba === "leer" ? "opacity-30" : ""}`}
                    style={{ width: `${(bs.minuten / (richtzeitSumme || 1)) * 100}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-bold text-tinte-leise">
              {t.bausteine.map((bs, i) => (
                <span key={bs.id} className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-full ${BALKEN_FARBEN[i % BALKEN_FARBEN.length]}`} />
                  {bs.titel} {bs.minuten}′
                </span>
              ))}
              {richtzeitSumme !== t.dauer && (
                <span className="text-amber-700">Richtzeiten ergeben {richtzeitSumme} von {t.dauer} min</span>
              )}
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {t.bausteine.length === 0 && (
            <p className="rounded-3xl border-2 border-dashed border-linie-stark bg-white p-6 text-center text-tinte-weich">
              Noch keine Bausteine – füge unten einen Hauptteil oder Baustein hinzu.
            </p>
          )}
          {t.bausteine.map((bs, i) => (
            <BausteinKarte
              key={bs.id}
              t={t}
              bs={bs}
              nummer={i + 1}
              aendern={(teil) => bausteinAendern(bs.id, teil)}
              hoch={i > 0 ? () => verschieben(i, -1) : undefined}
              runter={i < t.bausteine.length - 1 ? () => verschieben(i, 1) : undefined}
              entfernen={() => {
                if (bs.eintraege.length === 0 || confirm(`Baustein „${bs.titel}“ mit ${bs.eintraege.length} Übung(en) löschen?`)) {
                  speichere({ bausteine: t.bausteine.filter((x) => x.id !== bs.id) });
                }
              }}
              uebungenWaehlen={() => setAuswahlFuer(bs.id)}
            />
          ))}
          <div className="print-verbergen grid grid-cols-2 gap-2">
            <Knopf art="weiss" onClick={() => speichere({ bausteine: hauptteilErgaenzen(t) })}>
              <Plus className="h-4 w-4" strokeWidth={3} />
              Hauptteil
            </Knopf>
            <Knopf art="weiss" onClick={() => speichere({ bausteine: vorAbschlussEinfuegen(t.bausteine, leererBaustein()) })}>
              <Plus className="h-4 w-4" strokeWidth={3} />
              Baustein
            </Knopf>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border-2 border-linie bg-white p-4 text-center">
            <p className="text-sm font-extrabold text-tinte-leise">Am Platz</p>
            <p className="text-3xl font-black text-tinte tabular">
              {erledigt}/{eintraege.length}
            </p>
            <p className="text-sm font-bold text-tinte-weich">Übungen erledigt</p>
          </div>

          <div className="overflow-hidden rounded-3xl border-2 border-linie bg-white">
            <div className="flex items-center justify-between bg-akzent px-5 py-3.5 text-white">
              <h2 className="flex items-center gap-2 text-lg font-black">
                <Backpack className="h-5 w-5" strokeWidth={2.6} />
                Packliste
              </h2>
              {pack.length > 0 && (
                <span className="text-sm font-extrabold tabular">
                  {pack.filter((p) => gepackt.has(p.schluessel)).length}/{pack.length}
                </span>
              )}
            </div>
            <div className="p-3">
              {pack.length === 0 ? (
                <p className="px-2 py-3 text-sm text-tinte-weich">
                  {eintraege.length === 0 ? "Füll die Bausteine – das Material erscheint hier." : "Kein Material nötig."}
                </p>
              ) : (
                <ul>
                  {pack.map((p) => {
                    const drin = gepackt.has(p.schluessel);
                    return (
                      <li key={p.schluessel}>
                        <button
                          type="button"
                          onClick={() =>
                            speichere({
                              gepackt: drin ? t.gepackt.filter((g) => g !== p.schluessel) : [...t.gepackt, p.schluessel],
                            })
                          }
                          aria-pressed={drin}
                          className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-papier"
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-[3px] ${
                              drin ? "border-emerald-500 bg-emerald-500 text-white" : "border-linie-stark text-transparent"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={4} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block font-extrabold ${drin ? "text-tinte-leise line-through" : "text-tinte"}`}>
                              {p.anzahl != null && <span className="tabular">{p.anzahl}× </span>}
                              {p.name}
                            </span>
                            <span className="block truncate text-xs text-tinte-leise">für {p.fuer.join(", ")}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-3xl border-2 border-linie bg-white p-4">
            <label htmlFor="notiz" className="mb-2 block font-black text-tinte">
              Notiz
            </label>
            <textarea
              id="notiz"
              value={t.notiz}
              onChange={(e) => speichere({ notiz: e.target.value })}
              rows={4}
              placeholder="z. B. Halle B, 14 Kinder, Lisa fehlt"
              className={`${eingabeKlasse} resize-y`}
            />
          </div>
        </aside>
      </div>

      {auswahlFuer && <UebungAuswahl t={t} bausteinId={auswahlFuer} schliessen={() => setAuswahlFuer(null)} />}
      {vorlageDialog && (
        <VorlageSpeichern
          vorschlag={t.titel || "Meine Vorlage"}
          schliessen={() => setVorlageDialog(false)}
          speichern={(name, mitUebungen) => {
            vorlageSpeichern(vorlageAusTraining(t, name, mitUebungen));
            setVorlageDialog(false);
          }}
        />
      )}
    </div>
  );
}

function VorlageSpeichern({
  vorschlag,
  schliessen,
  speichern,
}: {
  vorschlag: string;
  schliessen: () => void;
  speichern: (name: string, mitUebungen: boolean) => void;
}) {
  const [name, setName] = useState(vorschlag);
  const [mit, setMit] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-tinte/40" onClick={schliessen} />
      <div className="relative w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-black text-tinte">Als Vorlage speichern</h2>
          <button type="button" onClick={schliessen} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
        <input value={name} onChange={(e) => setName(e.target.value)} className={eingabeKlasse} aria-label="Name der Vorlage" autoFocus />
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-papier p-3">
          <input type="checkbox" checked={mit} onChange={(e) => setMit(e.target.checked)} className="mt-1 h-5 w-5 accent-[#2f6feb]" />
          <span>
            <span className="block font-extrabold text-tinte">Übungen mitnehmen</span>
            <span className="text-sm text-tinte-weich">Sonst nur die Struktur: Bausteine, Richtzeiten, Tipps.</span>
          </span>
        </label>
        <Knopf onClick={() => name.trim() && speichern(name.trim(), mit)} disabled={!name.trim()} className="w-full">
          Vorlage speichern
        </Knopf>
      </div>
    </div>
  );
}
