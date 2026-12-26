// Geburtstage: heute, noch zu gratulieren, demnächst – und der Plan für die
// Push-Benachrichtigungen (Text bleibt auf dem Gerät, der Server kennt nur Tage).

import { istSchaltjahr, jahr, plusTage, tageZwischen, tagMonat } from "./datum";
import { gruppeAm, istErfasst, istMitgliedAm, kalender, mitglieder, status } from "./kinder";
import type { Daten, Kind } from "./types";

/** So lange bleibt ein verpasster Geburtstag stehen – länger als die Sommerferien. */
const NACHHOLEN_TAGE = 50;
const PLAN_TAGE = 400;

export interface Geburtstag {
  kind: Kind;
  datum: string;
  /** Alter, das an diesem Tag erreicht wird */
  wird: number;
}

/** Geburtstag in einem Jahr; 29. Februar wird sonst am 1. März gefeiert. */
export function geburtstagIm(geburtstag: string, j: number): string {
  const tag = geburtstag.slice(5);
  return tag === "02-29" && !istSchaltjahr(j) ? `${j}-03-01` : `${j}-${tag}`;
}

export function alterAm(geburtstag: string, datum: string): number {
  const j = jahr(datum);
  return j - jahr(geburtstag) - (datum < geburtstagIm(geburtstag, j) ? 1 : 0);
}

/** Alle Geburtstage der Mitglieder im Zeitraum (inklusive), chronologisch. */
export function geburtstageZwischen(daten: Daten, von: string, bis: string): Geburtstag[] {
  const liste: Geburtstag[] = [];
  for (const kind of mitglieder(daten)) {
    if (!kind.geburtstag) continue;
    for (let j = jahr(von); j <= jahr(bis); j++) {
      const datum = geburtstagIm(kind.geburtstag, j);
      const wird = j - jahr(kind.geburtstag);
      if (datum >= von && datum <= bis && wird > 0 && istMitgliedAm(kind, datum)) liste.push({ kind, datum, wird });
    }
  }
  return liste.sort((a, b) => a.datum.localeCompare(b.datum) || a.kind.vorname.localeCompare(b.kind.vorname, "de"));
}

export const istGratuliert = (g: Geburtstag) => (g.kind.gratuliert ?? 0) >= jahr(g.datum);

/** Abgehakt – oder das Kind war seitdem schon wieder im Training. */
const istErledigt = (daten: Daten, g: Geburtstag, heute: string) =>
  istGratuliert(g) ||
  daten.termine.some((t) => t.datum >= g.datum && t.datum < heute && status(t, g.kind.id) === "da");

export function geburtstagsLage(daten: Daten, heute: string) {
  return {
    heute: geburtstageZwischen(daten, heute, heute),
    nachzuholen: geburtstageZwischen(daten, plusTage(heute, -NACHHOLEN_TAGE), plusTage(heute, -1)).filter(
      (g) => !istErledigt(daten, g, heute)
    ),
    demnaechst: geburtstageZwischen(daten, plusTage(heute, 1), plusTage(heute, 366)),
  };
}

/** Zahl für das Abzeichen am Tab: heute + nachzuholen, solange nicht gratuliert. */
export function offeneGlueckwuensche(daten: Daten, heute: string): number {
  const l = geburtstagsLage(daten, heute);
  return l.nachzuholen.length + l.heute.filter((g) => !istGratuliert(g)).length;
}

export type Erinnerungsplan = Record<string, { titel: string; text: string }>;

const aufzaehlen = (namen: string[]) =>
  namen.length < 2 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`;

/**
 * Benachrichtigungen für die nächsten Monate: am Geburtstag selbst und beim
 * ersten Training danach. Hat das Kind dort nachweislich gefehlt, verschiebt
 * sich die Erinnerung auf das nächste Training.
 */
export function erinnerungsplan(daten: Daten, heute: string): Erinnerungsplan {
  const bis = plusTage(heute, PLAN_TAGE);
  const amTag = new Map<string, Geburtstag[]>();
  const nachtraeglich = new Map<string, Geburtstag[]>();
  const alle = geburtstageZwischen(daten, plusTage(heute, -NACHHOLEN_TAGE), bis).filter((g) => !istGratuliert(g));

  for (const g of alle) if (g.datum >= heute) amTag.set(g.datum, [...(amTag.get(g.datum) ?? []), g]);

  for (const gruppe of daten.gruppen) {
    const trainings = kalender(daten, gruppe, plusTage(heute, -NACHHOLEN_TAGE), bis).flatMap((e) =>
      e.typ === "termin" && !e.termin.abgesagt && !e.termin.datumOffen ? [e.termin] : []
    );
    for (const g of alle) {
      if (gruppeAm(g.kind, g.datum) !== gruppe.id) continue;
      const training = trainings.find(
        (t) => t.datum >= g.datum && !(istErfasst(t) && t.datum < heute && status(t, g.kind.id) !== "da")
      );
      if (!training || training.datum === g.datum || training.datum < heute) continue;
      if (tageZwischen(g.datum, training.datum) > NACHHOLEN_TAGE) continue;
      nachtraeglich.set(training.datum, [...(nachtraeglich.get(training.datum) ?? []), g]);
    }
  }

  const plan: Erinnerungsplan = {};
  for (const tag of new Set([...amTag.keys(), ...nachtraeglich.keys()])) {
    const h = amTag.get(tag) ?? [];
    const n = nachtraeglich.get(tag) ?? [];
    const nachher = aufzaehlen(n.map((g) => `${g.kind.vorname} (${tagMonat(g.datum)})`));
    plan[tag] = h.length
      ? {
          titel: `${aufzaehlen(h.map((g) => g.kind.vorname))} ${h.length > 1 ? "haben" : "hat"} heute Geburtstag`,
          text:
            `${aufzaehlen(h.map((g) => `${g.kind.vorname} wird ${g.wird}`))}.` +
            (n.length ? ` Heute im Training nachträglich gratulieren: ${nachher}.` : ""),
        }
      : { titel: "Heute im Training gratulieren", text: `Geburtstag seit dem letzten Mal: ${nachher}.` };
  }
  return plan;
}
