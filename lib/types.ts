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

export interface Daten {
  kategorien: Kategorie[];
  uebungen: Uebung[];
  trainings: Training[];
  vorlagen: Vorlage[];
  /** Gelöschte IDs mit Zeitpunkt – damit Löschungen auf allen Geräten ankommen. */
  geloescht: Record<string, number>;
}
