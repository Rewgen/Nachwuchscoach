// Gruppen, Termine und Anwesenheit. Regeltermine werden aus dem Wochentag der
// Gruppe berechnet (ohne NRW-Ferien und Feiertage) und erst gespeichert, wenn
// jemand etwas einträgt.

import { jahr, plusTage, wochentag } from "./datum";
import { trainingsfrei } from "./ferien";
import type { Daten, Gruppe, Kind, Termin } from "./types";

/** Feste IDs und `geaendert: 0` – eigene Änderungen gewinnen immer. */
export const START_GRUPPEN: Gruppe[] = [
  { id: "g-u10", name: "U10", wochentag: 1, uhrzeit: "", maxAlter: 9, geaendert: 0 },
  { id: "g-ue10", name: "Ü10", wochentag: 1, uhrzeit: "", maxAlter: null, geaendert: 0 },
];

/** Jüngste Gruppe zuerst. */
export function gruppenSortiert(gruppen: Gruppe[]): Gruppe[] {
  return [...gruppen].sort(
    (a, b) => (a.maxAlter ?? 999) - (b.maxAlter ?? 999) || a.name.localeCompare(b.name, "de")
  );
}

export function leeresKind(status: Kind["status"], id: string, jetzt: number, heute: string): Kind {
  return {
    id,
    status,
    vorname: "",
    nachname: "",
    geburtstag: null,
    jahrgang: "",
    gruppen: [],
    seit: status === "mitglied" ? heute : null,
    trikot: "",
    trikotGroesse: "",
    kontaktName: "",
    telefon: "",
    email: "",
    notiz: "",
    kontaktAm: status === "warteliste" ? heute : null,
    gratuliert: null,
    erstellt: jetzt,
    geaendert: jetzt,
  };
}

export function kindName(k: Kind): string {
  const name = `${k.vorname} ${k.nachname}`.trim();
  if (name) return name;
  return k.kontaktName ? `Kind von ${k.kontaktName}` : "Name offen";
}

export function initialen(k: Kind): string {
  const teile = [k.vorname, k.nachname].filter(Boolean).map((t) => t[0].toUpperCase());
  return teile.join("") || "?";
}

export function gruppeAm(k: Kind, datum: string): string | null {
  let treffer: string | null = null;
  for (const g of k.gruppen) if (!g.ab || g.ab <= datum) treffer = g.gruppeId;
  return treffer;
}

/** Gruppe ab einem Tag setzen; spätere, geplante Wechsel entfallen dadurch. */
export function gruppeSetzen(k: Kind, gruppeId: string, ab: string | null): Kind["gruppen"] {
  if (!ab || k.gruppen.length === 0) return [{ gruppeId, ab: null }];
  const vorher = k.gruppen.filter((g) => !g.ab || g.ab < ab);
  const letzte = vorher[vorher.length - 1];
  if (letzte?.gruppeId === gruppeId) return vorher;
  return [...vorher, { gruppeId, ab: vorher.length ? ab : null }];
}

export const istMitgliedAm = (k: Kind, datum: string) =>
  k.status === "mitglied" && (!k.seit || k.seit <= datum);

export function mitglieder(daten: Daten): Kind[] {
  return daten.kinder.filter((k) => k.status === "mitglied");
}

/** Reihenfolge der Eintragung = Platz auf der Warteliste. */
export function warteliste(daten: Daten): Kind[] {
  return daten.kinder.filter((k) => k.status === "warteliste").sort((a, b) => a.erstellt - b.erstellt);
}

// ---------- Jahrgang und Altersgruppe ----------

/** Mögliche Geburtsjahre, z. B. [2017] oder [2018, 2019]. */
export function jahrgaenge(k: Kind): number[] {
  if (k.geburtstag) return [jahr(k.geburtstag)];
  return (k.jahrgang.match(/\b(19|20)\d{2}\b/g) ?? []).map(Number);
}

/** Im Dezember zählt schon das neue Jahr, weil dann die Gruppen wechseln. */
export const stichjahr = (heute: string) => (heute.slice(5, 7) === "12" ? jahr(heute) + 1 : jahr(heute));

export function gruppeFuerJahrgang(gruppen: Gruppe[], jahrgang: number, imJahr: number): Gruppe | undefined {
  return gruppenSortiert(gruppen).find((g) => g.maxAlter === null || imJahr - jahrgang <= g.maxAlter);
}

/** Passende Gruppe – nur wenn alle möglichen Jahrgänge dieselbe ergeben. */
export function passendeGruppe(k: Kind, gruppen: Gruppe[], heute: string): Gruppe | undefined {
  const treffer = new Set(jahrgaenge(k).map((j) => gruppeFuerJahrgang(gruppen, j, stichjahr(heute))));
  return treffer.size === 1 ? [...treffer][0] : undefined;
}

export interface Wechsel {
  kind: Kind;
  von: Gruppe;
  nach: Gruppe;
}

