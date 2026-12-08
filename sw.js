/* كوافير بداية - Service Worker v5
   الصور والخطوط: كاش أولاً مع تحديث في الخلفية (أسرع وأوفر في البيانات على الموبايل).
   الصفحات والمنتجات: الشبكة أولاً عشان الأسعار والمحتوى يبقوا محدثين دايماً.
   لو مفيش نت خالص: صفحة offline.html. */
var CACHE = 'bedaya-v6';
var SHELL = ['offline.html', 'logo.png', 'favicon-32.png', 'icon-192.png', 'manifest.json'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u, { cache: 'reload' })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  var hadOld = false;
  e.waitUntil(
    caches.keys().then(function(keys){
      hadOld = keys.some(function(k){ return k !== CACHE; });
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
      .then(function(){ return self.clients.matchAll({ type: 'window' }); })
      .then(function(list){
        if (hadOld) list.forEach(function(c){ try { c.navigate(c.url); } catch (err) {} });
      })
  );
});

function isStatic(req, url){
  if (req.destination === 'image' || req.destination === 'font') return true;
  return /\.(?:jpe?g|png|webp|gif|svg|ico|woff2?)$/i.test(url.pathname);
}

/* كاش أولاً + تحديث في الخلفية */
function staleWhileRevalidate(req){
  return caches.match(req, { ignoreSearch: true }).then(function(hit){
    var net = fetch(req).then(function(res){
      if (res && res.ok){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      return res;
    }).catch(function(){ return hit; });
    return hit || net;
  });
}

/* الشبكة أولاً + كاش احتياطي */
function networkFirst(req){
  return fetch(req, { cache: 'reload' }).then(function(res){
    if (res && res.ok){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy); });
    }
    return res;
  }).catch(function(){
    return caches.match(req, { ignoreSearch: true }).then(function(hit){
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('offline.html');
      return caches.match('index.html') || caches.match('./');
    });
  });
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (isStatic(req, url)) e.respondWith(staleWhileRevalidate(req));
  else e.respondWith(networkFirst(req));
});
