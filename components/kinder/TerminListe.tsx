"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { plusTage, relativ, tagMonat } from "@/lib/datum";
import { FERIEN_BEKANNT_BIS } from "@/lib/ferien";
import { datumKurz } from "@/lib/gestaltung";
import { istErfasst, kalender, terminZahlen, type Kalendereintrag } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Gruppe, Termin } from "@/lib/types";
import { Knopf } from "@/components/ui";

type Zeile = { typ: "termin"; termin: Termin } | { typ: "frei"; grund: string; tage: string[] };

/** Aufeinanderfolgende freie Trainingstage mit demselben Grund zusammenfassen. */
function zusammenfassen(eintraege: Kalendereintrag[]): Zeile[] {
  const zeilen: Zeile[] = [];
  for (const e of eintraege) {
    const letzte = zeilen[zeilen.length - 1];
    if (e.typ === "termin") zeilen.push({ typ: "termin", termin: e.termin });
    else if (letzte?.typ === "frei" && letzte.grund === e.grund) letzte.tage.push(e.datum);
    else zeilen.push({ typ: "frei", grund: e.grund, tage: [e.datum] });
  }
  return zeilen;
}

export default function TerminListe({
  gruppe,
  heute,
  gewaehlt,
  waehlen,
  neu,
}: {
  gruppe: Gruppe;
  heute: string;
  gewaehlt: string | undefined;
  waehlen: (t: Termin) => void;
  neu: () => void;
}) {
  const { daten } = useSpeicher();
  const [wochen, setWochen] = useState(10);
  const bis = plusTage(heute, wochen * 7);
  const kommend = zusammenfassen(kalender(daten, gruppe, heute, bis));
  const vergangen = kalender(daten, gruppe, plusTage(heute, -70), plusTage(heute, -1))
    .flatMap((e) => (e.typ === "termin" ? [e.termin] : []))
    // Nicht Eingetragenes nur zeigen, solange man es noch aus dem Kopf nachtragen kann.
    .filter((t) => istErfasst(t) || t.abgesagt || t.datum >= plusTage(heute, -14))
    .reverse()
    .slice(0, 6);

  const terminZeile = (t: Termin) => {
    const d = datumKurz(t.datum);
    const z = terminZahlen(daten, t);
    const info = t.abgesagt
      ? `Fällt aus${t.notiz ? `: ${t.notiz}` : ""}`
      : t.datumOffen
        ? `Datum offen, um den ${tagMonat(t.datum)}`
        : t.datum < heute || istErfasst(t)
          ? istErfasst(t)
            ? `${z.da} von ${z.gesamt} da`
            : "nicht eingetragen"
          : [relativ(t.datum, heute), z.entschuldigt > 0 && `${z.entschuldigt} abgemeldet`].filter(Boolean).join(" · ");
    const aktiv = t.id === gewaehlt;
    return (
      <li key={t.id}>
        <button
          type="button"
          onClick={() => waehlen(t)}
          aria-current={aktiv ? "true" : undefined}
          className={`flex w-full items-center gap-3 rounded-2xl p-1.5 pr-3 text-left ${aktiv ? "bg-primaer-hell" : "hover:bg-papier"}`}
        >
          <span
            className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl ${
              t.abgesagt ? "bg-papier text-tinte-leise line-through" : aktiv ? "bg-primaer text-white" : "bg-papier text-tinte"
            }`}
          >
            <span className="text-base font-black leading-none">{t.datumOffen ? "?" : d.tag}</span>
            <span className="text-[11px] font-extrabold leading-tight">{d.monat}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate font-extrabold ${t.abgesagt ? "text-tinte-leise line-through" : "text-tinte"}`}>
              {t.titel || "Training"}
            </span>
            <span className={`block truncate text-xs font-bold ${t.abgesagt ? "text-red-600" : "text-tinte-leise"}`}>{info}</span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <section className="rounded-3xl border-2 border-linie bg-white p-3">
      <div className="mb-1 flex items-center justify-between pl-1.5">
        <h2 className="font-black text-tinte">Nächste Wochen</h2>
        <Knopf art="leise" groesse="klein" onClick={neu}>
          <Plus className="h-4 w-4" strokeWidth={3} />
          Termin
        </Knopf>
      </div>
      <ul className="space-y-0.5">
        {kommend.map((z) =>
          z.typ === "termin" ? (
            terminZeile(z.termin)
          ) : (
            <li key={z.tage[0]} className="mx-1.5 my-1 rounded-xl border-2 border-dashed border-linie px-3 py-1.5 text-xs font-bold text-tinte-leise">
              {z.grund}: kein Training am {z.tage.map((t) => tagMonat(t)).join(", ")}
            </li>
          )
        )}
      </ul>
      {bis >= FERIEN_BEKANNT_BIS && (
        <p className="mx-1.5 mt-1 text-xs text-tinte-leise">
          Schulferien sind bis {new Date(`${FERIEN_BEKANNT_BIS}T12:00:00`).toLocaleDateString("de-DE")} hinterlegt.
        </p>
      )}
      <Knopf art="leise" groesse="klein" onClick={() => setWochen((w) => w + 10)} className="mt-1">
        Weitere Wochen
      </Knopf>

      {vergangen.length > 0 && (
        <>
          <h2 className="mb-1 mt-3 pl-1.5 font-black text-tinte">Zuletzt</h2>
          <ul className="space-y-0.5">{vergangen.map(terminZeile)}</ul>
        </>
      )}
    </section>
  );
}
