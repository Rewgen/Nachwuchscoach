"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { START_KATEGORIEN } from "./gestaltung";
import { START_GRUPPEN } from "./kinder";
import { LEERE_DATEN, mische } from "./sync";
import { abgleichen, Abgleichfehler, codeGueltig, codeNormalisieren, neuerCode, type Merkstand } from "./sync-client";
import type {
  Altersklasse,
  Anwesend,
  Daten,
  Gruppe,
  Kategorie,
  Kind,
  Ort,
  Stundenteil,
  Termin,
  Training,
  Uebung,
  Vorlage,
} from "./types";
import { datenNormalisieren, passenderBaustein, START_VORLAGEN } from "./vorlagen";

// Alle Daten liegen lokal (localStorage) und werden – falls ein Sync-Code
// eingerichtet ist – automatisch und verschlüsselt über /api/sync abgeglichen.

const SCHLUESSEL = {
  daten: "nwc2-daten",
  code: "nwc2-sync-code",
  eigenerCode: "nwc2-sync-eigener-code",
  zuletzt: "nwc2-sync-zuletzt",
  ansicht: "nwc2-ansicht",
  tipps: "nwc2-tipps",
};

const START: Daten = {
  ...LEERE_DATEN,
  kategorien: START_KATEGORIEN,
  vorlagen: START_VORLAGEN,
  gruppen: START_GRUPPEN,
};

/** Eintrag mit frischem Zeitstempel ersetzen oder anhängen. */
function ablegen<T extends { id: string; geaendert: number }>(liste: T[], eintrag: T): T[] {
  const neu = { ...eintrag, geaendert: Date.now() };
  return liste.some((x) => x.id === neu.id) ? liste.map((x) => (x.id === neu.id ? neu : x)) : [...liste, neu];
}

function lesen<T>(schluessel: string, standard: T): T {
  try {
    const roh = localStorage.getItem(schluessel);
    return roh ? (JSON.parse(roh) as T) : standard;
  } catch {
    return standard;
  }
}

function schreiben(schluessel: string, wert: unknown) {
  try {
    if (wert === null) localStorage.removeItem(schluessel);
    else localStorage.setItem(schluessel, JSON.stringify(wert));
  } catch {
    // Speicher voll/gesperrt – App läuft weiter, Sync sichert die Daten.
  }
}

export type SyncStatus = "aus" | "ok" | "laeuft" | "offline" | "fehler";

export interface UebungFilter {
  suche: string;
  kategorien: string[];
  ort: Ort | null;
  alter: Altersklasse[];
  stundenteil: Stundenteil | null;
  sortierung: "neu" | "name" | "dauer" | "kategorie";
}

export const LEERER_FILTER: UebungFilter = {
  suche: "",
  kategorien: [],
  ort: null,
  alter: [],
  stundenteil: null,
  sortierung: "neu",
};

interface Speicher {
  bereit: boolean;
  daten: Daten;
  kategorien: Kategorie[];
  vorlagen: Vorlage[];
  kategorieNachId: Map<string, Kategorie>;
  uebungNachId: Map<string, Uebung>;
  uebungSpeichern: (u: Uebung) => void;
  uebungLoeschen: (id: string) => void;
  kategorieSpeichern: (k: Kategorie) => void;
  kategorieLoeschen: (id: string) => void;
  trainingSpeichern: (t: Training) => void;
  trainingLoeschen: (id: string) => void;
  /** Fügt in den angegebenen oder den passendsten Baustein ein; liefert dessen Titel. */
  zumTraining: (trainingId: string, uebungId: string, bausteinId?: string) => string | null;
  vorlageSpeichern: (v: Vorlage) => void;
  vorlageLoeschen: (id: string) => void;
  tipps: boolean;
  setTipps: (an: boolean) => void;
  kindSpeichern: (...kinder: Kind[]) => void;
  kindLoeschen: (id: string) => void;
  gruppeSpeichern: (g: Gruppe) => void;
  gruppeLoeschen: (id: string) => void;
  terminSpeichern: (t: Termin) => void;
  terminLoeschen: (id: string) => void;
  /** Trägt für die Kinder denselben Status ein; legt den Termin bei Bedarf an. */
  anwesenheitSetzen: (t: Termin, kindIds: string[], s: Anwesend | null) => void;
  importieren: (d: Daten) => void;
  sync: { code: string | null; status: SyncStatus; zuletzt: number | null; meldung: string };
  syncEinrichten: () => void;
  /** Liefert eine Fehlermeldung oder null bei Erfolg. */
  syncVerbinden: (eingabe: string) => Promise<string | null>;
  syncTrennen: () => void;
  jetztSyncen: () => void;
  ansicht: "karten" | "tabelle";
  setAnsicht: (a: "karten" | "tabelle") => void;
  filter: UebungFilter;
  setFilter: (f: UebungFilter | ((alt: UebungFilter) => UebungFilter)) => void;
}

