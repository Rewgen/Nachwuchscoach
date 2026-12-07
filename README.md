# Nachwuchscoach

Persönliche Trainings-App für das Kindertraining in der Leichtathletik –
aufgebaut wie eine Fitness-Plan-App: Übungen selbst anlegen, daraus Trainings
planen und sehen, welches Material am Trainingstag mit muss.

## Funktionen

| Bereich | Was es kann |
| --- | --- |
| **Meine Übungen** | Startet leer. Übung anlegen mit Name, Kurzbeschreibung, Ablauf, Kategorien (Startset + eigene mit Farbe/Icon), Dauer, Ort, Stundenteil, Altersklassen U8–U14+ und Equipment mit Anzahl. Karten- oder Tabellenansicht, Suche, Filter, Sortierung, Kopieren, Löschen |
| **Trainings** | Baukasten: Training aus einer Vorlage anlegen (Standard 4 Bausteine, Klassisch 3 Teile, Stationstraining, Wettkampf-Vorbereitung oder eigene), Dauer wählen – Richtzeiten pro Baustein rechnen sich aus. Bausteine mit Leitfaden-Tipps, Zeit-Ampel, passenden Übungsvorschlägen und Schwerpunkt-Rotation (Laufen/Springen/Werfen); „+ Hauptteil“, Bausteine umbenennen/verschieben. Abhaken am Platz, Packliste (höchste Menge pro Material), Notiz, Drucken, Kopieren, als Vorlage speichern |
| **Einstellungen** | Sync per Code zwischen Handy, Tablet und PC (ohne Login), Trainingsvorlagen bauen, Leitfaden-Tipps an/aus, Kategorien verwalten, Backup als Datei |

## Starten

```bash
npm install
npm run dev   # http://localhost:3000 – Sync funktioniert nur in der Live-Version
```

## Technik

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · lucide-react ·
Netlify Function + Netlify Blobs für den Sync · PWA mit Service Worker.
