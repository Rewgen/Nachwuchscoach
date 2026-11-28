"use client";

import Link from "next/link";
import { Backpack, Clock, MapPin, Plus } from "lucide-react";
import { farbe, ortLabel } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import type { Uebung } from "@/lib/types";
import { KategorieIcon, KategorieMarke } from "./KategorieIcon";

export default function UebungKarte({ u, zumTraining }: { u: Uebung; zumTraining: () => void }) {
  const { kategorieNachId } = useSpeicher();
  const kats = u.kategorien.map((id) => kategorieNachId.get(id)).filter((k) => !!k);
  const haupt = kats[0];
  const f = farbe(haupt?.farbe);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border-2 border-linie bg-white transition hover:-translate-y-0.5 hover:border-linie-stark">
      <Link href={`/uebung?id=${u.id}`} className="flex flex-1 flex-col">
        <div className="bahnen relative flex h-24 items-end justify-between px-4 pb-3" style={{ background: f.kraeftig }}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/25 text-white">
            <KategorieIcon icon={haupt?.icon ?? "stern"} className="h-7 w-7" />
          </span>
          {u.dauer != null && (
            <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold tabular" style={{ color: f.text }}>
              <Clock className="h-3.5 w-3.5" strokeWidth={2.6} />
              {u.dauer} min
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
          <h3 className="text-lg font-black leading-snug tracking-tight text-tinte">{u.name}</h3>
          {u.kurz && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-tinte-weich">{u.kurz}</p>}
          {kats.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {kats.map((k) => (
                <KategorieMarke key={k.id} k={k} klein />
              ))}
            </div>
          )}
          <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs font-bold text-tinte-leise">
            {u.ort && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {ortLabel(u.ort)}
              </span>
            )}
            {u.equipment.length > 0 && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <Backpack className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {u.equipment.map((e) => (e.anzahl ? `${e.anzahl} ${e.name}` : e.name)).join(", ")}
                </span>
              </span>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button"
        onClick={zumTraining}
        title="Zu einem Training hinzufügen"
        aria-label={`${u.name} zu einem Training hinzufügen`}
        className="absolute right-3 top-3 flex h-9 items-center gap-1 rounded-full bg-white px-3 text-xs font-extrabold text-tinte shadow-sm transition hover:scale-105"
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
        Training
      </button>
    </article>
  );
}