const Kontext = createContext<Speicher | null>(null);

export function SpeicherProvider({ children }: { children: React.ReactNode }) {
  const [bereit, setBereit] = useState(false);
  const [daten, setDatenState] = useState<Daten>(START);
  const [code, setCode] = useState<string | null>(null);
  const [status, setStatus] = useState<SyncStatus>("aus");
  const [meldung, setMeldung] = useState("");
  const [zuletzt, setZuletzt] = useState<number | null>(null);
  const [ansicht, setAnsichtState] = useState<"karten" | "tabelle">("karten");
  const [filter, setFilter] = useState<UebungFilter>(LEERER_FILTER);
  const [tipps, setTippsState] = useState(true);

  const datenRef = useRef<Daten>(START);
  const codeRef = useRef<string | null>(null);
  const laeuftRef = useRef(false);
  const nochmalRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const merkstandRef = useRef<Merkstand | null>(null);

  const setDaten = useCallback((f: (alt: Daten) => Daten) => {
    setDatenState((alt) => {
      const neu = f(alt);
      datenRef.current = neu;
      return neu;
    });
  }, []);

  const hochladen = useCallback(async () => {
    const c = codeRef.current;
    if (!c) return;
    if (laeuftRef.current) {
      nochmalRef.current = true;
      return;
    }
    laeuftRef.current = true;
    setStatus("laeuft");
    try {
      const merkstand = await abgleichen(c, () => datenRef.current, merkstandRef.current, {
        eigenerCode: lesen(SCHLUESSEL.eigenerCode, "") === c,
      });
      if (codeRef.current !== c) return;
      if (merkstand !== merkstandRef.current) {
        merkstandRef.current = merkstand;
        setDaten((lokal) => datenNormalisieren(mische(merkstand.daten, lokal)));
      }
      const jetzt = Date.now();
      setZuletzt(jetzt);
      schreiben(SCHLUESSEL.zuletzt, jetzt);
      setStatus("ok");
      setMeldung("");
    } catch (e) {
      const fachlich = e instanceof Abgleichfehler;
      setStatus(fachlich ? "fehler" : "offline");
      setMeldung(fachlich ? e.message : "Keine Verbindung – Änderungen werden nachgereicht.");
    } finally {
      laeuftRef.current = false;
      if (nochmalRef.current) {
        nochmalRef.current = false;
        void hochladen();
      }
    }
  }, [setDaten]);

  const spaeterHochladen = useCallback(() => {
    if (!codeRef.current) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void hochladen(), 1200);
  }, [hochladen]);

  const aendern = useCallback(
    (f: (alt: Daten) => Daten) => {
      setDaten(f);
      spaeterHochladen();
    },
    [setDaten, spaeterHochladen]
  );

  // Laden
  useEffect(() => {
    const gespeichert = lesen<Daten>(SCHLUESSEL.daten, LEERE_DATEN);
    const start = datenNormalisieren(mische(START, gespeichert));
    datenRef.current = start;
    setDatenState(start);
    const c = lesen<string | null>(SCHLUESSEL.code, null);
    codeRef.current = c;
    setCode(c);
    setZuletzt(lesen<number | null>(SCHLUESSEL.zuletzt, null));
    setAnsichtState(lesen(SCHLUESSEL.ansicht, "karten"));
    setTippsState(lesen(SCHLUESSEL.tipps, true));
    setBereit(true);
    if (c) void hochladen();
  }, [hochladen]);

  // Lokal sichern
  useEffect(() => {
    if (bereit) schreiben(SCHLUESSEL.daten, daten);
  }, [bereit, daten]);

  // Andere Geräte: beim Zurückkehren, bei Netz und regelmäßig abgleichen.
  useEffect(() => {
    if (!code) return;
    const sichtbar = () => {
      if (document.visibilityState === "visible") void hochladen();
    };
    const online = () => void hochladen();
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("online", online);
    const intervall = setInterval(sichtbar, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", sichtbar);
      window.removeEventListener("online", online);
      clearInterval(intervall);
    };
  }, [code, hochladen]);

  const uebungSpeichern = useCallback(
    (u: Uebung) =>
      aendern((d) => {
        const neu = { ...u, geaendert: Date.now() };
        const da = d.uebungen.some((x) => x.id === u.id);
        return { ...d, uebungen: da ? d.uebungen.map((x) => (x.id === u.id ? neu : x)) : [...d.uebungen, neu] };
      }),
    [aendern]
  );

  const uebungLoeschen = useCallback(
    (id: string) =>
      aendern((d) => {
        const jetzt = Date.now();
        return {
          ...d,
          uebungen: d.uebungen.filter((x) => x.id !== id),
          trainings: d.trainings.map((t) =>
            t.bausteine.some((bs) => bs.eintraege.some((e) => e.uebungId === id))
              ? {
                  ...t,
                  bausteine: t.bausteine.map((bs) => ({ ...bs, eintraege: bs.eintraege.filter((e) => e.uebungId !== id) })),
                  geaendert: jetzt,
                }
              : t
          ),
          geloescht: { ...d.geloescht, [id]: jetzt },
        };
      }),
    [aendern]
  );

  const kategorieSpeichern = useCallback(
    (k: Kategorie) =>
      aendern((d) => {
        const neu = { ...k, geaendert: Date.now() };
        const da = d.kategorien.some((x) => x.id === k.id);
        return {
          ...d,
          kategorien: da ? d.kategorien.map((x) => (x.id === k.id ? neu : x)) : [...d.kategorien, neu],
        };
      }),
    [aendern]
  );

  const kategorieLoeschen = useCallback(
    (id: string) =>
      aendern((d) => {
        const jetzt = Date.now();
        return {
          ...d,
          kategorien: d.kategorien.filter((x) => x.id !== id),
          uebungen: d.uebungen.map((u) =>
            u.kategorien.includes(id)
              ? { ...u, kategorien: u.kategorien.filter((k) => k !== id), geaendert: jetzt }
              : u
          ),
          geloescht: { ...d.geloescht, [id]: jetzt },
        };
      }),
    [aendern]
  );

  const trainingSpeichern = useCallback(
    (t: Training) =>
      aendern((d) => {
        const neu = { ...t, geaendert: Date.now() };
        const da = d.trainings.some((x) => x.id === t.id);
        return { ...d, trainings: da ? d.trainings.map((x) => (x.id === t.id ? neu : x)) : [...d.trainings, neu] };
      }),
    [aendern]
  );

  const trainingLoeschen = useCallback(
    (id: string) =>
      aendern((d) => ({
        ...d,
        trainings: d.trainings.filter((x) => x.id !== id),
        geloescht: { ...d.geloescht, [id]: Date.now() },
      })),
    [aendern]
  );

  const zumTraining = useCallback(
    (trainingId: string, uebungId: string, bausteinId?: string) => {
      const t = datenRef.current.trainings.find((x) => x.id === trainingId);
      const u = datenRef.current.uebungen.find((x) => x.id === uebungId);
      if (!t || !u) return null;
      const ziel = bausteinId ? t.bausteine.find((x) => x.id === bausteinId) : passenderBaustein(t, u);
      if (!ziel) return null;
      if (ziel.eintraege.some((e) => e.uebungId === uebungId)) return ziel.titel;
      aendern((d) => ({
        ...d,
        trainings: d.trainings.map((x) =>
          x.id === trainingId
            ? {
                ...x,
                bausteine: x.bausteine.map((bs) =>
                  bs.id === ziel.id ? { ...bs, eintraege: [...bs.eintraege, { uebungId, erledigt: false }] } : bs
                ),
                geaendert: Date.now(),
              }
            : x
        ),
      }));
      return ziel.titel;
    },
    [aendern]
  );

  const vorlageSpeichern = useCallback(
    (v: Vorlage) =>
      aendern((d) => {
        const neu = { ...v, geaendert: Date.now() };
        const da = d.vorlagen.some((x) => x.id === v.id);
        return { ...d, vorlagen: da ? d.vorlagen.map((x) => (x.id === v.id ? neu : x)) : [...d.vorlagen, neu] };
      }),
    [aendern]
  );

  const vorlageLoeschen = useCallback(
    (id: string) =>
      aendern((d) => ({
        ...d,
        vorlagen: d.vorlagen.filter((x) => x.id !== id),
        geloescht: { ...d.geloescht, [id]: Date.now() },
      })),
    [aendern]
  );

  const setTipps = useCallback((an: boolean) => {
    setTippsState(an);
    schreiben(SCHLUESSEL.tipps, an);
  }, []);

  const kindSpeichern = useCallback(
    (...kinder: Kind[]) => aendern((d) => ({ ...d, kinder: kinder.reduce(ablegen, d.kinder) })),
    [aendern]
  );

  const kindLoeschen = useCallback(
    (id: string) =>
      aendern((d) => {
        const jetzt = Date.now();
        return {
          ...d,
          kinder: d.kinder.filter((k) => k.id !== id),
          geloescht: { ...d.geloescht, [id]: jetzt },
        };
      }),
    [aendern]
  );

  const gruppeSpeichern = useCallback(
    (g: Gruppe) => aendern((d) => ({ ...d, gruppen: ablegen(d.gruppen, g) })),
    [aendern]
  );

  const gruppeLoeschen = useCallback(
    (id: string) =>
      aendern((d) => ({
        ...d,
        gruppen: d.gruppen.filter((g) => g.id !== id),
        geloescht: { ...d.geloescht, [id]: Date.now() },
      })),
    [aendern]
  );

  const terminSpeichern = useCallback(
    (t: Termin) => aendern((d) => ({ ...d, termine: ablegen(d.termine, t) })),
    [aendern]
  );

  const terminLoeschen = useCallback(
    (id: string) =>
      aendern((d) => ({
        ...d,
        termine: d.termine.filter((t) => t.id !== id),
        geloescht: { ...d.geloescht, [id]: Date.now() },
      })),
    [aendern]
  );

  const anwesenheitSetzen = useCallback(
    (t: Termin, kindIds: string[], s: Anwesend | null) =>
      aendern((d) => {
        const aktuell = d.termine.find((x) => x.id === t.id) ?? t;
        const z = Date.now();
        const anwesenheit = { ...aktuell.anwesenheit };
        for (const id of kindIds) anwesenheit[id] = { s, z };
        return { ...d, termine: ablegen(d.termine, { ...aktuell, anwesenheit }) };
      }),
    [aendern]
  );

  const importieren = useCallback(
    (fremd: Daten) => aendern((d) => datenNormalisieren(mische(d, fremd))),
    [aendern]
  );

  const codeSetzen = useCallback((c: string | null) => {
    codeRef.current = c;
    merkstandRef.current = null;
    setCode(c);
    schreiben(SCHLUESSEL.code, c);
  }, []);

  const syncEinrichten = useCallback(() => {
    const c = neuerCode();
    schreiben(SCHLUESSEL.eigenerCode, c);
    codeSetzen(c);
    void hochladen();
  }, [codeSetzen, hochladen]);

  const syncVerbinden = useCallback(
    async (eingabe: string) => {
      const c = codeNormalisieren(eingabe);
      if (!codeGueltig(c)) return "Der Code hat 12 Zeichen, z. B. AB3K-7PQR-W2XZ.";
      try {
        // Erst prüfen, ob es unter dem Code etwas gibt – sonst war es ein Tippfehler.
        const merkstand = await abgleichen(c, () => datenRef.current, null, { mussExistieren: true });
        codeSetzen(c);
        merkstandRef.current = merkstand;
        setDaten((lokal) => datenNormalisieren(mische(merkstand.daten, lokal)));
      } catch (e) {
        return e instanceof Abgleichfehler ? e.message : "Keine Verbindung – versuch es gleich noch einmal.";
      }
      void hochladen();
      return null;
    },
    [codeSetzen, hochladen, setDaten]
  );

  const syncTrennen = useCallback(() => {
    codeSetzen(null);
    setStatus("aus");
    setMeldung("");
    setZuletzt(null);
    schreiben(SCHLUESSEL.zuletzt, null);
  }, [codeSetzen]);

  const setAnsicht = useCallback((a: "karten" | "tabelle") => {
    setAnsichtState(a);
    schreiben(SCHLUESSEL.ansicht, a);
  }, []);

  const wert = useMemo<Speicher>(() => {
    const kategorien = [...daten.kategorien].sort((a, b) => {
      const ia = START_KATEGORIEN.findIndex((k) => k.id === a.id);
      const ib = START_KATEGORIEN.findIndex((k) => k.id === b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name, "de");
    });
    const vorlagen = [...daten.vorlagen].sort((a, b) => {
      const ia = START_VORLAGEN.findIndex((v) => v.id === a.id);
      const ib = START_VORLAGEN.findIndex((v) => v.id === b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name, "de");
    });
    return {
      bereit,
      daten,
      kategorien,
      vorlagen,
      kategorieNachId: new Map(kategorien.map((k) => [k.id, k])),
      uebungNachId: new Map(daten.uebungen.map((u) => [u.id, u])),
      uebungSpeichern,
      uebungLoeschen,
      kategorieSpeichern,
      kategorieLoeschen,
      trainingSpeichern,
      trainingLoeschen,
      zumTraining,
      vorlageSpeichern,
      vorlageLoeschen,
      kindSpeichern,
      kindLoeschen,
      gruppeSpeichern,
      gruppeLoeschen,
      terminSpeichern,
      terminLoeschen,
      anwesenheitSetzen,
      tipps,
      setTipps,
      importieren,
      sync: { code, status: code ? status : "aus", zuletzt, meldung },
      syncEinrichten,
      syncVerbinden,
      syncTrennen,
      jetztSyncen: () => void hochladen(),
      ansicht,
      setAnsicht,
      filter,
      setFilter,
    };
  }, [
    bereit,
    daten,
    code,
    status,
    zuletzt,
    meldung,
    ansicht,
    filter,
    uebungSpeichern,
    uebungLoeschen,
    kategorieSpeichern,
    kategorieLoeschen,
    trainingSpeichern,
    trainingLoeschen,
    zumTraining,
    vorlageSpeichern,
    vorlageLoeschen,
    kindSpeichern,
    kindLoeschen,
    gruppeSpeichern,
    gruppeLoeschen,
    terminSpeichern,
    terminLoeschen,
    anwesenheitSetzen,
    tipps,
    setTipps,
    importieren,
    syncEinrichten,
    syncVerbinden,
    syncTrennen,
    hochladen,
    setAnsicht,
  ]);

  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

export function useSpeicher(): Speicher {
  const k = useContext(Kontext);
  if (!k) throw new Error("useSpeicher außerhalb von SpeicherProvider");
  return k;
}
