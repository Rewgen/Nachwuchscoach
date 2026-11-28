"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Backpack, Check, Clock, Copy, Plus, Printer, Trash2, X } from "lucide-react";
import { datumLang, heuteIso, neueId } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import { gesamtDauer, packliste } from "@/lib/training";
import type { Training } from "@/lib/types";
import { KategorieAbzeichen } from "@/components/KategorieIcon";
import UebungAuswahl from "@/components/UebungAuswahl";
import { eingabeKlasse, Knopf } from "@/components/ui";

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
  const { bereit, daten, uebungNachId, kategorieNachId, trainingSpeichern, trainingLoeschen } = useSpeicher();
  const [auswahl, setAuswahl] = useState(false);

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
  const dauer = gesamtDauer(t, uebungNachId);
  const pack = packliste(t, uebungNachId);
  const gepackt = new Set(t.gepackt);
  const erledigt = t.eintraege.filter((e) => e.erledigt).length;

  function verschieben(i: number, richtung: -1 | 1) {
    const j = i + richtung;
    if (!t || j < 0 || j >= t.eintraege.length) return;
    const neu = [...t.eintraege];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    speichere({ eintraege: neu });
  }

  function alsVorlage() {
    if (!t) return;
    const jetzt = Date.now();
    const neuId = neueId("t");
    trainingSpeichern({
      ...t,
      id: neuId,
      datum: heuteIso(1),
      eintraege: t.eintraege.map((e) => ({ ...e, erledigt: false })),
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

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <label className="print-verbergen inline-flex items-center gap-2 text-sm font-extrabold text-primaer">
            <input
              type="date"
              value={t.datum}
              onChange={(e) => e.target.value && speichere({ datum: e.target.value })}
              className="rounded-lg bg-primaer-hell px-2 py-1 font-extrabold text-primaer focus:outline-none"
              aria-label="Datum"
            />
          </label>
          <p className="hidden text-sm font-extrabold text-tinte-weich print:block">{datumLang(t.datum)}</p>
          <input
            value={t.titel}
            onChange={(e) => speichere({ titel: e.target.value })}
            placeholder={datumLang(t.datum)}
            aria-label="Titel"
            className="mt-1 w-full bg-transparent text-3xl font-black tracking-tight text-tinte placeholder:text-tinte focus:outline-none sm:text-4xl"
          />
        </div>
        <div className="print-verbergen flex gap-2">
          <Knopf art="weiss" groesse="klein" onClick={() => window.print()}>
            <Printer className="h-4 w-4" strokeWidth={2.6} />
            Drucken
          </Knopf>
          <Knopf art="weiss" groesse="klein" onClick={alsVorlage} title="Als Vorlage für ein neues Training kopieren">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-black text-tinte">
              Übungen{" "}
              <span className="text-tinte-leise">
                {t.eintraege.length > 0 && `· ${erledigt}/${t.eintraege.length} erledigt`}
              </span>
            </h2>
            {dauer > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tinte px-3 py-1 text-sm font-extrabold text-white tabular">
                <Clock className="h-4 w-4" strokeWidth={2.6} />
                {dauer} min
              </span>
            )}
          </div>

          {t.eintraege.length === 0 ? (
            <button
              type="button"
              onClick={() => setAuswahl(true)}
              className="flex w-full flex-col items-center rounded-3xl border-2 border-dashed border-linie-stark bg-white px-6 py-10 text-center hover:border-primaer"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-akzent text-white">
                <Plus className="h-7 w-7" strokeWidth={3} />
              </span>
              <span className="mt-3 text-lg font-black text-tinte">Übungen hinzufügen</span>
              <span className="text-tinte-weich">aus deiner Sammlung</span>
            </button>
          ) : (
            <ol className="space-y-2.5">
              {t.eintraege.map((e, i) => {
                const u = uebungNachId.get(e.uebungId);
                return (
                  <li
                    key={e.uebungId}
                    className={`flex items-center gap-3 rounded-3xl border-2 bg-white p-3 transition ${
                      e.erledigt ? "border-emerald-200 bg-emerald-50/50" : "border-linie"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        speichere({
                          eintraege: t.eintraege.map((x, j) => (j === i ? { ...x, erledigt: !x.erledigt } : x)),
                        })
                      }
                      aria-pressed={e.erledigt}
                      aria-label={e.erledigt ? "Als offen markieren" : "Abhaken"}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] transition ${
                        e.erledigt ? "border-emerald-500 bg-emerald-500 text-white" : "border-linie-stark text-transparent hover:border-emerald-400"
                      }`}
                    >
                      <Check className="h-5 w-5" strokeWidth={3.5} />
                    </button>
                    <KategorieAbzeichen k={u ? kategorieNachId.get(u.kategorien[0]) : undefined} groesse={44} />
                    <div className="min-w-0 flex-1">
                      {u ? (
                        <Link
                          href={`/uebung?id=${u.id}`}
                          className={`block truncate text-[17px] font-black ${e.erledigt ? "text-tinte-leise line-through" : "text-tinte"}`}
                        >
                          {u.name}
                        </Link>
                      ) : (
                        <span className="text-tinte-leise">(gelöschte Übung)</span>
                      )}
                      {u && (
                        <span className="block truncate text-sm font-semibold text-tinte-leise">
                          {[u.dauer != null ? `${u.dauer} min` : "", u.kurz].filter(Boolean).join(" · ")}
                        </span>
                      )}
                      {u?.ablauf && <p className="mt-1 hidden whitespace-pre-line text-sm text-tinte-weich print:block">{u.ablauf}</p>}
                    </div>
                    <div className="print-verbergen flex shrink-0 flex-col sm:flex-row">
                      <MiniKnopf onClick={() => verschieben(i, -1)} aus={i === 0} label="Nach oben">
                        <ArrowUp className="h-4 w-4" strokeWidth={3} />
                      </MiniKnopf>
                      <MiniKnopf onClick={() => verschieben(i, 1)} aus={i === t.eintraege.length - 1} label="Nach unten">
                        <ArrowDown className="h-4 w-4" strokeWidth={3} />
                      </MiniKnopf>
                      <MiniKnopf
                        onClick={() => speichere({ eintraege: t.eintraege.filter((_, j) => j !== i) })}
                        label="Aus dem Training entfernen"
                      >
                        <X className="h-4 w-4" strokeWidth={3} />
                      </MiniKnopf>
                    </div>
                  </li>
                );
              })}
              <li className="print-verbergen">
                <button
                  type="button"
                  onClick={() => setAuswahl(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-linie-stark py-3.5 font-extrabold text-tinte-weich hover:border-primaer hover:text-primaer"
                >
                  <Plus className="h-5 w-5" strokeWidth={3} />
                  Übung hinzufügen
                </button>
              </li>
            </ol>
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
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
                  {t.eintraege.length === 0 ? "Füge Übungen hinzu – das Material erscheint hier." : "Kein Material nötig."}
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

      {auswahl && <UebungAuswahl t={t} schliessen={() => setAuswahl(false)} />}
    </div>
  );
}

function MiniKnopf({
  onClick,
  aus = false,
  label,
  children,
}: {
  onClick: () => void;
  aus?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={aus}
      title={label}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full text-tinte-leise hover:bg-papier hover:text-tinte disabled:opacity-25"
    >
      {children}
    </button>
  );
}
