import {
  Bike,
  Dices,
  Dumbbell,
  Flag,
  Footprints,
  HeartPulse,
  Medal,
  Mountain,
  Music,
  Puzzle,
  Rabbit,
  Repeat,
  Shapes,
  Star,
  Target,
  Timer,
  Trophy,
  Volleyball,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Kategorie } from "@/lib/types";
import { farbe } from "@/lib/gestaltung";

export const ICONS: Record<string, { name: string; Icon: LucideIcon }> = {
  zap: { name: "Blitz", Icon: Zap },
  fuesse: { name: "Füße", Icon: Footprints },
  hase: { name: "Hase", Icon: Rabbit },
  ball: { name: "Ball", Icon: Volleyball },
  ziel: { name: "Ziel", Icon: Target },
  herz: { name: "Herz", Icon: HeartPulse },
  puzzle: { name: "Puzzle", Icon: Puzzle },
  wuerfel: { name: "Würfel", Icon: Dices },
  hantel: { name: "Hantel", Icon: Dumbbell },
  formen: { name: "Formen", Icon: Shapes },
  stoppuhr: { name: "Stoppuhr", Icon: Timer },
  pokal: { name: "Pokal", Icon: Trophy },
  medaille: { name: "Medaille", Icon: Medal },
  stern: { name: "Stern", Icon: Star },
  flagge: { name: "Flagge", Icon: Flag },
  kreislauf: { name: "Runden", Icon: Repeat },
  wind: { name: "Wind", Icon: Wind },
  berg: { name: "Berg", Icon: Mountain },
  musik: { name: "Musik", Icon: Music },
  rad: { name: "Rad", Icon: Bike },
};

export function KategorieIcon({ icon, className = "h-5 w-5" }: { icon: string; className?: string }) {
  const { Icon } = ICONS[icon] ?? ICONS.stern;
  return <Icon className={className} strokeWidth={2.2} />;
}

/** Kleine farbige Marke mit Icon und Name. */
export function KategorieMarke({ k, klein = false }: { k: Kategorie; klein?: boolean }) {
  const f = farbe(k.farbe);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold ${klein ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"}`}
      style={{ background: f.hell, color: f.text }}
    >
      <KategorieIcon icon={k.icon} className={klein ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {k.name}
    </span>
  );
}

/** Rundes Icon-Abzeichen in Kategoriefarbe. */
export function KategorieAbzeichen({ k, groesse = 40 }: { k: Kategorie | undefined; groesse?: number }) {
  const f = farbe(k?.farbe);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-2xl text-white"
      style={{ background: f.kraeftig, width: groesse, height: groesse }}
    >
      <KategorieIcon icon={k?.icon ?? "stern"} className="h-[55%] w-[55%]" />
    </span>
  );
}
