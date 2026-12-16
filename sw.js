/* Zero To One — service worker (offline-first, semua file di satu folder) */
const VERSION = 'zto-v3.5.0';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'style.css', 'util.js', 'pricing.js', 'vendors.js', 'sopdata.js', 'store.js', 'notify.js', 'ui.js', 'views.js', 'forms.js', 'extra.js', 'pribadi.js', 'pexport.js', 'export.js', 'sync.js', 'app.js',
  'jszip.min.js', 'pdf-lib.min.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.png', 'badge-96.png',
  'logo-mark-light.png', 'logo-mark-dark.png', 'logo-full-light.png', 'logo-full-dark.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', cp)); return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then((r) => { if (r && r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return r; }).catch(() => hit); return hit || net; }));
});

/* ---- baca data dari IndexedDB (cermin data app) ---- */
function idbGet(k) { return new Promise((res) => { try { const r = indexedDB.open('zto-db', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => res(null); r.onsuccess = () => { const db = r.result; try { const g = db.transaction('kv', 'readonly').objectStore('kv').get(k); g.onsuccess = () => { db.close(); res(g.result); }; g.onerror = () => { db.close(); res(null); }; } catch (e) { db.close(); res(null); } }; } catch (e) { res(null); } }); }
function idbPut(k, v) { return new Promise((res) => { try { const r = indexedDB.open('zto-db', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => res(); r.onsuccess = () => { const db = r.result; const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => { db.close(); res(); }; }; } catch (e) { res(); } }); }
const dnum = (iso) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5);
const addD = (iso, n) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)).toISOString().slice(0, 10);
function todayLocal() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

async function checkExpiry(force) {
  const raw = await idbGet('data'); if (!raw) return;
  let st; try { st = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
  if (!st || !st.settings || !st.settings.notify) return;
  const today = todayLocal(), warn = Number(st.settings.warnDays) || 3;
  if (!force && (await idbGet('notifiedDay')) === today) return;
  const list = (st.journal || []).map((j) => { const exp = j.expiry || (j.date && j.days ? addD(j.date, Number(j.days)) : ''); return exp ? { name: j.name, product: j.product, sisa: dnum(exp) - dnum(today) } : null; })
    .filter((r) => r && r.sisa >= 0 && r.sisa <= warn).sort((a, b) => a.sisa - b.sisa);
  if (!list.length) return;
  const body = list.slice(0, 4).map((r) => r.name + ' — ' + r.product + ' (' + (r.sisa === 0 ? 'hari ini' : r.sisa + ' hari') + ')').join('\n') + (list.length > 4 ? '\n+' + (list.length - 4) + ' lainnya' : '');
  await self.registration.showNotification(list.length + ' akun hampir expired', { body, icon: 'icon-192.png', badge: 'badge-96.png', tag: 'zto-expiry', renotify: true, data: { url: './#/jurnal/remind' } });
  await idbPut('notifiedDay', today);
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'zto-expiry-check') e.waitUntil(checkExpiry(false)); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'check-expiry') e.waitUntil(checkExpiry(!!e.data.force)); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const target = (e.notification.data && e.notification.data.url) || './#/jurnal/remind';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.postMessage({ type: 'goto', hash: '#/jurnal/remind' }); return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
