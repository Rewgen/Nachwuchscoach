# Nachwuchscoach

Persönliche Trainings-App für das Kindertraining in der Leichtathletik –
aufgebaut wie eine Fitness-Plan-App: Übungen selbst anlegen, daraus Trainings
planen und sehen, welches Material am Trainingstag mit muss.

## Funktionen

| Bereich | Was es kann |
| --- | --- |
| **Meine Übungen** | Startet leer. Übung anlegen mit Name, Kurzbeschreibung, Ablauf, Kategorien (Startset + eigene mit Farbe/Icon), Dauer, Ort, Stundenteil, Altersklassen U8–U14+ und Equipment mit Anzahl. Karten- oder Tabellenansicht, Suche, Filter, Sortierung, Kopieren, Löschen |
| **Trainings** | Baukasten: Training aus einer Vorlage anlegen (Standard 4 Bausteine, Klassisch 3 Teile, Stationstraining, Wettkampf-Vorbereitung oder eigene), Dauer wählen – Richtzeiten pro Baustein rechnen sich aus. Bausteine mit Leitfaden-Tipps, Zeit-Ampel, passenden Übungsvorschlägen und Schwerpunkt-Rotation (Laufen/Springen/Werfen); „+ Hauptteil“, Bausteine umbenennen/verschieben. Abhaken am Platz, Packliste (höchste Menge pro Material), Notiz, Drucken, Kopieren, als Vorlage speichern |
| **Kinder** | Anwesenheit pro Gruppe zum Abhaken (da / entschuldigt, vorab abmelden), kommende Wochen ohne NRW-Ferien und Feiertage, Sondertermine, Übersicht wie in Excel; Mitgliederliste mit Geburtstag, Gruppe, Trikot, Kontakt; Warteliste mit „Aufnehmen“; Geburtstage in der App und als Benachrichtigung aufs Handy; Vorschlag für den Gruppenwechsel zum Jahreswechsel |
| **Einstellungen** | Verschlüsselter Sync per Code zwischen Handy, Tablet und PC (ohne Login), Benachrichtigungen, Gruppen & Trainingszeiten, Trainingsvorlagen bauen, Leitfaden-Tipps an/aus, Kategorien verwalten, Backup als Datei |

## Starten

```bash
npm install
npm run dev   # http://localhost:3000 – Sync und Benachrichtigungen nur in der Live-Version
```

## Technik

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · lucide-react ·
Netlify Functions + Netlify Blobs für verschlüsselten Sync und Web-Push · PWA mit Service Worker.
