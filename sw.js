"use strict";

const scope = new URL(self.registration.scope);
const home = new URL("index.html", scope).href;
const cachePrefix = `barber-study:${scope.href}:`;
const cacheName = cachePrefix + "ef24eed3dc5bab0b";
const assets = new Set(["index.html", "manifest.webmanifest", "app-icon-192.png",
  "app-icon-512.png", "apple-touch-icon.png"].map(path => new URL(path, scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const isHome = request.mode === "navigate" && url.href === scope.href;
  const target = isHome ? home : url.href;
  if (!assets.has(target)) return;
  event.respondWith((async () => {
    try {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(target);
      if (cached) return cached;
    } catch (error) {
      console.warn("오프라인 파일을 읽을 수 없습니다.", error);
    }
    return fetch(request);
  })());
});
