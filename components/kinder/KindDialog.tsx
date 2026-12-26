"use client";

import { useState } from "react";
import { Mail, Phone, Trash2 } from "lucide-react";
import { tagMonat } from "@/lib/datum";
import { alterAm } from "@/lib/geburtstage";
import { gruppeAm, gruppenSortiert, gruppeSetzen, kindName, passendeGruppe } from "@/lib/kinder";
import { useSpeicher } from "@/lib/speicher";
import type { Kind } from "@/lib/types";
import Dialog from "@/components/Dialog";
import { eingabeKlasse, Feld, Knopf, Pille } from "@/components/ui";

const TRIKOTS: { wert: Kind["trikot"]; label: string }[] = [
  { wert: "vorhanden", label: "Vorhanden" },
  { wert: "bestellt", label: "Bestellt" },
  { wert: "fehlt", label: "Fehlt" },
];

const GROESSEN = ["116", "128", "134", "140", "152", "158", "164", "XS", "S", "M", "L", "XL"];

/** Kind anlegen oder bearbeiten – für Mitglieder und Warteliste. */
export default function KindDialog({
  kind,
  neu = false,
  aufnahme = false,
  heute,
  schliessen,
}: {
  kind: Kind;
  neu?: boolean;
  /** Kind kommt gerade von der Warteliste. */
  aufnahme?: boolean;
  heute: string;
  schliessen: () => void;
}) {
  const { daten, kindSpeichern, kindLoeschen } = useSpeicher();
  const [k, setK] = useState<Kind>(kind);
  const setze = (teil: Partial<Kind>) => setK((alt) => ({ ...alt, ...teil }));
  const mitglied = k.status === "mitglied";
  const gruppen = gruppenSortiert(daten.gruppen);
  const jetzige = gruppeAm(k, heute);
  const geplant = k.gruppen.find((g) => g.ab && g.ab > heute);
  const vorschlag = passendeGruppe(k, daten.gruppen, heute);

  const hatName = Boolean(k.vorname.trim() || k.nachname.trim() || (!mitglied && k.kontaktName.trim()));
  const fertig = hatName && (!mitglied || jetzige !== null);

  function abbrechen() {
    const geaendert = JSON.stringify(k) !== JSON.stringify(kind);
    if (!geaendert || confirm("Änderungen verwerfen?")) schliessen();
  }

  function speichern() {
    const sauber = Object.fromEntries(
      Object.entries(k).map(([s, w]) => [s, typeof w === "string" ? w.trim() : w])
    ) as unknown as Kind;
    kindSpeichern({ ...sauber, geburtstag: sauber.geburtstag || null, kontaktAm: sauber.kontaktAm || null });
    schliessen();
  }

  const titel = aufnahme ? "Als Mitglied aufnehmen" : neu ? (mitglied ? "Neues Mitglied" : "Auf die Warteliste") : kindName(kind);

  return (
    <Dialog
      titel={titel}
      untertitel={aufnahme ? kindName(kind) : undefined}
      schliessen={abbrechen}
      fuss={
        <>
          {!neu && !aufnahme && (
            <Knopf
              art="gefahr"
              onClick={() => {
                if (!confirm(`${kindName(kind)} mit allen Angaben löschen? Das gilt für alle deine Geräte.`)) return;
                kindLoeschen(k.id);
                schliessen();
              }}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.6} />
              Löschen
            </Knopf>
          )}
          <Knopf onClick={speichern} disabled={!fertig} className="flex-1">
            {aufnahme ? "Aufnehmen" : "Speichern"}
          </Knopf>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Feld label="Vorname">
          <input value={k.vorname} onChange={(e) => setze({ vorname: e.target.value })} className={eingabeKlasse} aria-label="Vorname" autoComplete="off" />
        </Feld>
        <Feld label="Nachname">
          <input value={k.nachname} onChange={(e) => setze({ nachname: e.target.value })} className={eingabeKlasse} aria-label="Nachname" autoComplete="off" />
        </Feld>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Feld label="Geburtstag" hinweis={k.geburtstag ? `${alterAm(k.geburtstag, heute)} Jahre` : undefined}>
          <input
            type="date"
            value={k.geburtstag ?? ""}
            max={heute}
            onChange={(e) => setze({ geburtstag: e.target.value || null })}
            className={eingabeKlasse}
            aria-label="Geburtstag"
          />
        </Feld>
        {!k.geburtstag && (
          <Feld label="Jahrgang" hinweis="falls Geburtstag unbekannt">
            <input
              value={k.jahrgang}
              onChange={(e) => setze({ jahrgang: e.target.value })}
              placeholder="z. B. 2018 oder 2018/2019"
              className={eingabeKlasse}
              aria-label="Jahrgang"
            />
          </Feld>
        )}
      </div>

      {mitglied && (
        <Feld label="Gruppe" hinweis={vorschlag && vorschlag.id !== jetzige ? `passt vom Alter: ${vorschlag.name}` : undefined}>
          <div className="flex flex-wrap gap-2">
            {gruppen.map((g) => (
              <Pille
                key={g.id}
                aktiv={jetzige === g.id}
                onClick={() => setze({ gruppen: gruppeSetzen(k, g.id, neu || aufnahme ? null : heute) })}
              >
                {g.name}
              </Pille>
            ))}
          </div>
          {geplant && (
            <p className="mt-2 text-sm font-bold text-tinte-weich">
              Wechselt am {tagMonat(geplant.ab!)} zu {gruppen.find((g) => g.id === geplant.gruppeId)?.name}.{" "}
              <button
                type="button"
                className="font-extrabold text-primaer hover:underline"
                onClick={() => setze({ gruppen: k.gruppen.filter((g) => g !== geplant) })}
              >
                Doch nicht
              </button>
            </p>
          )}
        </Feld>
      )}

      {mitglied && (
        <Feld label="Trikot">
          <div className="flex flex-wrap items-center gap-2">
            {TRIKOTS.map((t) => (
              <Pille key={t.wert} aktiv={k.trikot === t.wert} onClick={() => setze({ trikot: k.trikot === t.wert ? "" : t.wert })}>
                {t.label}
              </Pille>
            ))}
            <input
              value={k.trikotGroesse}
              onChange={(e) => setze({ trikotGroesse: e.target.value })}
              list="trikotgroessen"
              placeholder="Größe"
              aria-label="Trikotgröße"
              className="h-9 w-24 rounded-full border-2 border-linie px-3 text-sm font-bold focus:border-primaer focus:outline-none"
            />
            <datalist id="trikotgroessen">
              {GROESSEN.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
        </Feld>
      )}

      <Feld label="Mutter, Vater oder Kontakt" hinweis="optional">
        <div className="space-y-2">
          <input value={k.kontaktName} onChange={(e) => setze({ kontaktName: e.target.value })} placeholder="Name" className={eingabeKlasse} aria-label="Name der Kontaktperson" autoComplete="off" />
          <div className="flex gap-2">
            <input type="tel" value={k.telefon} onChange={(e) => setze({ telefon: e.target.value })} placeholder="Telefon" className={eingabeKlasse} aria-label="Telefon" autoComplete="off" />
            {kind.telefon && (
              <a href={`tel:${kind.telefon.replace(/[^\d+]/g, "")}`} className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-primaer-hell text-primaer" aria-label="Anrufen">
                <Phone className="h-5 w-5" strokeWidth={2.4} />
              </a>
            )}
          </div>
          <div className="flex gap-2">
            <input type="email" value={k.email} onChange={(e) => setze({ email: e.target.value })} placeholder="E-Mail" className={eingabeKlasse} aria-label="E-Mail" autoComplete="off" />
            {kind.email && (
              <a href={`mailto:${kind.email}`} className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-primaer-hell text-primaer" aria-label="E-Mail schreiben">
                <Mail className="h-5 w-5" strokeWidth={2.4} />
              </a>
            )}
          </div>
        </div>
      </Feld>

      {!mitglied && (
        <Feld label="Erster Kontakt am">
          <input
            type="date"
            value={k.kontaktAm ?? ""}
            onChange={(e) => setze({ kontaktAm: e.target.value || null })}
            className={eingabeKlasse}
            aria-label="Erster Kontakt am"
          />
        </Feld>
      )}

      <Feld label="Notiz" hinweis="optional">
        <textarea value={k.notiz} onChange={(e) => setze({ notiz: e.target.value })} rows={3} className={`${eingabeKlasse} resize-y`} aria-label="Notiz" />
      </Feld>
    </Dialog>
  );
}
