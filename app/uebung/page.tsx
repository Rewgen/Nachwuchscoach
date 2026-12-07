"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Backpack, CalendarDays, Clock, Copy, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { alterLabel, datumKurz, farbe, ortLabel, teilLabel } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import { alleEintraege } from "@/lib/vorlagen";
import { KategorieIcon, KategorieMarke } from "@/components/KategorieIcon";
import ZumTrainingDialog from "@/components/ZumTrainingDialog";
import { Knopf, KnopfLink } from "@/components/ui";

export default function UebungSeite() {
  return (
    <Suspense fallback={null}>
      <Inhalt />
    </Suspense>
  );
}

function Inhalt() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { bereit, daten, uebungNachId, kategorieNachId, uebungLoeschen } = useSpeicher();
  const [dialog, setDialog] = useState(false);

  if (!bereit) return null;
  const u = uebungNachId.get(id);
  if (!u) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-black text-tinte">Diese Übung gibt es nicht (mehr).</p>
        <Link href="/" className="mt-3 inline-block font-extrabold text-primaer">
          Zu meinen Übungen
        </Link>
      </div>
    );
  }

  const kats = u.kategorien.map((k) => kategorieNachId.get(k)).filter((k) => !!k);
  const f = farbe(kats[0]?.farbe);
  const punkte = u.ablauf.split("\n").map((z) => z.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
  const inTrainings = daten.trainings
    .filter((t) => alleEintraege(t).some((e) => e.uebungId === u.id))
    .sort((a, b) => b.datum.localeCompare(a.datum));

  const fakten = [
    u.dauer != null && { Icon: Clock, label: "Dauer", wert: `${u.dauer} min` },
    u.ort && { Icon: MapPin, label: "Ort", wert: ortLabel(u.ort) },
    u.stundenteil && { Icon: CalendarDays, label: "Stundenteil", wert: teilLabel(u.stundenteil) },
    u.alter.length > 0 && { Icon: Users, label: "Alter", wert: alterLabel(u.alter) },
  ].filter((x) => !!x);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-tinte-weich hover:text-tinte">
        <ArrowLeft className="h-4 w-4" strokeWidth={3} />
        Meine Übungen
      </Link>

      <div className="overflow-hidden rounded-3xl border-2 border-linie bg-white">
        <div className="bahnen px-5 pb-6 pt-5 text-white sm:px-7" style={{ background: f.kraeftig }}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/25">
            <KategorieIcon icon={kats[0]?.icon ?? "stern"} className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{u.name}</h1>
          {u.kurz && <p className="mt-2 text-lg font-semibold text-white/90">{u.kurz}</p>}
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {kats.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {kats.map((k) => (
                <KategorieMarke key={k.id} k={k} />
              ))}
            </div>
          )}

          {fakten.length > 0 && (
            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {fakten.map(({ Icon, label, wert }) => (
                <div key={label} className="rounded-2xl bg-papier px-3.5 py-3">
                  <dt className="flex items-center gap-1.5 text-xs font-extrabold text-tinte-leise">
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
                    {label}
                  </dt>
                  <dd className="mt-0.5 font-black text-tinte">{wert}</dd>
                </div>
              ))}
            </dl>
          )}

          {punkte.length > 0 && (
            <section>
              <h2 className="mb-2.5 text-lg font-black text-tinte">Ablauf</h2>
              <ul className="space-y-2">
                {punkte.map((p, i) => (
                  <li key={i} className="flex gap-3 leading-relaxed text-tinte">
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                      style={{ background: f.kraeftig }}
                    >
                      {i + 1}
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {u.equipment.length > 0 && (
            <section>
              <h2 className="mb-2.5 flex items-center gap-2 text-lg font-black text-tinte">
                <Backpack className="h-5 w-5" strokeWidth={2.4} />
                Equipment
              </h2>
              <div className="flex flex-wrap gap-2">
                {u.equipment.map((e, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 rounded-xl border-2 border-linie px-3 py-1.5 font-bold text-tinte">
                    {e.anzahl != null && <span className="font-black tabular" style={{ color: f.text }}>{e.anzahl}×</span>}
                    {e.name}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Knopf art="akzent" onClick={() => setDialog(true)}>
          <Plus className="h-5 w-5" strokeWidth={3} />
          Zum Training
        </Knopf>
        <KnopfLink href={`/uebung/bearbeiten?id=${u.id}`} art="weiss">
          <Pencil className="h-4 w-4" strokeWidth={2.6} />
          Bearbeiten
        </KnopfLink>
        <KnopfLink href={`/uebung/bearbeiten?kopie=${u.id}`} art="weiss">
          <Copy className="h-4 w-4" strokeWidth={2.6} />
          Kopieren
        </KnopfLink>
        <Knopf
          art="gefahr"
          className="ml-auto"
          onClick={() => {
            const hinweis = inTrainings.length ? ` Sie wird auch aus ${inTrainings.length} Training(s) entfernt.` : "";
            if (confirm(`„${u.name}“ wirklich löschen?${hinweis}`)) {
              uebungLoeschen(u.id);
              router.replace("/");
            }
          }}
        >
          <Trash2 className="h-4 w-4" strokeWidth={2.6} />
          Löschen
        </Knopf>
      </div>

      {inTrainings.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-black text-tinte">In Trainings</h2>
          <div className="flex flex-wrap gap-2">
            {inTrainings.map((t) => {
              const d = datumKurz(t.datum);
              return (
                <Link
                  key={t.id}
                  href={`/training?id=${t.id}`}
                  className="rounded-xl border-2 border-linie bg-white px-3 py-1.5 text-sm font-bold text-tinte hover:border-primaer"
                >
                  {d.wochentag} {d.tag}. {d.monat}
                  {t.titel && <span className="text-tinte-leise"> · {t.titel}</span>}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {dialog && <ZumTrainingDialog u={u} schliessen={() => setDialog(false)} />}
    </div>
  );
}
