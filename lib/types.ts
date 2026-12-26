// Datenmodell. Alle Einträge tragen `geaendert` (ms seit 1970) – der Sync
// entscheidet damit pro Eintrag, welche Version gewinnt (lib/sync.ts).

export type Ort = "drinnen" | "draussen" | "beides";
export type Stundenteil = "aufwaermen" | "hauptteil" | "abschluss";
export type Altersklasse = "u8" | "u10" | "u12" | "u14";

export interface Kategorie {
  id: string;
  name: string;
  /** Schlüssel aus FARBEN (lib/gestaltung.ts) */
  farbe: string;
  /** Schlüssel aus ICONS (components/KategorieIcon.tsx) */
  icon: string;
  geaendert: number;
}

export interface Equipment {
  name: string;
  /** null = Anzahl egal */
  anzahl: number | null;
}

export interface Uebung {
  id: string;
  name: string;
  kurz: string;
  ablauf: string;
  kategorien: string[];
  dauer: number | null;
  ort: Ort | null;
  stundenteil: Stundenteil | null;
  alter: Altersklasse[];
  equipment: Equipment[];
  erstellt: number;
  geaendert: number;
}

export interface TrainingEintrag {
  uebungId: string;
  erledigt: boolean;
}

/** Baustein einer Vorlage – Richtzeit als Anteil an der Trainingsdauer. */
export interface BausteinVorlage {
  titel: string;
  /** Prozent der Trainingsdauer */
  anteil: number;
  hinweis: string;
  stundenteil: Stundenteil | null;
  /** Kategorien, deren Übungen hier gut passen (für Vorschläge). */
  kategorien: string[];
  /** Hauptteil-artig: Schwerpunkt wählbar, mit Rotations-Vorschlag. */
  schwerpunktWaehlbar: boolean;
  /** Fest voreingestellter Schwerpunkt (Kategorie-ID). */
  schwerpunkt: string | null;
  /** Übungen, die beim Anlegen gleich übernommen werden (aus „Training als Vorlage“). */
  uebungen: string[];
}

export interface Vorlage {
  id: string;
  name: string;
  beschreibung: string;
  bausteine: BausteinVorlage[];
  geaendert: number;
}

export interface Baustein {
  id: string;
  titel: string;
  hinweis: string;
  /** Richtzeit in Minuten */
  minuten: number;
  stundenteil: Stundenteil | null;
  kategorien: string[];
  schwerpunktWaehlbar: boolean;
  schwerpunkt: string | null;
  eintraege: TrainingEintrag[];
}

export interface Training {
  id: string;
  /** YYYY-MM-DD */
  datum: string;
  titel: string;
  notiz: string;
  /** Geplante Gesamtdauer in Minuten */
  dauer: number;
  vorlageId: string | null;
  bausteine: Baustein[];
  /** Normalisierte Materialnamen, die schon eingepackt sind. */
  gepackt: string[];
  erstellt: number;
  geaendert: number;
}

/** Trainingsgruppe mit festem Wochentag – daraus entstehen die Termine. */
export interface Gruppe {
  id: string;
  name: string;
  /** 0 = Sonntag … 6 = Samstag */
  wochentag: number;
  /** "HH:MM" oder leer */
  uhrzeit: string;
  /** Höchstes Alter am Jahresende (Stichtag 31.12.); null = keine Grenze */
  maxAlter: number | null;
  geaendert: number;
}

/** Mitglied oder Kind auf der Warteliste – Aufnehmen ändert nur den Status. */
export interface Kind {
  id: string;
  status: "mitglied" | "warteliste";
  vorname: string;
  nachname: string;
  /** YYYY-MM-DD */
  geburtstag: string | null;
  /** Nur nötig, wenn der Geburtstag fehlt; auch „2018/2019“ */
  jahrgang: string;
  /** Gruppenzugehörigkeit mit Beginn (null = von Anfang an), aufsteigend sortiert. */
  gruppen: { gruppeId: string; ab: string | null }[];
  /** Mitglied seit (null = schon immer) – davor zählen keine Fehltermine. */
  seit: string | null;
  trikot: "" | "vorhanden" | "bestellt" | "fehlt";
  trikotGroesse: string;
  kontaktName: string;
  telefon: string;
  email: string;
  notiz: string;
  /** Warteliste: Datum des ersten Kontakts */
  kontaktAm: string | null;
  /** Jahr, in dem zuletzt gratuliert wurde */
  gratuliert: number | null;
  erstellt: number;
  geaendert: number;
}

export type Anwesend = "da" | "entschuldigt";

/**
 * Trainingstermin mit Anwesenheit. Regeltermine entstehen rechnerisch aus der
 * Gruppe und werden erst gespeichert, wenn etwas eingetragen wird.
 */
export interface Termin {
  id: string;
  /** null = alle Gruppen (Sondertermin) */
  gruppeId: string | null;
  datum: string;
  /** Datum ist nur ein Platzhalter */
  datumOffen: boolean;
  art: "training" | "event";
  titel: string;
  abgesagt: boolean;
  notiz: string;
  /** Pro Kind mit eigenem Zeitstempel, damit zwei Geräte sich nicht überschreiben. */
  anwesenheit: Record<string, { s: Anwesend | null; z: number }>;
  geaendert: number;
}

export interface Daten {
  kategorien: Kategorie[];
  uebungen: Uebung[];
  trainings: Training[];
  vorlagen: Vorlage[];
  gruppen: Gruppe[];
  kinder: Kind[];
  termine: Termin[];
  /** Gelöschte IDs mit Zeitpunkt – damit Löschungen auf allen Geräten ankommen. */
  geloescht: Record<string, number>;
}
