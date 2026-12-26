// Nachwuchscoach Service Worker: macht die App-Oberfläche offline nutzbar.
// - Seiten (Navigationen): Netz zuerst, sonst Cache, sonst Startseite
// - Next.js-Assets (gehashte Dateien): Cache zuerst
// - Geburtstags-Benachrichtigungen: Der Server schickt nur das Datum, den Text
//   mit den Namen hat die App vorher im Cache „nwc-erinnerungen“ abgelegt.

const VERSION = "v6";
const CACHE_SEITEN = `nachwuchscoach-seiten-${VERSION}`;
const CACHE_STATISCH = `nachwuchscoach-statisch-${VERSION}`;
const ALLE_CACHES = [CACHE_SEITEN, CACHE_STATISCH];

// Hauptseiten vorab laden, damit die Anwesenheit auch ohne Netz am Platz geht.
const SEITEN = [
  "/",
  "/trainings",
  "/training",
  "/uebung",
  "/kinder",
  "/kinder/mitglieder",
  "/kinder/warteliste",
  "/einstellungen",
];

self.addEventListener("install", (ereignis) => {
  self.skipWaiting();
  ereignis.waitUntil(
    caches.open(CACHE_SEITEN).then((cache) => Promise.allSettled(SEITEN.map((seite) => cache.add(seite))))
  );
});

self.addEventListener("activate", (ereignis) => {
  ereignis.waitUntil(
    (async () => {
      const namen = await caches.keys();
      await Promise.all(
        namen
          .filter((n) => n.startsWith("nachwuchscoach-") && !ALLE_CACHES.includes(n))
          .map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (ereignis) => {
  const anfrage = ereignis.request;
  if (anfrage.method !== "GET") return;
  const url = new URL(anfrage.url);

  // Seiten-Navigationen: Netz zuerst, damit Updates ankommen.
  if (anfrage.mode === "navigate") {
    ereignis.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_SEITEN);
        try {
          const antwort = await fetch(anfrage);
          if (antwort.ok) cache.put(anfrage, antwort.clone());
          return antwort;
        } catch {
          const gecacht = await cache.match(anfrage, { ignoreSearch: true });
          if (gecacht) return gecacht;
          const start = await cache.match("/");
          return start || Response.error();
        }
      })()
    );
    return;
  }

  // Gehashte Build-Assets, App-Icons und Manifest: Cache zuerst.
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icon-") ||
      url.pathname === "/apple-touch-icon.png" ||
      url.pathname === "/manifest.webmanifest")
  ) {
    ereignis.respondWith(cacheZuerst(CACHE_STATISCH, anfrage));
    return;
  }
});

async function cacheZuerst(cacheName, anfrage) {
  const cache = await caches.open(cacheName);
  const gecacht = await cache.match(anfrage);
  if (gecacht) return gecacht;
  try {
    const antwort = await fetch(anfrage);
    if (antwort.ok) cache.put(anfrage, antwort.clone());
    return antwort;
  } catch (fehler) {
    return Response.error();
  }
}

self.addEventListener("push", (ereignis) => {
  ereignis.waitUntil(
    (async () => {
      const daten = ereignis.data ? ereignis.data.json() : {};
      let text = { titel: "Geburtstag in deiner Gruppe", text: "Öffne die App, um zu sehen, wer es ist." };
      if (daten.test) {
        text = { titel: "Benachrichtigungen klappen", text: "So meldet sich die App, wenn ein Kind Geburtstag hat." };
      } else {
        const antwort = await (await caches.open("nwc-erinnerungen")).match("/erinnerungen.json");
        const plan = antwort ? await antwort.json() : {};
        if (plan[daten.tag]) text = plan[daten.tag];
      }
      await self.registration.showNotification(text.titel, {
        body: text.text,
        icon: "/icon-192.png",
        lang: "de",
        tag: daten.test ? "test" : `geburtstag-${daten.tag}`,
      });
    })()
  );
});

self.addEventListener("notificationclick", (ereignis) => {
  ereignis.notification.close();
  ereignis.waitUntil(
    (async () => {
      const fenster = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (fenster.length > 0) {
        await fenster[0].focus();
        return fenster[0].navigate("/kinder");
      }
      return self.clients.openWindow("/kinder");
    })()
  );
});
