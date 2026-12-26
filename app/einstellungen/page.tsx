"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BellOff, BellRing, Check, ChevronRight, Cloud, Copy, Download, Lightbulb, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { WOCHENTAGE } from "@/lib/datum";
import { erinnerungsplan } from "@/lib/geburtstage";
import { farbe, FARBEN, heuteIso, neueId } from "@/lib/gestaltung";
import { gruppenSortiert, mitglieder, warteliste } from "@/lib/kinder";
import { pushAusschalten, pushEinschalten, pushStatus, pushTesten, type PushStatus } from "@/lib/push";
import { useSpeicher } from "@/lib/speicher";
import { istDaten } from "@/lib/sync";
import type { Kategorie } from "@/lib/types";
import { ICONS, KategorieAbzeichen, KategorieIcon } from "@/components/KategorieIcon";
import { eingabeKlasse, Knopf } from "@/components/ui";

export default function EinstellungenSeite() {
  const { bereit } = useSpeicher();
  if (!bereit) return null;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-black tracking-tight text-tinte sm:text-4xl">Einstellungen</h1>
      <SyncKarte />
      <BenachrichtigungKarte />
      <GruppenKarte />
      <VorlagenKarte />
      <KategorienKarte />
      <BackupKarte />
    </div>
  );
}

function Karte({ titel, text, children, id }: { titel: string; text?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-3xl border-2 border-linie bg-white p-5 sm:p-6">
      <h2 className="text-xl font-black text-tinte">{titel}</h2>
      {text && <p className="mt-1 text-tinte-weich">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SyncKarte() {
  const { sync, syncEinrichten, syncVerbinden, syncTrennen, jetztSyncen } = useSpeicher();
  const [eingabe, setEingabe] = useState("");
  const [fehler, setFehler] = useState("");
  const [kopiert, setKopiert] = useState(false);
  const [verbindet, setVerbindet] = useState(false);

  if (!sync.code) {
    return (
      <Karte
        titel="Geräte synchronisieren"
        text="Mit einem Sync-Code hast du alles auf Handy, Tablet und PC – ohne Login. Deine Daten werden auf dem Gerät verschlüsselt, bevor sie es verlassen."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-papier p-4">
            <p className="font-extrabold text-tinte">Erstes Gerät</p>
            <p className="mt-1 text-sm text-tinte-weich">Erzeugt einen neuen Code und lädt deine Daten hoch.</p>
            <Knopf onClick={syncEinrichten} className="mt-3 w-full">
              <Cloud className="h-5 w-5" strokeWidth={2.6} />
              Sync einrichten
            </Knopf>
          </div>
          <div className="rounded-2xl bg-papier p-4">
            <p className="font-extrabold text-tinte">Code schon vorhanden?</p>
            <p className="mt-1 text-sm text-tinte-weich">Daten dieses Geräts werden zusammengeführt.</p>
            <div className="mt-3 flex gap-2">
              <input
                value={eingabe}
                onChange={(e) => {
                  setEingabe(e.target.value);
                  setFehler("");
                }}
                placeholder="XXXX-XXXX-XXXX"
                autoCapitalize="characters"
                className={`${eingabeKlasse} font-extrabold uppercase tracking-wider`}
              />
              <Knopf
                art="weiss"
                disabled={verbindet}
                onClick={async () => {
                  setVerbindet(true);
                  setFehler((await syncVerbinden(eingabe)) ?? "");
                  setVerbindet(false);
                }}
              >
                {verbindet ? "Moment …" : "Verbinden"}
              </Knopf>
            </div>
            {fehler && <p className="mt-2 text-sm font-bold text-red-600">{fehler}</p>}
          </div>
        </div>
      </Karte>
    );
  }

  const status = {
    ok: { text: "Alles synchronisiert", klasse: "text-emerald-600" },
    laeuft: { text: "Synchronisiere …", klasse: "text-primaer" },
    offline: { text: sync.meldung, klasse: "text-amber-600" },
    fehler: { text: sync.meldung, klasse: "text-red-600" },
    aus: { text: "", klasse: "" },
  }[sync.status];

  return (
    <Karte titel="Geräte synchronisieren" text="Gib diesen Code auf deinen anderen Geräten ein. Er ist auch der Schlüssel zu deinen Daten: Wer ihn kennt, kann alles lesen. Ohne Code und ohne Gerät hilft nur ein Backup.">
      <div className="flex flex-col items-start gap-3 rounded-2xl bg-primaer-hell p-4 sm:flex-row sm:items-center">
        <span className="font-mono text-2xl font-black tracking-[0.15em] text-primaer sm:text-3xl">{sync.code}</span>
        <Knopf
          art="weiss"
          groesse="klein"
          className="sm:ml-auto"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(sync.code!);
              setKopiert(true);
              setTimeout(() => setKopiert(false), 2000);
            } catch {
              // Zwischenablage gesperrt – Code steht ja sichtbar da.
            }
          }}
        >
          {kopiert ? <Check className="h-4 w-4" strokeWidth={3} /> : <Copy className="h-4 w-4" strokeWidth={2.6} />}
          {kopiert ? "Kopiert" : "Kopieren"}
        </Knopf>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className={`text-sm font-extrabold ${status.klasse}`}>{status.text}</span>
        {sync.zuletzt && (
          <span className="text-sm text-tinte-leise">
            zuletzt {new Date(sync.zuletzt).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}
          </span>
        )}
        <div className="ml-auto flex gap-2">
          <Knopf art="weiss" groesse="klein" onClick={jetztSyncen}>
            <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
            Jetzt
          </Knopf>
          <Knopf
            art="leise"
            groesse="klein"
            onClick={() => {
              if (confirm("Sync auf diesem Gerät beenden? Die Daten bleiben hier gespeichert.")) syncTrennen();
            }}
          >
            Beenden
          </Knopf>
        </div>
      </div>
    </Karte>
  );
}

