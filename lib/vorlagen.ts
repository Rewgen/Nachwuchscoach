// Baukasten: Vorlagen → Bausteine eines Trainings, Richtzeiten, Zeit-Ampel,
// Schwerpunkt-Rotation und Vorschläge. Leitfaden angelehnt an den DLV-Stundenaufbau
// (Einstimmung → Hauptteil → Ausklang) und die Pfeiler Laufen, Springen, Werfen.

import { heuteIso, neueId } from "./gestaltung";
import type { Baustein, BausteinVorlage, Daten, Training, Uebung, Vorlage } from "./types";

/** Kern-Schwerpunkte für die Rotation (IDs der Start-Kategorien). */
export const KERN_SCHWERPUNKTE = ["k-rennen", "k-springen", "k-werfen"];

export const DAUER_OPTIONEN = [60, 75, 90];

const b = (teil: Partial<BausteinVorlage> & Pick<BausteinVorlage, "titel" | "anteil" | "hinweis">): BausteinVorlage => ({
  stundenteil: null,
  kategorien: [],
  schwerpunktWaehlbar: false,
  schwerpunkt: null,
  uebungen: [],
  ...teil,
});

const AUFWAERMEN = b({
  titel: "Aufwärmen",
  anteil: 20,
  hinweis: "Alle sofort in Bewegung: Fang- oder Laufspiel, kurz erklären, Tempo langsam steigern.",
  stundenteil: "aufwaermen",
  kategorien: ["k-spiel", "k-rennen"],
});

const ABSCHLUSS = b({
  titel: "Abschluss & Cooldown",
  anteil: 15,
  hinweis: "Gemeinsames Spiel, danach locker auslaufen, kurz dehnen – Feedback-Runde zum Schluss.",
  stundenteil: "abschluss",
  kategorien: ["k-spiel"],
});

const HAUPTTEIL_HINWEIS =
  "Ein Schwerpunkt: Laufen, Springen oder Werfen. Spielerisch einführen, viele Wiederholungen, wenig Wartezeit (kleine Gruppen).";

/** Feste IDs und `geaendert: 0` – eigene Änderungen und Löschungen gewinnen immer. */
export const START_VORLAGEN: Vorlage[] = [
  {
    id: "v-standard",
    name: "Standard: 4 Bausteine",
    beschreibung: "Aufwärmspiel, Koordination, ein Hauptteil mit Schwerpunkt, Abschluss.",
    geaendert: 0,
    bausteine: [
      { ...AUFWAERMEN, titel: "Aufwärmspiel" },
      b({
        titel: "Koordination & Lauf-ABC",
        anteil: 20,
        hinweis: "Schnelle Füße, Gleichgewicht, Rhythmus – Leiter, Reifen, Lauf-ABC. Lieber kurz und sauber.",
        stundenteil: "aufwaermen",
        kategorien: ["k-koordination"],
      }),
      b({
        titel: "Hauptteil",
        anteil: 45,
        hinweis: HAUPTTEIL_HINWEIS,
        stundenteil: "hauptteil",
        schwerpunktWaehlbar: true,
      }),
      ABSCHLUSS,
    ],
  },
  {
    id: "v-klassisch",
    name: "Klassisch: 3 Teile",
    beschreibung: "Aufwärmen, Hauptteil, Abschluss – der klassische Stundenaufbau.",
    geaendert: 0,
    bausteine: [
      AUFWAERMEN,
      b({ titel: "Hauptteil", anteil: 65, hinweis: HAUPTTEIL_HINWEIS, stundenteil: "hauptteil", schwerpunktWaehlbar: true }),
      ABSCHLUSS,
    ],
  },
  {
    id: "v-stationen",
    name: "Stationstraining",
    beschreibung: "Stationsbetrieb mit Laufen, Springen, Werfen und Koordination im Wechsel.",
    geaendert: 0,
    bausteine: [
      AUFWAERMEN,
      b({
        titel: "Stationen",
        anteil: 45,
        hinweis: "3–4 Stationen (z. B. Laufen, Springen, Werfen, Koordination), 3–4 Minuten pro Station, dann im Uhrzeigersinn wechseln. Pro Station eine Übung hinzufügen.",
        stundenteil: "hauptteil",
        kategorien: ["k-rennen", "k-springen", "k-werfen", "k-koordination"],
      }),
      b({
        titel: "Staffel oder Spiel",
        anteil: 20,
        hinweis: "Alle wieder zusammen: Teamstaffel oder Laufspiel.",
        stundenteil: "hauptteil",
        kategorien: ["k-spiel", "k-rennen"],
      }),
      ABSCHLUSS,
    ],
  },
  {
    id: "v-wettkampf",
    name: "Wettkampf-Vorbereitung",
    beschreibung: "Je ein Block Lauf, Sprung und Wurf plus Teamstaffel – angelehnt an die DLV-Kinderwettkampfformen.",
    geaendert: 0,
    bausteine: [
      { ...AUFWAERMEN, anteil: 15 },
      b({
        titel: "Disziplin Lauf",
        anteil: 20,
        hinweis: "Sprint, Hindernis- oder Ausdauerlauf in Wettkampfform. Teamwertung statt Einzelzeit.",
        stundenteil: "hauptteil",
        schwerpunkt: "k-rennen",
        kategorien: ["k-rennen"],
      }),
      b({
        titel: "Disziplin Sprung",
        anteil: 20,
        hinweis: "Zonen statt Zentimeter – jede/r springt oft.",
        stundenteil: "hauptteil",
        schwerpunkt: "k-springen",
        kategorien: ["k-springen"],
      }),
      b({
        titel: "Disziplin Wurf",
        anteil: 20,
        hinweis: "Zielwurf oder Zonenweitwurf, klare Wurf- und Holkommandos.",
        stundenteil: "hauptteil",
        schwerpunkt: "k-werfen",
        kategorien: ["k-werfen"],
      }),
      b({
        titel: "Teamstaffel",
        anteil: 15,
        hinweis: "Pendel- oder Hindernisstaffel als gemeinsamer Höhepunkt.",
        stundenteil: "hauptteil",
        kategorien: ["k-rennen", "k-spiel"],
      }),
      { ...ABSCHLUSS, anteil: 10 },
    ],
  },
];

