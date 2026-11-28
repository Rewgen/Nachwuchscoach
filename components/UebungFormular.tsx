"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, X } from "lucide-react";
import {
  ALTERSKLASSEN,
  EQUIPMENT_VORSCHLAEGE,
  farbe,
  FARBEN,
  neueId,
  ORTE,
  STUNDENTEILE,
} from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Equipment, Uebung } from "@/lib/types";
import { ICONS, KategorieIcon } from "./KategorieIcon";
import { eingabeKlasse, Feld, Knopf, Pille } from "./ui";

const DAUER_VORSCHLAEGE = [5, 10, 15, 20, 30];

function leereUebung(): Uebung {
  const jetzt = Date.now();
  return {
    id: neueId("u"),
    name: "",
    kurz: "",
    ablauf: "",
    kategorien: [],
    dauer: null,
    ort: null,
    stundenteil: null,
    alter: [],
    equipment: [],
    erstellt: jetzt,
    geaendert: jetzt,
  };
}

export default function UebungFormular({ vorlage }: { vorlage?: Uebung }) {
  const router = useRouter();
  const { daten, kategorien, uebungSpeichern, kategorieSpeichern } = useSpeicher();
  const [u, setU] = useState<Uebung>(() => vorlage ?? leereUebung());
  const [neueKat, setNeueKat] = useState<string | null>(null);
  const [neueKatFarbe, setNeueKatFarbe] = useState("pink");
  const [neueKatIcon, setNeueKatIcon] = useState("stern");
  const [fehler, setFehler] = useState("");

  const set = <K extends keyof Uebung>(k: K, v: Uebung[K]) => setU((alt) => ({ ...alt, [k]: v }));

  const vorschlaege = useMemo(() => {
    const benutzt = daten.uebungen.flatMap((x) => x.equipment.map((e) => e.name.trim()));
    return [...new Set([...benutzt, ...EQUIPMENT_VORSCHLAEGE])].filter(Boolean);
  }, [daten.uebungen]);

  function umschalten<T>(liste: T[], wert: T): T[] {
    return liste.includes(wert) ? liste.filter((x) => x !== wert) : [...liste, wert];
  }

  function equipmentAendern(i: number, teil: Partial<Equipment>) {
    set(
      "equipment",
      u.equipment.map((e, j) => (j === i ? { ...e, ...teil } : e))
    );
  }

  function kategorieAnlegen() {
    const name = neueKat?.trim();
    if (!name) return;
    const id = neueId("k");
    kategorieSpeichern({ id, name, farbe: neueKatFarbe, icon: neueKatIcon, geaendert: Date.now() });
    set("kategorien", [...u.kategorien, id]);
    setNeueKat(null);
  }

  function speichern() {
    if (!u.name.trim()) {
      setFehler("Bitte gib der Übung einen Namen.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    uebungSpeichern({
      ...u,
      name: u.name.trim(),
      kurz: u.kurz.trim(),
      ablauf: u.ablauf.trim(),
      equipment: u.equipment.filter((e) => e.name.trim()).map((e) => ({ ...e, name: e.name.trim() })),
    });
    router.replace(`/uebung?id=${u.id}`);
  }

  return (
    <div className="space-y-7">
      <Feld label="Name der Übung">
        <input
          autoFocus={!vorlage}
          value={u.name}
          onChange={(e) => {
            set("name", e.target.value);
            setFehler("");
          }}
          placeholder="z. B. Feuer, Wasser, Blitz"
          className={`${eingabeKlasse} text-lg font-extrabold ${fehler ? "border-red-400" : ""}`}
        />
        {fehler && <p className="mt-1.5 text-sm font-bold text-red-600">{fehler}</p>}
      </Feld>

      <Feld label="Kategorie" hinweis="mehrere möglich">
        <div className="flex flex-wrap gap-2">
          {kategorien.map((k) => (
            <Pille
              key={k.id}
              aktiv={u.kategorien.includes(k.id)}
              farbe={farbe(k.farbe)}
              onClick={() => set("kategorien", umschalten(u.kategorien, k.id))}
            >
              <KategorieIcon icon={k.icon} className="h-4 w-4" />
              {k.name}
            </Pille>
          ))}
          {neueKat === null && (
            <button
              type="button"
              onClick={() => setNeueKat("")}
              className="inline-flex items-center gap-1 rounded-full border-2 border-dashed border-linie-stark px-3.5 py-1.5 text-sm font-bold text-tinte-weich hover:border-tinte hover:text-tinte"
            >
              <Plus className="h-4 w-4" strokeWidth={3} />
              Eigene
            </button>
          )}
        </div>
        {neueKat !== null && (
          <div className="mt-3 space-y-3 rounded-2xl bg-papier p-3.5">
            <div className="flex gap-2">
              <input
                autoFocus
                value={neueKat}
                onChange={(e) => setNeueKat(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && kategorieAnlegen()}
                placeholder="Name, z. B. Staffel"
                className={eingabeKlasse}
              />
              <Knopf onClick={kategorieAnlegen} disabled={!neueKat.trim()}>
                Anlegen
              </Knopf>
              <button type="button" onClick={() => setNeueKat(null)} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Abbrechen">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(FARBEN).map(([schluessel, f]) => (
                <button
                  key={schluessel}
                  type="button"
                  title={f.name}
                  aria-label={f.name}
                  onClick={() => setNeueKatFarbe(schluessel)}
                  className={`h-8 w-8 rounded-full border-[3px] ${neueKatFarbe === schluessel ? "border-tinte" : "border-white"}`}
                  style={{ background: f.kraeftig }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(ICONS).map(([schluessel, { name }]) => (
                <button
                  key={schluessel}
                  type="button"
                  title={name}
                  aria-label={name}
                  onClick={() => setNeueKatIcon(schluessel)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={
                    neueKatIcon === schluessel
                      ? { background: farbe(neueKatFarbe).kraeftig, color: "#fff" }
                      : { background: "#fff", color: "var(--color-tinte-weich)" }
                  }
                >
                  <KategorieIcon icon={schluessel} className="h-4.5 w-4.5" />
                </button>
              ))}
            </div>
          </div>
        )}
      </Feld>

      <Feld label="Kurze Erklärung" hinweis="erscheint auf der Karte">
        <input
          value={u.kurz}
          onChange={(e) => set("kurz", e.target.value)}
          placeholder="Ein Satz: Worum geht es?"
          className={eingabeKlasse}
        />
      </Feld>

      <Feld label="Ablauf & Varianten" hinweis="optional">
        <textarea
          value={u.ablauf}
          onChange={(e) => set("ablauf", e.target.value)}
          rows={5}
          placeholder={"Aufbau, Regeln, Tipps …\nJede Zeile wird ein eigener Punkt."}
          className={`${eingabeKlasse} resize-y leading-relaxed`}
        />
      </Feld>

      <div className="grid gap-7 md:grid-cols-2">
        <Feld label="Dauer" hinweis="Minuten">
          <div className="flex flex-wrap items-center gap-2">
            {DAUER_VORSCHLAEGE.map((d) => (
              <Pille key={d} aktiv={u.dauer === d} onClick={() => set("dauer", u.dauer === d ? null : d)}>
                {d}
              </Pille>
            ))}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={180}
              value={u.dauer != null && !DAUER_VORSCHLAEGE.includes(u.dauer) ? u.dauer : ""}
              onChange={(e) => set("dauer", e.target.value ? Math.max(1, Number(e.target.value)) : null)}
              placeholder="andere"
              aria-label="Andere Dauer in Minuten"
              className="h-9 w-24 rounded-full border-2 border-linie bg-white px-3 text-sm font-bold focus:border-primaer focus:outline-none"
            />
          </div>
        </Feld>

        <Feld label="Ort">
          <div className="flex flex-wrap gap-2">
            {ORTE.map((o) => (
              <Pille key={o.wert} aktiv={u.ort === o.wert} onClick={() => set("ort", u.ort === o.wert ? null : o.wert)}>
                {o.label}
              </Pille>
            ))}
          </div>
        </Feld>

        <Feld label="Stundenteil">
          <div className="flex flex-wrap gap-2">
            {STUNDENTEILE.map((t) => (
              <Pille
                key={t.wert}
                aktiv={u.stundenteil === t.wert}
                onClick={() => set("stundenteil", u.stundenteil === t.wert ? null : t.wert)}
              >
                {t.label}
              </Pille>
            ))}
          </div>
        </Feld>

        <Feld label="Alter" hinweis="mehrere möglich">
          <div className="flex flex-wrap gap-2">
            {ALTERSKLASSEN.map((a) => (
              <Pille key={a.wert} aktiv={u.alter.includes(a.wert)} onClick={() => set("alter", umschalten(u.alter, a.wert))}>
                {a.label}
              </Pille>
            ))}
          </div>
        </Feld>
      </div>

      <Feld label="Equipment" hinweis="mit Anzahl für die Packliste">
        <datalist id="equipment-vorschlaege">
          {vorschlaege.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <div className="space-y-2">
          {u.equipment.map((e, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                list="equipment-vorschlaege"
                value={e.name}
                onChange={(ev) => equipmentAendern(i, { name: ev.target.value })}
                placeholder="z. B. Hütchen"
                className={eingabeKlasse}
                autoFocus={i === u.equipment.length - 1 && !e.name}
              />
              <div className="flex shrink-0 items-center rounded-xl border-2 border-linie bg-white">
                <button
                  type="button"
                  onClick={() => equipmentAendern(i, { anzahl: e.anzahl && e.anzahl > 1 ? e.anzahl - 1 : null })}
                  className="flex h-10 w-9 items-center justify-center text-tinte-weich hover:text-tinte"
                  aria-label="Weniger"
                >
                  <Minus className="h-4 w-4" strokeWidth={3} />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={e.anzahl ?? ""}
                  onChange={(ev) => equipmentAendern(i, { anzahl: ev.target.value ? Math.max(1, Number(ev.target.value)) : null })}
                  placeholder="–"
                  aria-label="Anzahl"
                  className="w-10 bg-transparent text-center font-extrabold tabular focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => equipmentAendern(i, { anzahl: (e.anzahl ?? 0) + 1 })}
                  className="flex h-10 w-9 items-center justify-center text-tinte-weich hover:text-tinte"
                  aria-label="Mehr"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => set("equipment", u.equipment.filter((_, j) => j !== i))}
                className="rounded-xl p-2 text-tinte-leise hover:bg-red-50 hover:text-red-600"
                aria-label="Entfernen"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => set("equipment", [...u.equipment, { name: "", anzahl: null }])}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dashed border-linie-stark px-3.5 py-2 text-sm font-bold text-tinte-weich hover:border-tinte hover:text-tinte"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            Material hinzufügen
          </button>
        </div>
      </Feld>

      <div className="sticky bottom-20 z-10 -mx-4 flex gap-2 border-t-2 border-linie bg-papier/95 px-4 py-3 backdrop-blur sm:bottom-0 sm:mx-0 sm:rounded-2xl sm:border-2">
        <Knopf art="weiss" onClick={() => router.back()} className="flex-1 sm:flex-none">
          Abbrechen
        </Knopf>
        <Knopf art="primaer" onClick={speichern} className="flex-[2] sm:ml-auto sm:flex-none sm:px-8">
          Speichern
        </Knopf>
      </div>
    </div>
  );
}
