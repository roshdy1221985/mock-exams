/* أبطال الصف الثاني — Service Worker خفيف
   هيكل التطبيق والـ manifest: الشبكة أولًا (دروس جديدة تظهر فورًا) مع بديل من الكاش.
   ملفات الدروس والأيقونات: الكاش أولًا (تعمل أوفلاين بعد أول فتح). */
const CACHE = "abtal-g2-v2";
const SHELL = ["./", "index.html", "style.css", "app.js", "manifest.json", "manifest.js",
               "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const isShell = SHELL.some((s) => url.pathname.endsWith(s.replace("./", "/"))) ||
                  url.pathname.endsWith("/");
  if (isShell) {
    e.respondWith(fetch(e.request)
      .then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request)));
  } else {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
    })));
  }
});
