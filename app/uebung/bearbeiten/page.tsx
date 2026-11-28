"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { neueId } from "@/lib/gestaltung";
import { useSpeicher } from "@/lib/speicher";
import UebungFormular from "@/components/UebungFormular";

export default function BearbeitenSeite() {
  return (
    <Suspense fallback={null}>
      <Inhalt />
    </Suspense>
  );
}

function Inhalt() {
  const params = useSearchParams();
  const { bereit, uebungNachId } = useSpeicher();
  if (!bereit) return null;

  const id = params.get("id");
  const kopieVon = params.get("kopie");
  const bestehend = id ? uebungNachId.get(id) : undefined;
  const quelle = kopieVon ? uebungNachId.get(kopieVon) : undefined;
  const jetzt = Date.now();
  const vorlage =
    bestehend ??
    (quelle ? { ...quelle, id: neueId("u"), name: `${quelle.name} (Kopie)`, erstellt: jetzt, geaendert: jetzt } : undefined);

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href={bestehend ? `/uebung?id=${bestehend.id}` : "/"}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-tinte-weich hover:text-tinte"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={3} />
        Zurück
      </Link>
      <h1 className="mb-6 text-3xl font-black tracking-tight text-tinte">
        {bestehend ? "Übung bearbeiten" : quelle ? "Übung kopieren" : "Neue Übung"}
      </h1>
      <UebungFormular key={vorlage?.id ?? "neu"} vorlage={vorlage} />
    </div>
  );
}