function BenachrichtigungKarte() {
  const { daten } = useSpeicher();
  const [status, setStatus] = useState<PushStatus>("unbekannt");
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  useEffect(() => void pushStatus().then(setStatus), []);

  async function ausfuehren(aktion: () => Promise<PushStatus>, erfolg: string) {
    setLaeuft(true);
    setMeldung(null);
    try {
      const neu = await aktion();
      setStatus(neu);
      if (neu !== "blockiert") setMeldung({ text: erfolg, fehler: false });
    } catch (e) {
      setMeldung({ text: e instanceof Error ? e.message : "Das hat nicht geklappt.", fehler: true });
    }
    setLaeuft(false);
  }

  const hinweis = {
    unbekannt: "",
    aus: "",
    an: "Eingeschaltet auf diesem Gerät.",
    blockiert:
      "Du hast Benachrichtigungen für diese Seite blockiert. Erlaube sie in den Einstellungen deines Browsers und lade die Seite neu.",
    installieren:
      "Auf dem iPhone geht das nur, wenn die App auf dem Home-Bildschirm liegt: in Safari auf Teilen tippen, „Zum Home-Bildschirm“ wählen und die App von dort öffnen.",
    "nicht-moeglich": "Dieser Browser unterstützt keine Benachrichtigungen. Mit Chrome, Edge, Firefox oder Safari klappt es.",
  }[status];

  return (
    <Karte
      id="geburtstage"
      titel="Geburtstage aufs Handy"
      text="Morgens eine Nachricht, wenn ein Kind Geburtstag hat – und am Trainingstag, wenn seit dem letzten Mal jemand Geburtstag hatte."
    >
      {hinweis && (
        <p className={`mb-3 text-sm font-bold ${status === "an" ? "text-emerald-700" : "text-amber-800"}`}>{hinweis}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {status === "aus" && (
          <Knopf disabled={laeuft} onClick={() => ausfuehren(() => pushEinschalten(erinnerungsplan(daten, heuteIso())), "Eingeschaltet. Schick dir gleich einen Test.")}>
            <BellRing className="h-5 w-5" strokeWidth={2.4} />
            Einschalten
          </Knopf>
        )}
        {status === "an" && (
          <>
            <Knopf art="weiss" disabled={laeuft} onClick={() => ausfuehren(async () => (await pushTesten(), "an"), "Test ist unterwegs. Er kommt in ein paar Sekunden an.")}>
              <BellRing className="h-4 w-4" strokeWidth={2.4} />
              Test schicken
            </Knopf>
            <Knopf art="leise" disabled={laeuft} onClick={() => ausfuehren(async () => (await pushAusschalten(), "aus"), "Ausgeschaltet.")}>
              <BellOff className="h-4 w-4" strokeWidth={2.4} />
              Ausschalten
            </Knopf>
          </>
        )}
      </div>
      {meldung && <p className={`mt-3 text-sm font-bold ${meldung.fehler ? "text-red-600" : "text-emerald-700"}`}>{meldung.text}</p>}
      <p className="mt-3 text-sm text-tinte-leise">
        Gilt pro Gerät. Der Server kennt nur die Tage, die Namen bleiben auf deinem Gerät.
      </p>
    </Karte>
  );
}

function GruppenKarte() {
  const { daten, gruppeSpeichern, gruppeLoeschen } = useSpeicher();
  const gruppen = gruppenSortiert(daten.gruppen);
  const belegt = (id: string) => mitglieder(daten).filter((k) => k.gruppen.some((g) => g.gruppeId === id)).length;

  return (
    <Karte
      id="gruppen"
      titel="Gruppen & Trainingszeiten"
      text="Daraus entstehen die Termine der Anwesenheitsliste. NRW-Ferien und Feiertage sind schon ausgenommen."
    >
      <ul className="space-y-3">
        {gruppen.map((g) => (
          <li key={g.id} className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-linie p-3 sm:grid-cols-[1fr_1.2fr_1fr_1.2fr_auto]">
            <GruppenFeld label="Name">
              <input value={g.name} onChange={(e) => gruppeSpeichern({ ...g, name: e.target.value })} className={eingabeKlasse} />
            </GruppenFeld>
            <GruppenFeld label="Tag">
              <select value={g.wochentag} onChange={(e) => gruppeSpeichern({ ...g, wochentag: Number(e.target.value) })} className={eingabeKlasse}>
                {[1, 2, 3, 4, 5, 6, 0].map((w) => (
                  <option key={w} value={w}>
                    {WOCHENTAGE[w]}
                  </option>
                ))}
              </select>
            </GruppenFeld>
            <GruppenFeld label="Beginn">
              <input type="time" value={g.uhrzeit} onChange={(e) => gruppeSpeichern({ ...g, uhrzeit: e.target.value })} className={eingabeKlasse} />
            </GruppenFeld>
            <GruppenFeld label="Höchstalter">
              <input
                type="number"
                inputMode="numeric"
                min={3}
                max={99}
                value={g.maxAlter ?? ""}
                placeholder="offen"
                title="Alter, das ein Kind am 31. Dezember höchstens haben darf"
                onChange={(e) => gruppeSpeichern({ ...g, maxAlter: e.target.value ? Number(e.target.value) : null })}
                className={eingabeKlasse}
              />
            </GruppenFeld>
            {gruppen.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (belegt(g.id) > 0) alert(`In „${g.name}“ sind noch Kinder eingetragen. Verschiebe sie zuerst in eine andere Gruppe.`);
                  else if (confirm(`Gruppe „${g.name}“ löschen?`)) gruppeLoeschen(g.id);
                }}
                className="self-end justify-self-start rounded-xl p-2.5 text-tinte-leise hover:bg-red-50 hover:text-red-600"
                aria-label={`${g.name} löschen`}
              >
                <Trash2 className="h-5 w-5" strokeWidth={2.4} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-tinte-leise">Höchstalter zählt am 31. Dezember. Danach schlägt die App zum Jahreswechsel vor, wer die Gruppe wechselt.</p>
      <Knopf
        art="weiss"
        className="mt-3"
        onClick={() => gruppeSpeichern({ id: neueId("g"), name: "Neue Gruppe", wochentag: 1, uhrzeit: "", maxAlter: null, geaendert: 0 })}
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
        Gruppe hinzufügen
      </Knopf>
    </Karte>
  );
}

function GruppenFeld({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-extrabold text-tinte-weich">{label}</span>
      {children}
    </label>
  );
}

function VorlagenKarte() {
  const { vorlagen, vorlageLoeschen, tipps, setTipps } = useSpeicher();
  return (
    <Karte
      id="vorlagen"
      titel="Trainingsvorlagen"
      text="Der Baukasten für neue Trainings: Bausteine, Richtzeiten und Leitfaden-Tipps."
    >
      <ul className="space-y-2">
        {vorlagen.map((v) => (
          <li key={v.id} className="flex items-center gap-2 rounded-2xl border-2 border-linie p-2.5">
            <Link href={`/einstellungen/vorlage?id=${v.id}`} className="min-w-0 flex-1">
              <span className="block truncate font-extrabold text-tinte">{v.name}</span>
              <span className="block truncate text-xs font-semibold text-tinte-leise">
                {v.bausteine.map((b) => b.titel).join(" → ")}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => confirm(`Vorlage „${v.name}“ löschen?`) && vorlageLoeschen(v.id)}
              className="rounded-xl p-2 text-tinte-leise hover:bg-red-50 hover:text-red-600"
              aria-label={`${v.name} löschen`}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.6} />
            </button>
            <Link href={`/einstellungen/vorlage?id=${v.id}`} className="rounded-xl p-2 text-tinte-leise hover:bg-papier" aria-label="Bearbeiten">
              <ChevronRight className="h-5 w-5" strokeWidth={3} />
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/einstellungen/vorlage"
        className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl border-2 border-linie bg-white px-4 font-extrabold text-tinte hover:border-linie-stark"
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
        Neue Vorlage
      </Link>
      <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-amber-50 p-3">
        <Lightbulb className="h-5 w-5 shrink-0 text-amber-500" strokeWidth={2.6} />
        <span className="flex-1 text-sm font-bold text-amber-900">Leitfaden-Tipps in den Bausteinen anzeigen</span>
        <input type="checkbox" checked={tipps} onChange={(e) => setTipps(e.target.checked)} className="h-5 w-5 accent-[#f59e0b]" />
      </label>
    </Karte>
  );
}

function KategorienKarte() {
  const { kategorien, daten, kategorieSpeichern, kategorieLoeschen } = useSpeicher();
  const [offen, setOffen] = useState<string | null>(null);

  function neu() {
    const k: Kategorie = { id: neueId("k"), name: "Neue Kategorie", farbe: "pink", icon: "stern", geaendert: Date.now() };
    kategorieSpeichern(k);
    setOffen(k.id);
  }

  return (
    <Karte titel="Kategorien" text="Name, Farbe und Icon anpassen oder eigene ergänzen.">
      <ul className="space-y-2">
        {kategorien.map((k) => {
          const anzahl = daten.uebungen.filter((u) => u.kategorien.includes(k.id)).length;
          const istOffen = offen === k.id;
          return (
            <li key={k.id} className="rounded-2xl border-2 border-linie">
              <button
                type="button"
                onClick={() => setOffen(istOffen ? null : k.id)}
                className="flex w-full items-center gap-3 p-2.5 text-left"
              >
                <KategorieAbzeichen k={k} groesse={38} />
                <span className="flex-1 font-extrabold text-tinte">{k.name}</span>
                <span className="text-sm font-bold text-tinte-leise">
                  {anzahl} {anzahl === 1 ? "Übung" : "Übungen"}
                </span>
              </button>
              {istOffen && (
                <div className="space-y-3 border-t-2 border-linie p-3">
                  <input
                    value={k.name}
                    onChange={(e) => kategorieSpeichern({ ...k, name: e.target.value })}
                    className={eingabeKlasse}
                    aria-label="Name"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(FARBEN).map(([s, f]) => (
                      <button
                        key={s}
                        type="button"
                        title={f.name}
                        aria-label={f.name}
                        onClick={() => kategorieSpeichern({ ...k, farbe: s })}
                        className={`h-8 w-8 rounded-full border-[3px] ${k.farbe === s ? "border-tinte" : "border-white"}`}
                        style={{ background: f.kraeftig }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(ICONS).map(([s, { name }]) => (
                      <button
                        key={s}
                        type="button"
                        title={name}
                        aria-label={name}
                        onClick={() => kategorieSpeichern({ ...k, icon: s })}
                        className="flex h-9 w-9 items-center justify-center rounded-xl"
                        style={
                          k.icon === s
                            ? { background: farbe(k.farbe).kraeftig, color: "#fff" }
                            : { background: "var(--color-papier)", color: "var(--color-tinte-weich)" }
                        }
                      >
                        <KategorieIcon icon={s} className="h-4.5 w-4.5" />
                      </button>
                    ))}
                  </div>
                  <Knopf
                    art="gefahr"
                    groesse="klein"
                    onClick={() => {
                      const hinweis = anzahl ? ` Sie wird bei ${anzahl} Übung(en) entfernt.` : "";
                      if (confirm(`Kategorie „${k.name}“ löschen?${hinweis}`)) kategorieLoeschen(k.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2.6} />
                    Löschen
                  </Knopf>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Knopf art="weiss" onClick={neu} className="mt-3">
        <Plus className="h-4 w-4" strokeWidth={3} />
        Kategorie hinzufügen
      </Knopf>
    </Karte>
  );
}

function BackupKarte() {
  const { daten, importieren } = useSpeicher();
  const dateiRef = useRef<HTMLInputElement>(null);
  const [meldung, setMeldung] = useState("");

  function exportieren() {
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nachwuchscoach-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function einlesen(datei: File) {
    try {
      const inhalt = JSON.parse(await datei.text());
      if (!istDaten(inhalt)) throw new Error();
      importieren(inhalt);
      const teile = [
        [inhalt.uebungen.length, "Übungen"],
        [inhalt.trainings.length, "Trainings"],
        [(inhalt.kinder ?? []).filter((k) => k.status === "mitglied").length, "Mitglieder"],
        [(inhalt.kinder ?? []).filter((k) => k.status === "warteliste").length, "Kinder auf der Warteliste"],
        [(inhalt.termine ?? []).length, "Termine"],
      ].filter(([anzahl]) => Number(anzahl) > 0);
      setMeldung(`Eingelesen: ${teile.map((t) => t.join(" ")).join(", ") || "keine neuen Einträge"}.`);
    } catch {
      setMeldung("Die Datei ist kein gültiges Nachwuchscoach-Backup.");
    }
  }

  return (
    <Karte
      id="backup"
      titel="Backup"
      text={`Sichere alles als Datei (${daten.uebungen.length} Übungen, ${daten.trainings.length} Trainings, ${mitglieder(daten).length} Mitglieder, ${warteliste(daten).length} auf der Warteliste). Beim Einlesen wird zusammengeführt, die neuere Version gewinnt. Die Datei ist nicht verschlüsselt – bewahre sie sicher auf.`}
    >
      <div className="flex flex-wrap gap-2">
        <Knopf art="weiss" onClick={exportieren}>
          <Download className="h-4 w-4" strokeWidth={2.6} />
          Backup speichern
        </Knopf>
        <Knopf art="weiss" onClick={() => dateiRef.current?.click()}>
          <Upload className="h-4 w-4" strokeWidth={2.6} />
          Backup einlesen
        </Knopf>
        <input
          ref={dateiRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const datei = e.target.files?.[0];
            if (datei) void einlesen(datei);
            e.target.value = "";
          }}
        />
      </div>
      {meldung && <p className="mt-3 text-sm font-bold text-tinte-weich">{meldung}</p>}
    </Karte>
  );
}
