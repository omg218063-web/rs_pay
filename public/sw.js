/* RS PAY — সার্ভিস ওয়ার্কার v2
   রেন্ডার ঘুমিয়ে থাকলে অ্যাপ খুলতেই লোডিং স্ক্রিন (start.html) দেখায়, সার্ভার জাগলে নিজে ঢুকে যায়। */
const CACHE = "rspay-shell-v2";
const START = "/start.html";
const WAIT_MS = 4000; // এতক্ষণে সার্ভার সাড়া না দিলে লোডিং স্ক্রিন

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([START, "/js/start.js", "/css/theme.css", "/icons/icon-192.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode !== "navigate") return;
  const net = fetch(r).then((resp) => (resp.status === 502 || resp.status === 503 || resp.status === 504 ? null : resp)).catch(() => null);
  const timer = new Promise((res) => setTimeout(() => res(null), WAIT_MS));
  e.respondWith(Promise.race([net, timer]).then((resp) => resp || caches.match(START)));
});
