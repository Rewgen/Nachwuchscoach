"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, Cake, Check } from "lucide-react";
import { datumMittel, jahr, relativ, tageZwischen } from "@/lib/datum";
import { geburtstagsLage, istGratuliert, type Geburtstag } from "@/lib/geburtstage";
import { kindName } from "@/lib/kinder";
import { pushStatus } from "@/lib/push";
import { useSpeicher } from "@/lib/speicher";

/** Oben im Kinder-Bereich: wer hat heute, hatte zuletzt und hat demnächst Geburtstag. */
export default function GeburtstagsKarte({ heute }: { heute: string }) {
  const { daten, kindSpeichern } = useSpeicher();
  const [ohnePush, setOhnePush] = useState(false);
  const lage = geburtstagsLage(daten, heute);
  const bald = lage.demnaechst.filter((g) => tageZwischen(heute, g.datum) <= 30);
  const naechste = bald.length > 0 ? bald : lage.demnaechst.slice(0, 1);

  useEffect(() => {
    void pushStatus().then((s) => setOhnePush(s === "aus" || s === "installieren"));
  }, []);

  if (lage.heute.length + lage.nachzuholen.length + naechste.length === 0) return null;

  const abhaken = (g: Geburtstag) => kindSpeichern({ ...g.kind, gratuliert: istGratuliert(g) ? null : jahr(g.datum) });

  return (
    <section className="overflow-hidden rounded-3xl border-2 border-linie bg-white" aria-label="Geburtstage">
      {lage.heute.map((g) => (
        <div key={g.kind.id} className="flex items-center gap-3 border-b-2 border-white/40 bg-akzent px-4 py-3.5 text-white">
          <Cake className="h-8 w-8 shrink-0" strokeWidth={2.2} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-black leading-tight">{kindName(g.kind)} hat heute Geburtstag</p>
            <p className="text-sm font-bold text-white/90">wird {g.wird} Jahre alt</p>
          </div>
          <GratuliertKnopf an={istGratuliert(g)} onClick={() => abhaken(g)} hell />
        </div>
      ))}

      <div className="space-y-3 p-4">
        {lage.nachzuholen.length > 0 && (
          <div>
            <h2 className="mb-1.5 text-sm font-black text-tinte">Noch gratulieren</h2>
            <ul className="space-y-1.5">
              {lage.nachzuholen.map((g) => (
                <li key={g.kind.id} className="flex items-center gap-3 rounded-2xl bg-amber-50 px-3 py-2">
                  <Cake className="h-5 w-5 shrink-0 text-akzent" strokeWidth={2.4} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold text-tinte">{kindName(g.kind)}</p>
                    <p className="text-xs font-bold text-tinte-weich">
                      {g.wird} geworden · {datumMittel(g.datum)}, {relativ(g.datum, heute)}
                    </p>
                  </div>
                  <GratuliertKnopf an={false} onClick={() => abhaken(g)} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {naechste.length > 0 && (
          <div>
            <h2 className="mb-1 text-sm font-black text-tinte">{bald.length > 0 ? "Demnächst" : "Nächster Geburtstag"}</h2>
            <ul>
              {naechste.map((g) => (
                <li key={g.kind.id + g.datum} className="flex items-baseline gap-2 py-0.5 text-sm">
                  <span className="min-w-0 truncate font-extrabold text-tinte">{kindName(g.kind)}</span>
                  <span className="shrink-0 font-bold text-tinte-weich">wird {g.wird}</span>
                  <span className="ml-auto shrink-0 font-bold text-tinte-leise">
                    {datumMittel(g.datum)}, {relativ(g.datum, heute)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {ohnePush && (
          <Link
            href="/einstellungen#geburtstage"
            className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primaer hover:underline"
          >
            <BellRing className="h-4 w-4" strokeWidth={2.6} />
            Benachrichtigung aufs Handy einschalten
          </Link>
        )}
      </div>
    </section>
  );
}

function GratuliertKnopf({ an, onClick, hell = false }: { an: boolean; onClick: () => void; hell?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={an}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold ${
        an
          ? "bg-emerald-600 text-white"
          : hell
            ? "bg-white text-akzent-dunkel"
            : "border-2 border-linie bg-white text-tinte-weich hover:border-linie-stark hover:text-tinte"
      }`}
    >
      <Check className="h-4 w-4" strokeWidth={3} />
      Gratuliert
    </button>
  );
}