export const STANDARD_VORLAGE_ID = "v-standard";

/** Auf 5 Minuten runden, mindestens 5. */
const runde5 = (m: number) => Math.max(5, Math.round(m / 5) * 5);

export function bausteinAusVorlage(bv: BausteinVorlage, dauer: number, uebungen?: Map<string, Uebung>): Baustein {
  return {
    id: neueId("b"),
    titel: bv.titel,
    hinweis: bv.hinweis,
    minuten: runde5((bv.anteil / 100) * dauer),
    stundenteil: bv.stundenteil,
    kategorien: bv.kategorien,
    schwerpunktWaehlbar: bv.schwerpunktWaehlbar,
    schwerpunkt: bv.schwerpunkt,
    eintraege: bv.uebungen.filter((id) => !uebungen || uebungen.has(id)).map((uebungId) => ({ uebungId, erledigt: false })),
  };
}

export function trainingAusVorlage(
  v: Vorlage | undefined,
  datum: string,
  dauer: number,
  daten: Daten,
  uebungen: Map<string, Uebung>
): Training {
  const jetzt = Date.now();
  const id = neueId("t");
  const bausteine = (v?.bausteine ?? []).map((bv) => bausteinAusVorlage(bv, dauer, uebungen));
  const t: Training = {
    id,
    datum,
    titel: "",
    notiz: "",
    dauer,
    vorlageId: v?.id ?? null,
    bausteine,
    gepackt: [],
    erstellt: jetzt,
    geaendert: jetzt,
  };
  // Hauptteile ohne festen Schwerpunkt bekommen den Rotations-Vorschlag.
  for (const bs of t.bausteine) {
    if (bs.schwerpunktWaehlbar && !bs.schwerpunkt) bs.schwerpunkt = schwerpunktVorschlag(daten, t)?.id ?? null;
  }
  return t;
}

export function vorlageAusTraining(t: Training, name: string, mitUebungen: boolean): Vorlage {
  const summe = t.bausteine.reduce((s, x) => s + x.minuten, 0) || 1;
  return {
    id: neueId("v"),
    name,
    beschreibung: `Aus dem Training vom ${new Date(`${t.datum}T12:00:00`).toLocaleDateString("de-DE")}`,
    geaendert: Date.now(),
    bausteine: t.bausteine.map((x) => ({
      titel: x.titel,
      anteil: Math.round((x.minuten / summe) * 100),
      hinweis: x.hinweis,
      stundenteil: x.stundenteil,
      kategorien: x.kategorien,
      schwerpunktWaehlbar: x.schwerpunktWaehlbar,
      schwerpunkt: x.schwerpunktWaehlbar ? null : x.schwerpunkt,
      uebungen: mitUebungen ? x.eintraege.map((e) => e.uebungId) : [],
    })),
  };
}

