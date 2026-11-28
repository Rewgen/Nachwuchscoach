# Nachwuchscoach

Persönliche Trainings-App für das Kindertraining in der Leichtathletik –
aufgebaut wie eine Fitness-Plan-App: Übungen selbst anlegen, daraus Trainings
planen und sehen, welches Material am Trainingstag mit muss.

## Funktionen

| Bereich | Was es kann |
| --- | --- |
| **Meine Übungen** | Startet leer. Übung anlegen mit Name, Kurzbeschreibung, Ablauf, Kategorien (Startset + eigene mit Farbe/Icon), Dauer, Ort, Stundenteil, Altersklassen U8–U14+ und Equipment mit Anzahl. Karten- oder Tabellenansicht, Suche, Filter, Sortierung, Kopieren, Löschen |
| **Trainings** | Training mit Datum und Titel anlegen, Übungen hinzufügen und sortieren, am Platz abhaken, Packliste (höchste benötigte Menge pro Material) abhaken, Notiz, Drucken, als Vorlage kopieren, Archiv vergangener Trainings |
| **Einstellungen** | Sync per Code zwischen Handy, Tablet und PC (ohne Login), Kategorien verwalten, Backup als Datei |

## Starten

```bash
npm install
npm run dev   # http://localhost:3000 – Sync funktioniert nur in der Live-Version
```

## Technik

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · lucide-react ·
Netlify Function + Netlify Blobs für den Sync · PWA mit Service Worker.
