# Nachwuchscoach – Hinweise für Claude

Persönliche Trainings-App eines Leichtathletik-Kindertrainers – aufgebaut wie
eine Fitness-Plan-App: Er legt seine Übungen selbst an (Sammlung startet
LEER, keine vorgefertigten Übungen), plant damit Trainings mit Datum und sieht
pro Training die Packliste. Davon getrennt gibt es den Bereich „Kinder“ mit
Anwesenheit, Mitgliedern und Warteliste. Sprache der UI und des Codes (Bezeichner,
Kommentare): **Deutsch**.

## Datenschutz (wichtig)

- **Das GitHub-Repo ist öffentlich.** Namen, Geburtstage oder Kontakte der
  Kinder dürfen NIE in Code, Tests, Doku, Commits oder Screenshots landen –
  für Tests nur erfundene Namen. Echte Listen kommen als Import-Datei
  („Backup einlesen“) in die App, nicht ins Repo.
- Kinderdaten verlassen das Gerät nur verschlüsselt (siehe Sync); der
  Push-Server kennt nur Kalendertage.

## Architektur

- Next.js App Router, statischer Export der Seiten + Netlify-Funktionen
  `sync` (`/api/sync`), `push` (`/api/push`) und `geburtstage` (geplant,
  täglich 6 Uhr UTC). Kein Login.
- Seiten: `/` (Meine Übungen: Karten/Tabelle, Suche, Filter),
  `/uebung?id=…` (Detail), `/uebung/bearbeiten` (`?id=` bearbeiten,
  `?kopie=` duplizieren, ohne Parameter neu), `/trainings` (Liste),
  `/training?id=…` (Training aus Bausteinen mit Abhaken, Packliste, Notiz, Druck),
  `/einstellungen` (Sync, Vorlagen, Kategorien, Backup; Vorlagen-Editor unter `/einstellungen/vorlage`). Seiten mit `useSearchParams`
  brauchen `<Suspense>`. **Aus page.tsx nur den Default-Export** –
  Hilfskomponenten nach `components/`, Logik nach `lib/`.
- Bereich **Kinder** (`/kinder` Anwesenheit, `/kinder/mitglieder`,
  `/kinder/warteliste`, Komponenten in `components/kinder/`), bewusst getrennt
  von der Trainingsplanung – keine Verknüpfung mit `Training`.
- Datenmodell `lib/types.ts`: `Kategorie`, `Uebung` (Equipment mit Anzahl),
  `Training` (Bausteine mit Einträgen + abgehaktes Material), `Vorlage`,
  `Gruppe`, `Kind` (Mitglied ODER Warteliste, nur `status` unterscheidet),
  `Termin` (Anwesenheit), `Daten.geloescht`
  (Tombstones). JEDE Änderung setzt `geaendert = Date.now()`.
- Zustand `lib/speicher.tsx`: alles im localStorage (`nwc2-daten`), alle
  Schreibaktionen laufen über `aendern()`, das den Sync anstößt.
  Start-Kategorien (`START_KATEGORIEN` in `lib/gestaltung.ts`, feste IDs,
  `geaendert: 0`) werden beim Laden eingemischt.
- **Sync per Code** (Nutzerwunsch, ausdrücklich OHNE Supabase),
  Ende-zu-Ende-verschlüsselt: Aus dem Code `XXXX-XXXX-XXXX` leitet das Gerät
  per PBKDF2 AES-Schlüssel und Ablage-ID ab (`lib/krypto.ts`). Der Server
  (`lib/sync-server.ts`, Blobs-Store `nachwuchscoach-tresor`) legt nur Pakete
  ab; gemischt wird im Client (`lib/sync-client.ts`, `mische` in `lib/sync.ts`:
  pro Eintrag gewinnt neueres `geaendert`, Tombstones schlagen ältere Stände,
  Anwesenheit wird pro Kind gemischt). ETag + 409 verhindern Überschreiben.
  Salz, Rundenzahl und Paketformat nicht ändern, sonst sind alte Daten
  unlesbar. Altbestand (Store `nachwuchscoach-sync`, Klartext, Schlüssel =
  Code) wird beim ersten Abgleich übernommen und gelöscht; neu erzeugte Codes
  gehen nie zum Server. In `next dev` gibt es `/api/*` nicht.
- **Termine** (`lib/kinder.ts`, `lib/ferien.ts`): Regeltermine entstehen
  rechnerisch aus Wochentag der Gruppe minus NRW-Ferien/Feiertage und werden
  erst beim Eintragen gespeichert (ID `a-<gruppe>-<datum>`, damit Geräte
  nichts doppeln). Ferien sind bis Sommer 2028 hinterlegt, danach ergänzen.
  Gruppenwechsel mit Datum in `Kind.gruppen`, Vorschlag zum Jahreswechsel
  über `Gruppe.maxAlter` (Alter am 31.12.).
- **Geburtstage** (`lib/geburtstage.ts`): 29. Februar gilt sonst als 1. März.
  „Noch gratulieren“, bis abgehakt oder das Kind wieder im Training war.
  Push: App legt Texte mit Namen in den Cache `nwc-erinnerungen`, meldet dem
  Server nur Tage; `public/sw.js` setzt beides zusammen. VAPID-Schlüssel
  entstehen von selbst im Store `nachwuchscoach-push` (nicht löschen, sonst
  müssen alle Geräte neu einschalten).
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
