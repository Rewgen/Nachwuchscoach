"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { START_KATEGORIEN } from "./gestaltung";
import { codeGueltig, codeNormalisieren, LEERE_DATEN, mische, neuerCode } from "./sync";
import type { Altersklasse, Daten, Kategorie, Ort, Stundenteil, Training, Uebung, Vorlage } from "./types";
import { datenNormalisieren, passenderBaustein, START_VORLAGEN } from "./vorlagen";

// Alle Daten liegen lokal (localStorage) und werden – falls ein Sync-Code
// eingerichtet ist – automatisch über /api/sync (Netlify Blobs) abgeglichen.

const SCHLUESSEL = {
  daten: "nwc2-daten",
  code: "nwc2-sync-code",
  zuletzt: "nwc2-sync-zuletzt",
  ansicht: "nwc2-ansicht",
  tipps: "nwc2-tipps",
};

const START: Daten = { ...LEERE_DATEN, kategorien: START_KATEGORIEN, vorlagen: START_VORLAGEN };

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
  importieren: (d: Daten) => void;
  sync: { code: string | null; status: SyncStatus; zuletzt: number | null; meldung: string };
  syncEinrichten: () => void;
  syncVerbinden: (eingabe: string) => boolean;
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
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: c, daten: datenRef.current }),
      });
      if (!res.ok) {
        const text = res.status === 404 ? "Sync-Server nicht erreichbar (nur in der Live-Version verfügbar)." : `Fehler ${res.status}`;
        throw Object.assign(new Error(text), { fachlich: true });
      }
      const { daten: entfernt } = (await res.json()) as { daten: Daten };
      if (codeRef.current !== c) return;
      setDaten((lokal) => datenNormalisieren(mische(entfernt, lokal)));
      const jetzt = Date.now();
      setZuletzt(jetzt);
      schreiben(SCHLUESSEL.zuletzt, jetzt);
      setStatus("ok");
      setMeldung("");
    } catch (e) {
      const fachlich = (e as { fachlich?: boolean }).fachlich;
      setStatus(fachlich ? "fehler" : "offline");
      setMeldung(fachlich ? (e as Error).message : "Keine Verbindung – Änderungen werden nachgereicht.");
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

  const importieren = useCallback((fremd: Daten) => aendern((d) => mische(d, fremd)), [aendern]);

  const codeSetzen = useCallback((c: string | null) => {
    codeRef.current = c;
    setCode(c);
    schreiben(SCHLUESSEL.code, c);
  }, []);

  const syncEinrichten = useCallback(() => {
    codeSetzen(neuerCode());
    void hochladen();
  }, [codeSetzen, hochladen]);

  const syncVerbinden = useCallback(
    (eingabe: string) => {
      const c = codeNormalisieren(eingabe);
      if (!codeGueltig(c)) return false;
      codeSetzen(c);
      void hochladen();
      return true;
    },
    [codeSetzen, hochladen]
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
