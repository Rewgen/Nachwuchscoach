import Link from "next/link";

type Art = "primaer" | "akzent" | "weiss" | "leise" | "gefahr";

const ART_KLASSEN: Record<Art, { klasse: string; kante?: string }> = {
  primaer: { klasse: "bg-primaer text-white hover:bg-primaer-dunkel", kante: "#173f95" },
  akzent: { klasse: "bg-akzent text-white hover:bg-akzent-dunkel", kante: "#b44a0e" },
  weiss: { klasse: "border-2 border-linie bg-white text-tinte hover:border-linie-stark", kante: "#ece3d6" },
  leise: { klasse: "text-tinte-weich hover:bg-black/5 hover:text-tinte" },
  gefahr: { klasse: "border-2 border-red-200 bg-white text-red-600 hover:bg-red-50", kante: "#fecaca" },
};

const GROESSEN = {
  klein: "h-9 px-3 text-sm gap-1.5 rounded-xl",
  normal: "h-11 px-4 text-[15px] gap-2 rounded-xl",
  gross: "h-13 px-5 text-base gap-2 rounded-2xl",
};

export function knopfKlasse(art: Art = "primaer", groesse: keyof typeof GROESSEN = "normal") {
  const a = ART_KLASSEN[art];
  return `inline-flex items-center justify-center font-extrabold select-none disabled:opacity-50 disabled:pointer-events-none ${
    a.kante ? "knopf-kante" : "transition-colors"
  } ${a.klasse} ${GROESSEN[groesse]}`;
}

export function Knopf({
  art = "primaer",
  groesse = "normal",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { art?: Art; groesse?: keyof typeof GROESSEN }) {
  return (
    <button
      type="button"
      {...rest}
      className={`${knopfKlasse(art, groesse)} ${className}`}
      style={{ ...(rest.style ?? {}), ["--kante" as string]: ART_KLASSEN[art].kante }}
    />
  );
}

export function KnopfLink({
  href,
  art = "primaer",
  groesse = "normal",
  className = "",
  children,
}: {
  href: string;
  art?: Art;
  groesse?: keyof typeof GROESSEN;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`${knopfKlasse(art, groesse)} ${className}`}
      style={{ ["--kante" as string]: ART_KLASSEN[art].kante }}
    >
      {children}
    </Link>
  );
}

/** Auswahl-Pille (Filter, Formularoptionen). Optional mit eigener Farbe. */
export function Pille({
  aktiv,
  onClick,
  children,
  farbe,
}: {
  aktiv: boolean;
  onClick: () => void;
  children: React.ReactNode;
  farbe?: { kraeftig: string; hell: string; text: string };
}) {
  const stil = farbe
    ? aktiv
      ? { background: farbe.kraeftig, borderColor: farbe.kraeftig, color: "#fff" }
      : { background: "#fff", borderColor: "var(--color-linie)", color: farbe.text }
    : undefined;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktiv}
      style={stil}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-colors ${
        farbe
          ? ""
          : aktiv
            ? "border-tinte bg-tinte text-white"
            : "border-linie bg-white text-tinte-weich hover:border-linie-stark hover:text-tinte"
      }`}
    >
      {children}
    </button>
  );
}

export const eingabeKlasse =
  "w-full rounded-xl border-2 border-linie bg-white px-3.5 py-2.5 text-[15px] text-tinte placeholder:text-tinte-leise focus:border-primaer focus:outline-none";

export function Feld({
  label,
  hinweis,
  children,
}: {
  label: string;
  hinweis?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-extrabold text-tinte">{label}</span>
        {hinweis && <span className="text-xs text-tinte-leise">{hinweis}</span>}
      </div>
      {children}
    </div>
  );
}

export const karteKlasse = "rounded-3xl border-2 border-linie bg-white";

/** Illustration für leere Zustände: Hütchen, Ball und Hürde auf der Bahn. */
export function LeerBild({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden>
      <rect x="10" y="104" width="220" height="22" rx="11" fill="#F7D9C4" />
      <path d="M22 115 H218" stroke="#fff" strokeWidth="2.5" strokeDasharray="10 8" strokeLinecap="round" />
      <path d="M58 104 L72 50 L86 104 Z" fill="#FF7A2F" />
      <rect x="64" y="70" width="16" height="7" fill="#fff" opacity="0.9" />
      <rect x="50" y="100" width="44" height="8" rx="3" fill="#D95E17" />
      <rect x="128" y="62" width="6" height="44" rx="3" fill="#1D2433" />
      <rect x="176" y="62" width="6" height="44" rx="3" fill="#1D2433" />
      <rect x="124" y="56" width="62" height="12" rx="4" fill="#2F6FEB" />
      <rect x="138" y="56" width="12" height="12" fill="#fff" />
      <rect x="162" y="56" width="12" height="12" fill="#fff" />
      <circle cx="206" cy="90" r="15" fill="#FFC93C" />
      <path d="M193 84 Q206 92 219 84 M196 99 Q206 91 216 99" stroke="#E8A400" strokeWidth="2.5" fill="none" />
      <circle cx="34" cy="40" r="5" fill="#21A65B" />
      <circle cx="112" cy="26" r="4" fill="#E04E9A" />
      <circle cx="214" cy="34" r="6" fill="#8E5BE8" />
      <path d="M150 22 l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#FFC93C" />
    </svg>
  );
}
