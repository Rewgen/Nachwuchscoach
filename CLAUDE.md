# Nachwuchscoach – Hinweise für Claude

Persönliche Trainings-App eines Leichtathletik-Kindertrainers – aufgebaut wie
eine Fitness-Plan-App: Er legt seine Übungen selbst an (Sammlung startet
LEER, keine vorgefertigten Übungen), plant damit Trainings mit Datum und sieht
pro Training die Packliste. Sprache der UI und des Codes (Bezeichner,
Kommentare): **Deutsch**.

## Architektur

- Next.js App Router, statischer Export der Seiten + EINE Netlify-Funktion
  (`netlify/functions/sync.ts`, Pfad `/api/sync`). Kein Login.
- Seiten: `/` (Meine Übungen: Karten/Tabelle, Suche, Filter),
  `/uebung?id=…` (Detail), `/uebung/bearbeiten` (`?id=` bearbeiten,
  `?kopie=` duplizieren, ohne Parameter neu), `/trainings` (Liste),
  `/training?id=…` (Training aus Bausteinen mit Abhaken, Packliste, Notiz, Druck),
  `/einstellungen` (Sync, Vorlagen, Kategorien, Backup; Vorlagen-Editor unter `/einstellungen/vorlage`). Seiten mit `useSearchParams`
  brauchen `<Suspense>`. **Aus page.tsx nur den Default-Export** –
  Hilfskomponenten nach `components/`, Logik nach `lib/`.
- Datenmodell `lib/types.ts`: `Kategorie`, `Uebung` (Equipment mit Anzahl),
  `Training` (Bausteine mit Einträgen + abgehaktes Material), `Vorlage`, `Daten.geloescht`
  (Tombstones). JEDE Änderung setzt `geaendert = Date.now()`.
- Zustand `lib/speicher.tsx`: alles im localStorage (`nwc2-daten`), alle
  Schreibaktionen laufen über `aendern()`, das den Sync anstößt.
  Start-Kategorien (`START_KATEGORIEN` in `lib/gestaltung.ts`, feste IDs,
  `geaendert: 0`) werden beim Laden eingemischt.
- **Sync per Code** (Nutzerwunsch, ausdrücklich OHNE Supabase): Code
  `XXXX-XXXX-XXXX` (`lib/sync.ts`), Speicherung in Netlify Blobs (Store
  `nachwuchscoach-sync`, Schlüssel = Code). Client schickt automatisch
  (1,2 s nach Änderung, beim Öffnen/Fokus/online, alle 60 s) den ganzen
  Stand per POST; Server mischt (`mische`: pro Eintrag gewinnt neueres
  `geaendert`, Tombstones schlagen ältere Stände) und liefert das Ergebnis.
  Logik testbar in `lib/sync-server.ts`. In `next dev` gibt es `/api/sync`
  nicht → Status „nur in der Live-Version“.
- Packliste (`lib/training.ts`): pro Material (Name normalisiert) die
  HÖCHSTE Anzahl einer einzelnen Übung, nicht die Summe.
- **Baukasten** (`lib/vorlagen.ts`): Ein Training besteht aus `bausteine`
  (Titel, Richtzeit in min, Leitfaden-Hinweis, Stundenteil, passende
  Kategorien, optional Schwerpunkt). Neue Trainings entstehen aus einer
  `Vorlage` (Bausteine mit Anteil in % der gewählten Dauer). Start-Vorlagen
  `START_VORLAGEN` (Standard 4 Bausteine, Klassisch 3 Teile, Stationstraining,
  Wettkampf-Vorbereitung; feste IDs, `geaendert: 0`), eigene Vorlagen in den
  Einstellungen (`/einstellungen/vorlage?id=`) oder per „Als Vorlage“ aus einem
  Training (optional mit Übungen). Hilfen: Zeit-Ampel (grün 80–115 %),
  Leitfaden-Tipps (abschaltbar, `nwc2-tipps`), Übungsvorschläge per `passung`
  (Stundenteil +2 / falscher Stundenteil −2, Schwerpunkt +3, Kategorie +1),
  Schwerpunkt-Rotation über Laufen/Springen/Werfen (`schwerpunktVorschlag`:
  am längsten nicht dran). „+ Hauptteil“ halbiert die Zeit des letzten
  Hauptteils. Alte Trainings mit flachem `eintraege` werden per
  `datenNormalisieren` in einen Baustein „Übungen“ umgewandelt.
  Leitfaden-Basis: DLV-Rahmentrainingsplan (Einstimmung → Hauptteil →
  Ausklang), 4-Pfeiler-Modell, DLV-Kinderwettkampfformen.

## Design

- „Freundlich-sportlich“ (vom Nutzer gewählt, ersetzt die frühere strenge
  Linie): kindgerecht, aber nicht albern. Schrift Nunito, warmer
  Papier-Hintergrund, Farb-Tokens in `app/globals.css` (`papier`, `tinte`,
  `primaer` Blau, `akzent` Orange). Jede Kategorie hat Farbe + lucide-Icon
  (`lib/gestaltung.ts` FARBEN, `components/KategorieIcon.tsx` ICONS).
- Knöpfe mit „Drück-Kante“ (`.knopf-kante`, `components/ui.tsx`), große
  Radien (`rounded-2xl/3xl`), 2px-Rahmen, KEINE Emojis, keine Maskottchen.
- Handy zuerst: untere Tab-Leiste, schwebender +-Knopf, Bottom-Sheets.
- In JS-Strings keine deutschen Anführungszeichen mit ASCII-`"` schließen –
  `„…“` oder Template-Literale.

## Betrieb

- Live-Site: https://nachwuchscoach.netlify.app (Deploy bei Push auf `main`).
- **Workflow (Wunsch des Nutzers):** Fertige Änderungen nach Build-Check
  immer sofort auf `main` pushen – keine Feature-Branches/PRs abwarten.
  Vorher Fragen stellen, wenn Anforderungen unklar sind.
- `npm run build` NIE bei laufendem `next dev` ausführen.
- `public/sw.js` (nur Produktion): Navigationen Netz-zuerst, `/_next/static/`
  Cache-zuerst, POSTs (Sync) werden nicht angefasst. Bei Änderungen VERSION
  hochzählen.
- Frühere Versionen liegen in der Git-Historie: Vollversion mit Supabase,
  Sportabzeichen usw. (`5077782`), Übungskatalog mit 73 festen Übungen
  (`ec0ec71`).

## Roadmap (nicht ungefragt bauen)

1. Fotos/Videos zu Übungen.
2. Community-Übungen, KI-Planung (Konzept:
   `C:\Users\nils_\Desktop\Eingangskorb\leichtathletik-app-konzept.md`).
