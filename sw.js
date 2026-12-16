/* 스포츠산업연구소 견적서·청구서 서비스 워커
   - HTML 문서는 network-first: 온라인이면 항상 최신 index.html을 받아옵니다.
   - 이미지·매니페스트 등 정적 파일은 캐시 우선(오프라인에서도 열리게). */
var CACHE = 'estimate-cache-v1';
var PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/og-estimate.png',
  './assets/favicon.svg',
  './assets/logo-sports.png',
  './assets/logo-pqi.png',
  './assets/stamp-square.png',
  './assets/stamp-name.png',
  './assets/stamp-pqi.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE).catch(function () { return cache.add('./index.html').catch(function () {}); });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isHTMLRequest(req, url) {
  return req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    ((req.headers.get('accept') || '').indexOf('text/html') >= 0);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  if (isHTMLRequest(req, url)) {
    // network-first: 최신 HTML을 먼저 받고, 실패(오프라인)하면 캐시로 엽니다.
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  // 정적 파일: 캐시 우선, 없으면 네트워크에서 받아 캐시에 저장
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
