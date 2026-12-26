"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/** Bottom-Sheet auf dem Handy, zentrierter Dialog ab Tablet. */
export default function Dialog({
  titel,
  untertitel,
  schliessen,
  fuss,
  children,
}: {
  titel: string;
  untertitel?: string;
  schliessen: () => void;
  fuss?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const taste = (e: KeyboardEvent) => e.key === "Escape" && schliessen();
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [schliessen]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titel}>
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-tinte/40" onClick={schliessen} />
      <div className="relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h2 className="text-xl font-black text-tinte">{titel}</h2>
            {untertitel && <p className="text-sm text-tinte-weich">{untertitel}</p>}
          </div>
          <button type="button" onClick={schliessen} className="rounded-xl p-2 text-tinte-leise hover:bg-black/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">{children}</div>
        {fuss && (
          <div className="flex flex-wrap gap-2 border-t-2 border-linie p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">{fuss}</div>
        )}
      </div>
    </div>
  );
}
