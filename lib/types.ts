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

export interface Training {
  id: string;
  /** YYYY-MM-DD */
  datum: string;
  titel: string;
  notiz: string;
  eintraege: TrainingEintrag[];
  /** Normalisierte Materialnamen, die schon eingepackt sind. */
  gepackt: string[];
  erstellt: number;
  geaendert: number;
}

export interface Daten {
  kategorien: Kategorie[];
  uebungen: Uebung[];
  trainings: Training[];
  /** Gelöschte IDs mit Zeitpunkt – damit Löschungen auf allen Geräten ankommen. */
  geloescht: Record<string, number>;
}
