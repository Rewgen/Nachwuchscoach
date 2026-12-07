"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useSpeicher } from "@/lib/speicher";
import VorlageEditor from "@/components/VorlageEditor";

export default function VorlageSeite() {
  return (
    <Suspense fallback={null}>
      <Inhalt />
    </Suspense>
  );
}

function Inhalt() {
  const id = useSearchParams().get("id");
  const { bereit, vorlagen } = useSpeicher();
  if (!bereit) return null;
  const vorlage = id ? vorlagen.find((v) => v.id === id) : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/einstellungen#vorlagen"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-tinte-weich hover:text-tinte"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={3} />
        Einstellungen
      </Link>
      <h1 className="mb-6 text-3xl font-black tracking-tight text-tinte">{vorlage ? "Vorlage bearbeiten" : "Neue Vorlage"}</h1>
      <VorlageEditor key={vorlage?.id ?? "neu"} vorlage={vorlage} />
    </div>
  );
}
