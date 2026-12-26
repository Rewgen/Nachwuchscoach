import { FARBEN } from "@/lib/gestaltung";
import { gruppenSortiert, initialen } from "@/lib/kinder";
import type { Gruppe, Kind } from "@/lib/types";

const FOLGE = ["tuerkis", "lila", "orange", "pink", "gruen"];

/** Feste Farbe je Gruppe, nach Alter geordnet. */
export function gruppenFarbe(gruppen: Gruppe[], gruppeId: string | null) {
  const i = gruppenSortiert(gruppen).findIndex((g) => g.id === gruppeId);
  return i < 0 ? FARBEN.grau : FARBEN[FOLGE[i % FOLGE.length]];
}

export default function KindKreis({ k, gruppen, gruppeId }: { k: Kind; gruppen: Gruppe[]; gruppeId: string | null }) {
  const f = gruppenFarbe(gruppen, gruppeId);
  return (
    <span
      aria-hidden
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black"
      style={{ background: f.hell, color: f.text }}
    >
      {initialen(k)}
    </span>
  );
}

export function GruppenMarke({ gruppen, gruppeId }: { gruppen: Gruppe[]; gruppeId: string | null }) {
  const g = gruppen.find((x) => x.id === gruppeId);
  if (!g) return null;
  const f = gruppenFarbe(gruppen, gruppeId);
  return (
    <span className="rounded-full px-2 py-0.5 text-[11px] font-extrabold" style={{ background: f.hell, color: f.text }}>
      {g.name}
    </span>
  );
}
