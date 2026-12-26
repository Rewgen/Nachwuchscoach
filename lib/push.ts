"use client";

// Geburtstags-Benachrichtigungen auf diesem Gerät. Die Texte mit Namen liegen
// nur im Browser-Cache (der Service Worker liest sie dort); der Server bekommt
// ausschließlich die Kalendertage.

import type { Erinnerungsplan } from "./geburtstage";

const CACHE = "nwc-erinnerungen";
const DATEI = "/erinnerungen.json";
const GEMELDET = "nwc2-push-tage";

export type PushStatus = "unbekannt" | "aus" | "an" | "blockiert" | "installieren" | "nicht-moeglich";

const istIphone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

async function registrierung(): Promise<ServiceWorkerRegistration | undefined> {
  if (!("serviceWorker" in navigator)) return undefined;
  return navigator.serviceWorker.getRegistration();
}

export async function pushStatus(): Promise<PushStatus> {
  if (!("PushManager" in window) || !("Notification" in window)) {
    return istIphone() ? "installieren" : "nicht-moeglich";
  }
  if (Notification.permission === "denied") return "blockiert";
  const abo = await (await registrierung())?.pushManager.getSubscription();
  return abo && Notification.permission === "granted" ? "an" : "aus";
}

async function ruf(koerper: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch("/api/push", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(koerper),
  });
  if (res.status === 404 && koerper.aktion === "schluessel") {
    throw new Error("Benachrichtigungen gibt es nur in der Live-Version.");
  }
  const inhalt = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof inhalt.fehler === "string" ? inhalt.fehler : `Fehler ${res.status}`);
  return inhalt;
}

async function planAblegen(plan: Erinnerungsplan) {
  const cache = await caches.open(CACHE);
  await cache.put(DATEI, new Response(JSON.stringify(plan), { headers: { "content-type": "application/json" } }));
}

async function tageMelden(abo: PushSubscription, plan: Erinnerungsplan) {
  const tage = Object.keys(plan).sort();
  await ruf({ aktion: "anmelden", abo: abo.toJSON(), tage });
  localStorage.setItem(GEMELDET, tage.join());
}

const schluesselBytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Muss direkt aus einem Klick kommen, sonst zeigt der Browser keine Nachfrage. */
export async function pushEinschalten(plan: Erinnerungsplan): Promise<PushStatus> {
  if ((await Notification.requestPermission()) !== "granted") return pushStatus();
  const { schluessel } = await ruf({ aktion: "schluessel" });
  const reg = await registrierung();
  if (!reg) throw new Error("Die App ist noch nicht fertig geladen. Lade die Seite neu und versuch es noch einmal.");
  const abo =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: schluesselBytes(String(schluessel)),
    }));
  await planAblegen(plan);
  await tageMelden(abo, plan);
  return "an";
}

export async function pushAusschalten(): Promise<void> {
  const abo = await (await registrierung())?.pushManager.getSubscription();
  if (abo) {
    await ruf({ aktion: "abmelden", endpoint: abo.endpoint });
    await abo.unsubscribe();
  }
  await caches.delete(CACHE);
  localStorage.removeItem(GEMELDET);
}

/** Nach Änderungen an Kindern oder Terminen: Texte und Tage auffrischen. */
export async function pushAktualisieren(plan: Erinnerungsplan): Promise<void> {
  if ((await pushStatus()) !== "an") return;
  const abo = await (await registrierung())?.pushManager.getSubscription();
  if (!abo) return;
  await planAblegen(plan);
  if (localStorage.getItem(GEMELDET) !== Object.keys(plan).sort().join()) await tageMelden(abo, plan);
}

export async function pushTesten(): Promise<void> {
  const abo = await (await registrierung())?.pushManager.getSubscription();
  if (!abo) throw new Error("Auf diesem Gerät sind keine Benachrichtigungen eingeschaltet.");
  await ruf({ aktion: "test", endpoint: abo.endpoint });
}
