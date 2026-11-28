"use client";

import { useRouter } from "next/navigation";
import { ArrowDown, Plus } from "lucide-react";
import { alterLabel, ortLabel, teilLabel } from "@/lib/gestaltung";
import { useSpeicher, type UebungFilter } from "@/lib/speicher";
import type { Uebung } from "@/lib/types";
import { KategorieMarke } from "./KategorieIcon";

const SPALTEN: { titel: string; sortierung?: UebungFilter["sortierung"]; klasse?: string }[] = [
  { titel: "Übung", sortierung: "name" },
  { titel: "Kategorie", sortierung: "kategorie" },
  { titel: "Dauer", sortierung: "dauer", klasse: "w-20" },
  { titel: "Ort", klasse: "hidden md:table-cell" },
  { titel: "Teil", klasse: "hidden lg:table-cell" },
  { titel: "Alter", klasse: "hidden lg:table-cell" },
  { titel: "Equipment", klasse: "hidden md:table-cell" },
  { titel: "", klasse: "w-12" },
];

export default function UebungTabelle({
  uebungen,
  zumTraining,
}: {
  uebungen: Uebung[];
  zumTraining: (u: Uebung) => void;
}) {
  const router = useRouter();
  const { kategorieNachId, filter, setFilter } = useSpeicher();

  return (
    <div className="overflow-x-auto rounded-3xl border-2 border-linie bg-white">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b-2 border-linie bg-papier/60">
            {SPALTEN.map((s) => (
              <th key={s.titel || "aktion"} className={`px-4 py-3 text-xs font-black uppercase tracking-wide text-tinte-weich ${s.klasse ?? ""}`}>
                {s.sortierung ? (
                  <button
                    type="button"
                    onClick={() => setFilter((f) => ({ ...f, sortierung: s.sortierung! }))}
                    className={`inline-flex items-center gap-1 hover:text-tinte ${filter.sortierung === s.sortierung ? "text-primaer" : ""}`}
                  >
                    {s.titel}
                    {filter.sortierung === s.sortierung && <ArrowDown className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>
                ) : (
                  s.titel
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {uebungen.map((u) => (
            <tr
              key={u.id}
              onClick={() => router.push(`/uebung?id=${u.id}`)}
              className="cursor-pointer border-b border-linie/70 last:border-0 hover:bg-papier/70"
            >
              <td className="px-4 py-3">
                <div className="font-extrabold text-tinte">{u.name}</div>
                {u.kurz && <div className="line-clamp-1 text-xs text-tinte-leise">{u.kurz}</div>}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {u.kategorien.map((id) => {
                    const k = kategorieNachId.get(id);
                    return k ? <KategorieMarke key={id} k={k} klein /> : null;
                  })}
                </div>
              </td>
              <td className="px-4 py-3 font-bold tabular text-tinte-weich">{u.dauer != null ? `${u.dauer} min` : "–"}</td>
              <td className="hidden px-4 py-3 text-tinte-weich md:table-cell">{ortLabel(u.ort) || "–"}</td>
              <td className="hidden px-4 py-3 text-tinte-weich lg:table-cell">{teilLabel(u.stundenteil) || "–"}</td>
              <td className="hidden px-4 py-3 text-tinte-weich lg:table-cell">{alterLabel(u.alter) || "–"}</td>
              <td className="hidden max-w-56 px-4 py-3 text-tinte-weich md:table-cell">
                <span className="line-clamp-2">
                  {u.equipment.map((e) => (e.anzahl ? `${e.anzahl}× ${e.name}` : e.name)).join(", ") || "–"}
                </span>
              </td>
              <td className="px-3 py-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    zumTraining(u);
                  }}
                  title="Zu einem Training hinzufügen"
                  aria-label={`${u.name} zu einem Training hinzufügen`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primaer-hell text-primaer hover:bg-primaer hover:text-white"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
