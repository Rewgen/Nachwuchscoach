"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Lightbulb, MoreHorizontal, Plus, Sparkles, Trash2, X } from "lucide-react";
import { farbe } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Baustein, Training } from "@/lib/types";
import { AMPEL_STIL, ampel, ampelText, bausteinDauer, KERN_SCHWERPUNKTE, letzteSchwerpunkte, schwerpunktVorschlag } from "@/lib/vorlagen";
import { KategorieAbzeichen, KategorieIcon } from "./KategorieIcon";

function vorWochen(iso: string | null): string {
  if (!iso) return "noch nie dran";
  const tage = Math.round((Date.now() - new Date(`${iso}T12:00:00`).getTime()) / 86_400_000);
  if (tage < 7) return "diese Woche dran";
  const w = Math.round(tage / 7);
  return `vor ${w} ${w === 1 ? "Woche" : "Wochen"}`;
}

export default function BausteinKarte({
  t,
  bs,
  nummer,
  aendern,
  hoch,
  runter,
  entfernen,
  uebungenWaehlen,
}: {
  t: Training;
  bs: Baustein;
  nummer: number;
  aendern: (teil: Partial<Baustein>) => void;
  hoch?: () => void;
  runter?: () => void;
  entfernen: () => void;
  uebungenWaehlen: () => void;
}) {
  const { daten, uebungNachId, kategorieNachId, tipps } = useSpeicher();
  const [menue, setMenue] = useState(false);
  const ist = bausteinDauer(bs, uebungNachId);
  const a = ampel(ist, bs.minuten);
  const sp = bs.schwerpunkt ? kategorieNachId.get(bs.schwerpunkt) : undefined;
  const spFarbe = farbe(sp?.farbe);

  const andere = { ...t, bausteine: t.bausteine.filter((x) => x.id !== bs.id) };
  const vorschlag = bs.schwerpunktWaehlbar ? schwerpunktVorschlag(daten, andere) : null;
  const letzte = letzteSchwerpunkte(daten, t.id);
  const schwerpunktOptionen = KERN_SCHWERPUNKTE.map((id) => kategorieNachId.get(id)).filter((k) => !!k);

  function eintragVerschieben(i: number, r: -1 | 1) {
    const j = i + r;
    if (j < 0 || j >= bs.eintraege.length) return;
    const neu = [...bs.eintraege];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    aendern({ eintraege: neu });
  }

  return (
    <section className="overflow-hidden rounded-3xl border-2 border-linie bg-white break-inside-avoid">
      <div className="flex items-start gap-3 px-4 pb-2 pt-4" style={sp ? { boxShadow: `inset 4px 0 0 ${spFarbe.kraeftig}` } : undefined}>
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tinte text-sm font-black text-white">
          {nummer}
        </span>
        <div className="min-w-0 flex-1">
          <input
            value={bs.titel}
            onChange={(e) => aendern({ titel: e.target.value })}
            aria-label="Titel des Bausteins"
            className="w-full bg-transparent text-xl font-black tracking-tight text-tinte focus:outline-none"
          />
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular ${AMPEL_STIL[a].klasse}`}>
              <span className={`h-2 w-2 rounded-full ${AMPEL_STIL[a].punkt}`} />
              {ampelText(ist, bs.minuten)}
            </span>
            <label className="print-verbergen inline-flex items-center gap-1 text-xs font-bold text-tinte-leise">
              Richtzeit
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={240}
                step={5}
                value={bs.minuten}
                onChange={(e) => aendern({ minuten: Math.max(0, Number(e.target.value) || 0) })}
                className="w-12 rounded-lg border-2 border-linie px-1 py-0.5 text-center font-extrabold text-tinte focus:border-primaer focus:outline-none"
              />
              min
            </label>
          </div>
        </div>
        <div className="print-verbergen relative">
          <button
            type="button"
            onClick={() => setMenue((m) => !m)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-tinte-leise hover:bg-papier hover:text-tinte"
            aria-label="Baustein-Menü"
            aria-expanded={menue}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={2.6} />
          </button>
          {menue && (
            <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-2xl border-2 border-linie bg-white py-1 shadow-lg">
              {[
                hoch && { label: "Nach oben", Icon: ChevronUp, aktion: hoch },
                runter && { label: "Nach unten", Icon: ChevronDown, aktion: runter },
                { label: "Baustein löschen", Icon: Trash2, aktion: entfernen, gefahr: true },
              ]
                .filter((x) => !!x)
                .map(({ label, Icon, aktion, gefahr }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setMenue(false);
                      aktion();
                    }}
                    className={`flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm font-bold hover:bg-papier ${
                      gefahr ? "text-red-600" : "text-tinte"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.6} />
                    {label}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {tipps && bs.hinweis && (
        <p className="print-verbergen mx-4 mb-2 flex gap-2 rounded-2xl bg-amber-50 px-3 py-2 text-sm leading-snug text-amber-900">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" strokeWidth={2.6} />
          {bs.hinweis}
        </p>
      )}

      {bs.schwerpunktWaehlbar && (
        <div className="mx-4 mb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-black uppercase tracking-wide text-tinte-leise">Schwerpunkt</span>
            {schwerpunktOptionen.map((k) => {
              const aktiv = bs.schwerpunkt === k.id;
              const f = farbe(k.farbe);
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => aendern({ schwerpunkt: aktiv ? null : k.id })}
                  aria-pressed={aktiv}
                  title={vorWochen(letzte.get(k.id) ?? null)}
                  className="print-verbergen inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold"
                  style={aktiv ? { background: f.kraeftig, borderColor: f.kraeftig, color: "#fff" } : { borderColor: "var(--color-linie)", color: f.text }}
                >
                  <KategorieIcon icon={k.icon} className="h-3.5 w-3.5" />
                  {k.name}
                  {vorschlag?.id === k.id && !aktiv && <Sparkles className="h-3 w-3 text-akzent" strokeWidth={2.6} />}
                </button>
              );
            })}
            {sp && <span className="hidden text-sm font-extrabold print:inline" style={{ color: spFarbe.text }}>{sp.name}</span>}
          </div>
          {vorschlag && bs.schwerpunkt !== vorschlag.id && (
            <p className="print-verbergen mt-1 text-xs font-semibold text-tinte-leise">
              Vorschlag: <span className="font-extrabold text-akzent-dunkel">{kategorieNachId.get(vorschlag.id)?.name}</span> –{" "}
              {vorWochen(vorschlag.zuletzt)}
            </p>
          )}
        </div>
      )}

      <ul className="space-y-1.5 px-3 pb-3">
        {bs.eintraege.map((e, i) => {
          const u = uebungNachId.get(e.uebungId);
          return (
            <li
              key={e.uebungId}
              className={`flex items-center gap-2.5 rounded-2xl border-2 p-2 ${
                e.erledigt ? "border-emerald-200 bg-emerald-50/60" : "border-linie/70 bg-papier/40"
              }`}
            >
              <button
                type="button"
                onClick={() => aendern({ eintraege: bs.eintraege.map((x, j) => (j === i ? { ...x, erledigt: !x.erledigt } : x)) })}
                aria-pressed={e.erledigt}
                aria-label={e.erledigt ? "Als offen markieren" : "Abhaken"}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px] transition ${
                  e.erledigt ? "border-emerald-500 bg-emerald-500 text-white" : "border-linie-stark bg-white text-transparent hover:border-emerald-400"
                }`}
              >
                <Check className="h-4.5 w-4.5" strokeWidth={3.5} />
              </button>
              <span className="hidden sm:inline-flex">
                <KategorieAbzeichen k={u ? kategorieNachId.get(u.kategorien[0]) : undefined} groesse={36} />
              </span>
              <div className="min-w-0 flex-1">
                {u ? (
                  <Link
                    href={`/uebung?id=${u.id}`}
                    className={`block truncate font-black ${e.erledigt ? "text-tinte-leise line-through" : "text-tinte"}`}
                  >
                    {u.name}
                  </Link>
                ) : (
                  <span className="text-tinte-leise">(gelöschte Übung)</span>
                )}
                {u && (
                  <span className="block truncate text-xs font-semibold text-tinte-leise">
                    {[u.dauer != null ? `${u.dauer} min` : "", u.kurz].filter(Boolean).join(" · ")}
                  </span>
                )}
                {u?.ablauf && <p className="mt-1 hidden whitespace-pre-line text-sm text-tinte-weich print:block">{u.ablauf}</p>}
              </div>
              <div className="print-verbergen flex shrink-0 items-center">
                <div className="flex flex-col sm:flex-row">
                  <MiniKnopf onClick={() => eintragVerschieben(i, -1)} aus={i === 0} label="Nach oben">
                    <ArrowUp className="h-4 w-4" strokeWidth={3} />
                  </MiniKnopf>
                  <MiniKnopf onClick={() => eintragVerschieben(i, 1)} aus={i === bs.eintraege.length - 1} label="Nach unten">
                    <ArrowDown className="h-4 w-4" strokeWidth={3} />
                  </MiniKnopf>
                </div>
                <MiniKnopf onClick={() => aendern({ eintraege: bs.eintraege.filter((_, j) => j !== i) })} label="Entfernen">
                  <X className="h-4 w-4" strokeWidth={3} />
                </MiniKnopf>
              </div>
            </li>
          );
        })}
        <li className="print-verbergen">
          <button
            type="button"
            onClick={uebungenWaehlen}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-linie-stark py-2.5 text-sm font-extrabold text-tinte-weich hover:border-primaer hover:text-primaer"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            {bs.eintraege.length === 0 ? "Übung einfüllen" : "Weitere Übung"}
          </button>
        </li>
      </ul>
    </section>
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
      className="flex h-8 w-8 items-center justify-center rounded-full text-tinte-leise hover:bg-white hover:text-tinte disabled:opacity-25"
    >
      {children}
    </button>
  );
}
