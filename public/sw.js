/**
 * RUDO - sw.js (service worker)
 * Makes RUDO installable and playable offline (vs Computer + Pass & Play).
 *
 * - Pages:          network first, falls back to the saved copy when offline
 * - /assets/ files: cache first (Vite gives them unique names on every build)
 * - Other files:    show the saved copy, refresh it in the background
 * - Google Fonts:   cache first
 * - Supabase (online play, chat, music, sign in) is NEVER cached
 *
 * Changed this file? Bump VERSION so phones drop the old cache.
 */
 const VERSION = 'rudo-v2'
 const CORE = ['/', '/index.html', '/manifest.webmanifest', '/rudo-icon.svg', '/rudo-192.png', '/rudo-512.png', '/apple-touch-icon.png']
 const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
 
 self.addEventListener('install', (event) => {
   event.waitUntil(
     caches
       .open(VERSION)
       .then((cache) => cache.addAll(CORE))
       .then(() => self.skipWaiting()),
   )
 })
 
 self.addEventListener('activate', (event) => {
   event.waitUntil(
     caches
       .keys()
       .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
       .then(() => self.clients.claim()),
   )
 })
 
 async function networkFirst(request) {
   const cache = await caches.open(VERSION)
   try {
     const response = await fetch(request)
     if (response.ok) cache.put('/index.html', response.clone())
     return response
   } catch {
     return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error()
   }
 }
 
 async function cacheFirst(request) {
   const cache = await caches.open(VERSION)
   const saved = await cache.match(request)
   if (saved) return saved
   const response = await fetch(request)
   if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
   return response
 }
 
 async function staleWhileRevalidate(request) {
   const cache = await caches.open(VERSION)
   const saved = await cache.match(request)
   const fresh = fetch(request)
     .then((response) => {
       if (response.ok) cache.put(request, response.clone())
       return response
     })
     .catch(() => saved || Response.error())
   return saved || fresh
 }
 
 self.addEventListener('fetch', (event) => {
   const { request } = event
   if (request.method !== 'GET' || request.headers.has('range')) return
 
   const url = new URL(request.url)
 
   if (FONT_HOSTS.includes(url.hostname)) {
     event.respondWith(cacheFirst(request))
     return
   }
 
   // Everything else from other sites (Supabase, music files...) goes straight to the network
   if (url.origin !== self.location.origin) return
 
   if (request.mode === 'navigate') {
     event.respondWith(networkFirst(request))
   } else if (url.pathname.startsWith('/assets/')) {
     event.respondWith(cacheFirst(request))
   } else {
     event.respondWith(staleWhileRevalidate(request))
   }
 })