export function neuerHauptteil(t: Training): Baustein {
  const anzahl = t.bausteine.filter((x) => x.schwerpunktWaehlbar).length;
  return {
    id: neueId("b"),
    titel: `Hauptteil ${anzahl + 1}`,
    hinweis: "Zweiter Schwerpunkt oder Wettkampfform/Staffel – am besten eine andere Disziplin als im ersten Hauptteil.",
    minuten: 15,
    stundenteil: "hauptteil",
    kategorien: [],
    schwerpunktWaehlbar: true,
    schwerpunkt: schwerpunktVorschlag(undefined, t)?.id ?? null,
    eintraege: [],
  };
}

export function leererBaustein(): Baustein {
  return {
    id: neueId("b"),
    titel: "Neuer Baustein",
    hinweis: "",
    minuten: 10,
    stundenteil: null,
    kategorien: [],
    schwerpunktWaehlbar: false,
    schwerpunkt: null,
    eintraege: [],
  };
}

/**
 * Weiteren Hauptteil ergänzen: Er bekommt die Hälfte der Richtzeit des
 * letzten Hauptteils, damit die Gesamtdauer gleich bleibt.
 */
export function hauptteilErgaenzen(t: Training): Baustein[] {
  const neu = neuerHauptteil(t);
  const bausteine = [...t.bausteine];
  let quelle = -1;
  bausteine.forEach((x, i) => {
    if (x.schwerpunktWaehlbar || x.stundenteil === "hauptteil") quelle = i;
  });
  if (quelle >= 0 && bausteine[quelle].minuten >= 20) {
    const haelfte = Math.round(bausteine[quelle].minuten / 2 / 5) * 5;
    bausteine[quelle] = { ...bausteine[quelle], minuten: bausteine[quelle].minuten - haelfte };
    neu.minuten = haelfte;
  }
  return vorAbschlussEinfuegen(bausteine, neu);
}

/** Neuer Baustein vor dem ersten Abschluss-Baustein einfügen. */
export function vorAbschlussEinfuegen(bausteine: Baustein[], neu: Baustein): Baustein[] {
  const i = bausteine.findIndex((x) => x.stundenteil === "abschluss");
  return i < 0 ? [...bausteine, neu] : [...bausteine.slice(0, i), neu, ...bausteine.slice(i)];
}

/** Richtzeiten proportional auf eine neue Gesamtdauer verteilen. */
export function minutenVerteilen(bausteine: Baustein[], dauer: number): Baustein[] {
  const summe = bausteine.reduce((s, x) => s + x.minuten, 0);
  if (!summe) return bausteine;
  return bausteine.map((x) => ({ ...x, minuten: runde5((x.minuten / summe) * dauer) }));
}

export function bausteinDauer(bs: Baustein, uebungen: Map<string, Uebung>): number {
  return bs.eintraege.reduce((s, e) => s + (uebungen.get(e.uebungId)?.dauer ?? 0), 0);
}

export type Ampel = "leer" | "wenig" | "passt" | "zuviel";

/** Grün bei 80–115 % der Richtzeit, gelb darunter, rot darüber. */
export function ampel(ist: number, soll: number): Ampel {
  if (ist === 0) return "leer";
  if (!soll) return "passt";
  const q = ist / soll;
  if (q < 0.8) return "wenig";
  if (q > 1.15) return "zuviel";
  return "passt";
}

export const AMPEL_STIL: Record<Ampel, { klasse: string; punkt: string }> = {
  leer: { klasse: "bg-papier text-tinte-leise", punkt: "bg-linie-stark" },
  wenig: { klasse: "bg-amber-100 text-amber-800", punkt: "bg-amber-400" },
  passt: { klasse: "bg-emerald-100 text-emerald-800", punkt: "bg-emerald-500" },
  zuviel: { klasse: "bg-red-100 text-red-700", punkt: "bg-red-500" },
};

export function ampelText(ist: number, soll: number): string {
  const a = ampel(ist, soll);
  if (a === "leer") return `${soll} min frei`;
  if (a === "wenig") return `${ist}/${soll} min · noch ${soll - ist} frei`;
  if (a === "zuviel") return `${ist}/${soll} min · ${ist - soll} zu viel`;
  return `${ist}/${soll} min`;
}

