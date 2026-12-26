"use client";

import { useEffect } from "react";
import { heuteIso } from "@/lib/gestaltung";
import { erinnerungsplan } from "@/lib/geburtstage";
import { pushAktualisieren } from "@/lib/push";
import { useSpeicher } from "@/lib/speicher";

/** Hält die geplanten Geburtstags-Benachrichtigungen dieses Geräts aktuell. */
export default function GeburtstagsWaechter() {
  const { bereit, daten } = useSpeicher();
  const { kinder, gruppen, termine } = daten;

  useEffect(() => {
    if (!bereit) return;
    const timer = setTimeout(() => {
      // Ohne Netz bleibt der alte Plan stehen; der nächste Start holt es nach.
      pushAktualisieren(erinnerungsplan({ ...daten, kinder, gruppen, termine }, heuteIso())).catch(() => {});
    }, 3000);
    return () => clearTimeout(timer);
    // Übungen und Trainings ändern den Plan nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bereit, kinder, gruppen, termine]);

  return null;
}
