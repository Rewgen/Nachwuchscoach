"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { farbe, neueId, STUNDENTEILE } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { BausteinVorlage, Vorlage } from "@/lib/types";
import { KategorieIcon } from "./KategorieIcon";
import { eingabeKlasse, Feld, Knopf, Pille } from "./ui";

const leererBaustein = (): BausteinVorlage => ({
  titel: "Neuer Baustein",
  anteil: 15,
  hinweis: "",
  stundenteil: null,
  kategorien: [],
  schwerpunktWaehlbar: false,
  schwerpunkt: null,
  uebungen: [],
});

export default function VorlageEditor({ vorlage }: { vorlage?: Vorlage }) {
  const router = useRouter();
  const { kategorien, vorlageSpeichern } = useSpeicher();
  const [v, setV] = useState<Vorlage>(
    () =>
      vorlage ?? {
        id: neueId("v"),
        name: "",
        beschreibung: "",
        bausteine: [
          { ...leererBaustein(), titel: "Aufwärmen", anteil: 20, stundenteil: "aufwaermen" },
          { ...leererBaustein(), titel: "Hauptteil", anteil: 65, stundenteil: "hauptteil", schwerpunktWaehlbar: true },
          { ...leererBaustein(), titel: "Abschluss", anteil: 15, stundenteil: "abschluss" },
        ],
        geaendert: Date.now(),
      }
  );
  const summe = v.bausteine.reduce((s, b) => s + b.anteil, 0);

  const bausteinAendern = (i: number, teil: Partial<BausteinVorlage>) =>
    setV((alt) => ({ ...alt, bausteine: alt.bausteine.map((b, j) => (j === i ? { ...b, ...teil } : b)) }));

  function verschieben(i: number, r: -1 | 1) {
    const j = i + r;
    if (j < 0 || j >= v.bausteine.length) return;
    const neu = [...v.bausteine];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    setV({ ...v, bausteine: neu });
  }

  function speichern() {
    if (!v.name.trim()) return;
    vorlageSpeichern({ ...v, name: v.name.trim() });
    router.replace("/einstellungen#vorlagen");
  }

  return (
    <div className="space-y-6">
      <Feld label="Name der Vorlage">
        <input
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
          placeholder="z. B. Hallentraining Winter"
          className={`${eingabeKlasse} text-lg font-extrabold`}
          autoFocus={!vorlage}
        />
      </Feld>
      <Feld label="Kurzbeschreibung" hinweis="optional">
        <input value={v.beschreibung} onChange={(e) => setV({ ...v, beschreibung: e.target.value })} className={eingabeKlasse} />
      </Feld>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-sm font-extrabold text-tinte">Bausteine</span>
          <span className={`text-sm font-extrabold tabular ${summe === 100 ? "text-emerald-600" : "text-amber-700"}`}>
            Summe {summe} %{summe !== 100 && " (ideal: 100 %)"}
          </span>
        </div>
        <div className="mb-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-papier">
          {v.bausteine.map((b, i) => (
            <span
              key={i}
              className={["bg-amber-400", "bg-violet-400", "bg-primaer", "bg-sky-400", "bg-rose-400", "bg-emerald-400"][i % 6]}
              style={{ width: `${(b.anteil / Math.max(summe, 100)) * 100}%` }}
            />
          ))}
        </div>
        <ol className="space-y-3">
          {v.bausteine.map((b, i) => (
            <li key={i} className="space-y-3 rounded-3xl border-2 border-linie bg-white p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tinte text-xs font-black text-white">{i + 1}</span>
                <input
                  value={b.titel}
                  onChange={(e) => bausteinAendern(i, { titel: e.target.value })}
                  aria-label="Titel"
                  className="min-w-0 flex-1 rounded-xl border-2 border-transparent px-2 py-1 text-lg font-black text-tinte hover:border-linie focus:border-primaer focus:outline-none"
                />
                <label className="flex items-center gap-1 text-sm font-bold text-tinte-weich">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    step={5}
                    value={b.anteil}
                    onChange={(e) => bausteinAendern(i, { anteil: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                    className="w-14 rounded-xl border-2 border-linie px-1.5 py-1 text-center font-extrabold text-tinte focus:border-primaer focus:outline-none"
                    aria-label="Anteil in Prozent"
                  />
                  %
                </label>
                <div className="flex">
                  <button type="button" onClick={() => verschieben(i, -1)} disabled={i === 0} className="rounded-full p-1.5 text-tinte-leise hover:bg-papier disabled:opacity-25" aria-label="Nach oben">
                    <ArrowUp className="h-4 w-4" strokeWidth={3} />
                  </button>
                  <button type="button" onClick={() => verschieben(i, 1)} disabled={i === v.bausteine.length - 1} className="rounded-full p-1.5 text-tinte-leise hover:bg-papier disabled:opacity-25" aria-label="Nach unten">
                    <ArrowDown className="h-4 w-4" strokeWidth={3} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setV({ ...v, bausteine: v.bausteine.filter((_, j) => j !== i) })}
                    className="rounded-full p-1.5 text-tinte-leise hover:bg-red-50 hover:text-red-600"
                    aria-label="Baustein löschen"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2.6} />
                  </button>
                </div>
              </div>
              <textarea
                value={b.hinweis}
                onChange={(e) => bausteinAendern(i, { hinweis: e.target.value })}
                rows={2}
                placeholder="Leitfaden-Tipp, z. B. „Alle sofort in Bewegung“"
                className={`${eingabeKlasse} resize-y text-sm`}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-black uppercase tracking-wide text-tinte-leise">Stundenteil</span>
                {STUNDENTEILE.map((s) => (
                  <Pille
                    key={s.wert}
                    aktiv={b.stundenteil === s.wert}
                    onClick={() => bausteinAendern(i, { stundenteil: b.stundenteil === s.wert ? null : s.wert })}
                  >
                    {s.label}
                  </Pille>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-black uppercase tracking-wide text-tinte-leise">Passende Kategorien</span>
                {kategorien.map((k) => {
                  const aktiv = b.kategorien.includes(k.id);
                  return (
                    <Pille
                      key={k.id}
                      aktiv={aktiv}
                      farbe={farbe(k.farbe)}
                      onClick={() =>
                        bausteinAendern(i, {
                          kategorien: aktiv ? b.kategorien.filter((x) => x !== k.id) : [...b.kategorien, k.id],
                        })
                      }
                    >
                      <KategorieIcon icon={k.icon} className="h-3.5 w-3.5" />
                      {k.name}
                    </Pille>
                  );
                })}
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-tinte">
                <input
                  type="checkbox"
                  checked={b.schwerpunktWaehlbar}
                  onChange={(e) => bausteinAendern(i, { schwerpunktWaehlbar: e.target.checked })}
                  className="h-5 w-5 accent-[#2f6feb]"
                />
                Schwerpunkt wählbar (Laufen/Springen/Werfen mit Rotations-Vorschlag)
              </label>
              {b.uebungen.length > 0 && (
                <p className="text-xs font-semibold text-tinte-leise">
                  {b.uebungen.length} Übung(en) werden beim Anlegen übernommen.{" "}
                  <button type="button" className="font-extrabold text-primaer" onClick={() => bausteinAendern(i, { uebungen: [] })}>
                    Entfernen
                  </button>
                </p>
              )}
            </li>
          ))}
        </ol>
        <Knopf art="weiss" onClick={() => setV({ ...v, bausteine: [...v.bausteine, leererBaustein()] })} className="mt-3">
          <Plus className="h-4 w-4" strokeWidth={3} />
          Baustein hinzufügen
        </Knopf>
      </div>

      <div className="sticky bottom-20 z-10 -mx-4 flex gap-2 border-t-2 border-linie bg-papier/95 px-4 py-3 backdrop-blur sm:bottom-0 sm:mx-0 sm:rounded-2xl sm:border-2">
        <Knopf art="weiss" onClick={() => router.back()} className="flex-1 sm:flex-none">
          Abbrechen
        </Knopf>
        <Knopf onClick={speichern} disabled={!v.name.trim()} className="flex-[2] sm:ml-auto sm:flex-none sm:px-8">
          Vorlage speichern
        </Knopf>
      </div>
    </div>
  );
}
