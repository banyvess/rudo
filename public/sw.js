/**
 * RUDO - sw.js (service worker)
 * Makes RUDO installable and playable offline (vs Computer + Pass & Play).
 *
 * - On install:     saves the app shell, icons and this build's JS/CSS
 * - Pages:          network first, falls back to the saved copy when offline
 * - /assets/ files: cache first (Vite gives them unique names on every build)
 * - Other files:    show the saved copy, refresh it in the background
 * - Google Fonts:   cache first
 * - Supabase (online play, chat, music, sign in) is NEVER cached
 *
 * Changed this file? Bump VERSION so phones drop the old cache.
 */
const VERSION = 'rudo-v3'
const CORE = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
]
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
// Some hosts send "Vary: Origin". Our files are the same for everyone, so
// ignore it - otherwise the copies saved at install would never be found.
const MATCH = { ignoreVary: true }

// Save the app files, plus the game code that this build's index.html loads
// (/assets/index-XXXX.js and .css), so offline mode works from the first visit.
async function precache() {
  const cache = await caches.open(VERSION)
  await cache.addAll(CORE)
  const html = await (await cache.match('/index.html', MATCH)).text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  await cache.addAll([...new Set(assets)])
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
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
    return (await cache.match('/index.html', MATCH)) || (await cache.match('/', MATCH)) || Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION)
  const saved = await cache.match(request, MATCH)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
  return response
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(VERSION)
  const saved = await cache.match(request, MATCH)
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

  // Android app verification file: always fresh, never from the cache
  if (url.pathname.startsWith('/.well-known/')) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request))
  } else {
    event.respondWith(staleWhileRevalidate(request))
  }
})