/** Kinder, die aus ihrer Gruppe herauswachsen (im Dezember: zum 1. Januar). */
export function wechselVorschlaege(daten: Daten, heute: string): { ab: string; wechsel: Wechsel[] } {
  const j = stichjahr(heute);
  const ab = j > jahr(heute) ? `${j}-01-01` : heute;
  const wechsel: Wechsel[] = [];
  for (const kind of mitglieder(daten)) {
    const von = daten.gruppen.find((g) => g.id === gruppeAm(kind, ab));
    const jg = jahrgaenge(kind);
    if (!von || von.maxAlter === null || jg.length !== 1 || j - jg[0] <= von.maxAlter) continue;
    const nach = gruppeFuerJahrgang(daten.gruppen, jg[0], j);
    if (nach && nach.id !== von.id) wechsel.push({ kind, von, nach });
  }
  wechsel.sort((a, b) => kindName(a.kind).localeCompare(kindName(b.kind), "de"));
  return { ab, wechsel };
}

// ---------- Termine ----------

export const regelTerminId = (gruppeId: string, datum: string) => `a-${gruppeId}-${datum}`;

export function neuerTermin(teil: Pick<Termin, "id" | "gruppeId" | "datum"> & Partial<Termin>): Termin {
  return {
    datumOffen: false,
    art: "training",
    titel: "",
    abgesagt: false,
    notiz: "",
    anwesenheit: {},
    geaendert: 0,
    ...teil,
  };
}

export type Kalendereintrag =
  | { typ: "termin"; datum: string; termin: Termin }
  | { typ: "frei"; datum: string; grund: string };

/** Alle Termine einer Gruppe im Zeitraum, dazu die ausfallenden Regeltage. */
export function kalender(daten: Daten, gruppe: Gruppe, von: string, bis: string): Kalendereintrag[] {
  const eintraege: Kalendereintrag[] = [];
  const gespeichert = new Map(
    daten.termine
      .filter((t) => (t.gruppeId === gruppe.id || t.gruppeId === null) && t.datum >= von && t.datum <= bis)
      .map((t) => [t.id, t])
  );
  const start = plusTage(von, (gruppe.wochentag - wochentag(von) + 7) % 7);
  for (let datum = start; datum <= bis; datum = plusTage(datum, 7)) {
    const id = regelTerminId(gruppe.id, datum);
    if (gespeichert.has(id)) continue;
    const grund = trainingsfrei(datum);
    eintraege.push(
      grund
        ? { typ: "frei", datum, grund }
        : { typ: "termin", datum, termin: neuerTermin({ id, gruppeId: gruppe.id, datum }) }
    );
  }
  for (const termin of gespeichert.values()) eintraege.push({ typ: "termin", datum: termin.datum, termin });
  return eintraege.sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Nächster Termin ab heute, der stattfindet und ein festes Datum hat. */
export function naechsterTermin(daten: Daten, gruppe: Gruppe, heute: string): Termin | undefined {
  for (const e of kalender(daten, gruppe, heute, plusTage(heute, 120))) {
    if (e.typ === "termin" && !e.termin.abgesagt && !e.termin.datumOffen) return e.termin;
  }
  return undefined;
}

export const status = (t: Termin, kindId: string) => t.anwesenheit[kindId]?.s ?? null;

/** Eingetragen heißt: mindestens ein Kind ist als „da“ abgehakt. */
export const istErfasst = (t: Termin) => !t.abgesagt && Object.values(t.anwesenheit).some((e) => e.s === "da");

/** Wer an diesem Tag erwartet wird – plus alle, für die etwas eingetragen ist. */
export function kinderFuerTermin(daten: Daten, t: Termin): Kind[] {
  return daten.kinder
    .filter((k) => {
      if (status(t, k.id)) return true;
      if (!istMitgliedAm(k, t.datum)) return false;
      const g = gruppeAm(k, t.datum);
      return t.gruppeId === null ? g !== null : g === t.gruppeId;
    })
    .sort((a, b) => kindName(a).localeCompare(kindName(b), "de"));
}

export function terminZahlen(daten: Daten, t: Termin) {
  const kinder = kinderFuerTermin(daten, t);
  return {
    gesamt: kinder.length,
    da: kinder.filter((k) => status(t, k.id) === "da").length,
    entschuldigt: kinder.filter((k) => status(t, k.id) === "entschuldigt").length,
  };
}

/** Beteiligung eines Kindes an allen eingetragenen Trainings. */
export function beteiligung(daten: Daten, k: Kind, heute: string): { da: number; gesamt: number } {
  let da = 0;
  let gesamt = 0;
  for (const t of daten.termine) {
    if (t.art !== "training" || t.datum > heute || !istErfasst(t)) continue;
    const s = status(t, k.id);
    if (!s && !(istMitgliedAm(k, t.datum) && gruppeAm(k, t.datum) === t.gruppeId)) continue;
    gesamt++;
    if (s === "da") da++;
  }
  return { da, gesamt };
}