/** Wann war welcher Kern-Schwerpunkt zuletzt dran (Datum oder null)? */
export function letzteSchwerpunkte(daten: Daten | undefined, ausser?: string): Map<string, string | null> {
  const letzte = new Map<string, string | null>(KERN_SCHWERPUNKTE.map((k) => [k, null]));
  if (!daten) return letzte;
  const heute = heuteIso();
  for (const t of daten.trainings) {
    if (t.id === ausser || t.datum > heute) continue;
    for (const bs of t.bausteine ?? []) {
      if (bs.schwerpunkt && letzte.has(bs.schwerpunkt)) {
        const bisher = letzte.get(bs.schwerpunkt);
        if (!bisher || t.datum > bisher) letzte.set(bs.schwerpunkt, t.datum);
      }
    }
  }
  return letzte;
}

/**
 * Schwerpunkt, der am längsten nicht dran war – ohne die, die im Training schon
 * vergeben sind. Liefert die Kategorie-ID plus das letzte Datum.
 */
export function schwerpunktVorschlag(
  daten: Daten | undefined,
  t: Training
): { id: string; zuletzt: string | null } | null {
  const vergeben = new Set(t.bausteine.map((x) => x.schwerpunkt).filter(Boolean));
  const letzte = letzteSchwerpunkte(daten, t.id);
  const kandidaten = KERN_SCHWERPUNKTE.filter((k) => !vergeben.has(k));
  if (kandidaten.length === 0) return null;
  kandidaten.sort((a, b2) => (letzte.get(a) ?? "").localeCompare(letzte.get(b2) ?? ""));
  return { id: kandidaten[0], zuletzt: letzte.get(kandidaten[0]) ?? null };
}

/** Wie gut passt eine Übung in einen Baustein? 0 = gar nicht. */
export function passung(u: Uebung, bs: Baustein): number {
  let punkte = 0;
  if (bs.stundenteil && u.stundenteil === bs.stundenteil) punkte += 2;
  // Übung ist ausdrücklich für einen anderen Stundenteil gedacht.
  if (bs.stundenteil && u.stundenteil && u.stundenteil !== bs.stundenteil) punkte -= 2;
  if (bs.schwerpunkt && u.kategorien.includes(bs.schwerpunkt)) punkte += 3;
  if (bs.kategorien.some((k) => u.kategorien.includes(k))) punkte += 1;
  return punkte;
}

/** Baustein, in den eine Übung beim schnellen Hinzufügen am besten passt. */
export function passenderBaustein(t: Training, u: Uebung): Baustein | undefined {
  if (t.bausteine.length === 0) return undefined;
  let bester = t.bausteine[0];
  let besterWert = -1;
  for (const bs of t.bausteine) {
    const w = passung(u, bs);
    if (w > besterWert) {
      bester = bs;
      besterWert = w;
    }
  }
  if (besterWert <= 0) return t.bausteine.find((x) => x.stundenteil === "hauptteil") ?? t.bausteine[0];
  return bester;
}

/** Alle Übungs-IDs eines Trainings (über alle Bausteine). */
export function alleEintraege(t: Training) {
  return t.bausteine.flatMap((bs) => bs.eintraege);
}

/** Ältere Trainings (flache Liste `eintraege`) in einen Baustein „Übungen“ umwandeln. */
export function trainingNormalisieren(t: Training & { eintraege?: Training["bausteine"][number]["eintraege"] }): Training {
  if (Array.isArray(t.bausteine)) return t;
  const eintraege = t.eintraege ?? [];
  const { eintraege: _alt, ...rest } = t;
  void _alt;
  return {
    ...rest,
    dauer: t.dauer ?? 60,
    vorlageId: t.vorlageId ?? null,
    bausteine: [
      {
        id: `b-${t.id}`,
        titel: "Übungen",
        hinweis: "",
        minuten: t.dauer ?? 60,
        stundenteil: null,
        kategorien: [],
        schwerpunktWaehlbar: false,
        schwerpunkt: null,
        eintraege,
      },
    ],
  };
}

/** Bringt ältere Datenstände auf die aktuelle Form. */
export function datenNormalisieren(d: Daten): Daten {
  return {
    ...d,
    trainings: d.trainings.map((t) => trainingNormalisieren(t)),
    vorlagen: d.vorlagen ?? [],
    gruppen: d.gruppen ?? [],
    kinder: d.kinder ?? [],
    termine: d.termine ?? [],
  };
}
