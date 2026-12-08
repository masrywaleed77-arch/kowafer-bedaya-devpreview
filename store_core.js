/* ===== المتجر والسلة ===== */
var STORE_SETTINGS = { whatsapp: "201153017668" };
var STORE_PRODUCTS = [];
var STORE_META = {};
var PRODUCTS = {};
var loadState = "loading";
function esc(s){
  return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function arDigits(s){ return String(s == null ? "" : s).replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x0660); }).replace(/[\u06F0-\u06F9]/g, function(d){ return String(d.charCodeAt(0) - 0x06F0); }).replace(/\u066B/g, "."); }
function num(v){ var n = Number(arDigits(String(v == null ? "" : v)).replace(/[\u066C,\s]/g, "")); return isFinite(n) && n >= 0 ? n : NaN; }
function fmt(n){ return String(Math.round(n * 100) / 100); }
function waNum(){ return STORE_SETTINGS.whatsapp || WHATSAPP_NUMBER; }
function delivery(){ var d = (STORE_META && STORE_META.delivery && typeof STORE_META.delivery === "object") ? STORE_META.delivery : {}; var mode = (d.mode === "deliver" || d.mode === "pickup" || d.mode === "both") ? d.mode : ((d.deliver === false && d.pickup === true) ? "pickup" : "deliver"); return { mode: mode, deliver: mode !== "pickup", pickup: mode !== "deliver" }; }
function zones(){
  var z = (STORE_META && STORE_META.shipping && Array.isArray(STORE_META.shipping.zones)) ? STORE_META.shipping.zones : [];
  if (!delivery().deliver) return [];
  return z.filter(function(x){ return x && !x.demo && String(x.name || "").trim() && !isNaN(num(x.fee)) && String(x.fee).trim() !== ""; })
          .map(function(x, i){ return { id: i, name: String(x.name).trim(), fee: num(x.fee), time: String(x.time || "").trim() }; });
}
function curDel(){
  var checked = document.querySelector('input[name=cDel]:checked');
  return checked ? checked.value : "";
}
function curZone(){
  if (!delivery().deliver) return null;
  var zs = zones(), v = document.getElementById("cZone").value;
  return zs.filter(function(z){ return String(z.id) === v; })[0] || null;
}
function visible(){
  return STORE_PRODUCTS.filter(function(p){ return p && !p.demo && p.id && p.name && !p.hidden && !isNaN(num(p.price)); });
}
function rebuildProductsMap(){
  PRODUCTS = {};
  STORE_PRODUCTS.forEach(function(p){
    if (!p || p.demo || !p.id || isNaN(num(p.price))) return;
    PRODUCTS[p.id] = { name: p.cartName || p.name, price: num(p.price), img: p.img || "", images: Array.isArray(p.images) ? p.images : [], out: !!p.out, hidden: !!p.hidden };
  });
}
function discPct(p){
  var o = num(p.oldPrice), n = num(p.price);
  return (o > n && n >= 0) ? Math.round((1 - n / o) * 100) : 0;
}
function norm(s){ return String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه"); }
function renderStore(){
  var grid = document.getElementById("storeGrid");
  if (!grid) return;
  var list = visible();
  var tools = document.getElementById("storeTools");
  tools.hidden = list.length < 4;
  var q = norm(document.getElementById("sQ").value.trim()), sort = document.getElementById("sSort").value;
  if (!tools.hidden){
    if (q) list = list.filter(function(p){ return norm(p.name + " " + (p.desc || "")).indexOf(q) > -1; });
    if (sort) list = list.slice().sort(function(a, b){ return sort === "asc" ? num(a.price) - num(b.price) : num(b.price) - num(a.price); });
  }
  if (loadState === "loading"){ grid.innerHTML = '<div class="store-soon">جارٍ تحميل المنتجات...</div>'; return; }
  if (loadState === "error"){ grid.innerHTML = '<div class="store-soon">تعذر تحميل المنتجات. تأكدي من الإنترنت وحاولي مرة تانية.<br><button class="add-cart" type="button" id="retryLoad" style="margin-top:12px">إعادة المحاولة</button></div>'; return; }
  var html = "";
  list.forEach(function(p){
    var pct = discPct(p);
    html += '<div class="card"><div class="card-photo tap" data-det="' + esc(p.id) + '">'
      + (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '')
      + (p.img ? '<img src="' + esc(prodImages(p)[0] || p.img) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<div class="no-photo">لا توجد صورة</div>') + (prodImages(p).length > 1 ? '<span class="img-n">' + prodImages(p).length + ' صور</span>' : '') + '</div>'
      + '<div class="card-body"><h4 class="tap" data-det="' + esc(p.id) + '">' + esc(p.name) + '</h4><p>' + esc(p.desc || "") + '</p>'
      + (p.bullets && p.bullets.length ? '<ul>' + p.bullets.map(function(b){ return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '')
      + '<div class="price-row"><div class="price">' + fmt(num(p.price)) + ' <small>جنيه</small>'
      + (pct ? ' <del class="old-price">' + esc(fmt(num(p.oldPrice))) + '</del><span class="disc">خصم ' + pct + '%</span>' : '') + '</div>'
      + (p.out ? '<span class="out-stock">نفدت الكمية</span>'
              : '<button class="add-cart" type="button" data-add="' + esc(p.id) + '">أضيفي للسلة</button>')
      + '</div></div></div>';
  });
  grid.innerHTML = html || (q ? '<div class="store-soon">مفيش منتجات بالاسم ده.</div>' : '<div class="store-soon">قريباً منتجات جديدة 🌸</div>');
}
function renderLD(){
  var el = document.getElementById("ldJson");
  if (!el){ el = document.createElement("script"); el.type = "application/ld+json"; el.id = "ldJson"; document.head.appendChild(el); }
  var items = visible().map(function(p, i){
    return { "@type": "ListItem", position: i + 1, item: { "@type": "Product", name: p.name, description: p.desc || undefined,
      offers: { "@type": "Offer", price: fmt(num(p.price)), priceCurrency: "EGP", availability: p.out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" } } };
  });
  el.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "متجر بداية", itemListElement: items });
}
function renderInfo(){
  var st = STORE_META || {}, pol = st.policies || {}, h = "";
  if (!delivery().deliver) pol = { returns: pol.returns, privacy: pol.privacy };
  [["shipping","الشحن والتوصيل"],["returns","الاسترجاع والاستبدال"],["privacy","الخصوصية"]].forEach(function(k){
    var t = String(pol[k[0]] || "").trim();
    if (t) h += '<details><summary>' + k[1] + '</summary><p>' + esc(t) + '</p></details>';
  });
  var zs = zones();
  if (zs.length){
    h = '<details><summary>تكلفة ومدة الشحن</summary><p style="white-space:normal">' + zs.map(function(z){
      return esc(z.name) + ': ' + (z.fee === 0 ? 'شحن مجاني' : fmt(z.fee) + ' جنيه') + (z.time ? ' · مدة التوصيل: ' + esc(z.time) : '');
    }).join('<br>') + '</p></details>' + h;
  }
  document.getElementById("polBox").innerHTML = h;
  document.getElementById("polSec").classList.toggle("on", !!h);
  var info = "";
  var hr = st.hours || {};
  if (hr.days || hr.time) info += "مواعيد العمل: " + esc(hr.days || "") + (hr.time ? " " + esc(hr.time) : "") + "<br>";
  if (st.address) info += "العنوان: " + esc(st.address);
  document.getElementById("ctInfo").innerHTML = info;
  var tel = String(st.phone || "").replace(/\D/g, ""); if (tel.charAt(0) === "0") tel = "20" + tel.slice(1);
  document.getElementById("ctBtns").innerHTML = (tel.length >= 8 ? '<a class="btn btn-call" href="tel:+' + tel + '">اتصلي بنا</a>' : '')
    + '<a class="btn btn-wa" href="https://wa.me/' + waNum() + '?text=' + encodeURIComponent(buildMessage("")) + '" target="_blank" rel="noopener">واتساب</a>';
}
function loadProducts(){
  if (!/^https?:/.test(location.protocol)){ loadState = "error"; renderStore(); return; }
  loadState = "loading"; renderStore();
  fetch("products.json?v=" + Date.now(), { cache: "no-store" }).then(function(r){ if (!r.ok) throw new Error("http"); return r.json(); }).then(function(d){
    STORE_META = d.settings || {};
    if (STORE_META.whatsapp && /^\d{8,15}$/.test(String(STORE_META.whatsapp))){
      WHATSAPP_NUMBER = String(STORE_META.whatsapp); STORE_SETTINGS.whatsapp = WHATSAPP_NUMBER;
      document.querySelectorAll(".wa-link").forEach(function(a){ a.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(buildMessage("")); });
    }
    STORE_PRODUCTS = Array.isArray(d.products) ? d.products : [];
    loadState = "ok";
    rebuildProductsMap();
    Object.keys(cart).forEach(function(k){ if (!PRODUCTS[k]) delete cart[k]; }); fillZones(); renderStore(); renderCart(); renderInfo(); renderLD();
    openFromHash();
  }).catch(function(){ loadState = "error"; renderStore(); renderInfo(); });
}
/* ===== السلة ===== */
function fillZones(){
  var sel = document.getElementById("cZone"), zs = zones(), keep = sel.value;
  sel.innerHTML = '<option value="">اختاري منطقة الشحن</option>' + zs.map(function(z){ return '<option value="' + z.id + '">' + esc(z.name) + ' - ' + (z.fee === 0 ? 'شحن مجاني' : fmt(z.fee) + ' جنيه') + (z.time ? ' - ' + esc(z.time) : '') + '</option>'; }).join("");
  document.getElementById("zoneWrap").hidden = !delivery().deliver || !zs.length;
  var saved = ""; try { saved = (JSON.parse(localStorage.getItem("bedaya_cust") || "{}") || {}).z || ""; } catch(e){}
  var want = keep || saved;
  zs.forEach(function(z){ if (z.name === want || String(z.id) === want) sel.value = String(z.id); });
}
var cart = {};
try { var c0 = JSON.parse(localStorage.getItem("bedaya_cart") || "{}") || {};
  Object.keys(c0).forEach(function(k){ var q = parseInt(c0[k], 10); if (q > 0) cart[k] = Math.min(q, 20); }); } catch(e){ cart = {}; }
var cartBtn = document.getElementById("cartBtn"),
    cartCount = document.getElementById("cartCount"),
    cartSheet = document.getElementById("cartSheet"),
    cartOverlay = document.getElementById("cartOverlay"),
    cartItems = document.getElementById("cartItems"),
    cartTotal = document.getElementById("cartTotal"),
    cartCheckout = document.getElementById("cartCheckout"),
    detSheet = document.getElementById("detSheet"),
    toast = document.getElementById("toast"),
    toastTimer = null;
function showToast(msg){
  if (document.body.classList.contains("cart-open") || document.body.classList.contains("pp-open")){ toast.classList.remove("show"); clearTimeout(toastTimer); return; }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ toast.classList.remove("show"); }, 3200);
}
function cartIds(){
  return Object.keys(cart).filter(function(id){ return PRODUCTS[id] && !PRODUCTS[id].hidden && !PRODUCTS[id].out && cart[id] > 0; });
}
function cartTotals(){
  var total = 0, count = 0;
  cartIds().forEach(function(id){ total += cart[id] * PRODUCTS[id].price; count += cart[id]; });
  return { total: Math.round(total * 100) / 100, count: count };
}
function syncDelWrap(){
  var d = delivery(), wrap = document.getElementById("delWrap");
  wrap.hidden = !(d.deliver && d.pickup);
  var note = document.getElementById("delNote");
  if (note) note.textContent = d.pickup && !d.deliver ? "طريقة التسليم: استلام من المحل." : "";
  document.getElementById("zoneWrap").hidden = !delivery().deliver || !zones().length;
  if (wrap.hidden) return;
  if (!document.querySelector('input[name=cDel]:checked')) document.querySelector('input[name=cDel][value=deliver]').checked = true;
  document.getElementById("zoneWrap").hidden = !zones().length || curDel() === "pickup";
  document.getElementById("delPickupBox").classList.toggle("on", curDel() === "pickup");
  var note2 = document.getElementById("delNote"); if (note2) note2.textContent = "";
}
function renderCart(){
  var ids = cartIds(), t = cartTotals(), html = "";
  ids.forEach(function(id){
    var p = PRODUCTS[id], q = cart[id];
    html += '<div class="cart-item">' + (p.img ? '<img src="' + esc(p.img) + '" alt="">' : '')
         + '<div class="ci-info"><div class="ci-name">' + esc(p.name) + '</div>'
         + '<div class="ci-price">' + fmt(p.price) + ' جنيه</div>'
         + '<button class="ci-del" type="button" data-del="' + esc(id) + '">حذف</button></div>'
         + '<div class="qty"><button type="button" data-dec="' + esc(id) + '" aria-label="أقل">−</button>'
         + '<span>' + q + '</span>'
         + '<button type="button" data-inc="' + esc(id) + '" aria-label="أكتر">+</button></div></div>';
  });
  if (loadState === "loading" && Object.keys(cart).length) html = '<div class="cart-empty">جارٍ تحميل السلة...</div>';
  cartItems.innerHTML = ids.length || (loadState === "loading" && Object.keys(cart).length) ? html : '<div class="cart-empty">سلتك فارغة - اختاري منتجاتك من المتجر 🌸</div>';
  cartCount.textContent = t.count;
  cartCount.classList.toggle("zero", t.count === 0);
  var pc = document.getElementById("ppCartCount"); if (pc){ pc.textContent = t.count; pc.classList.toggle("zero", t.count === 0); }
  syncDelWrap();
  var zs = zones(), d0 = delivery(), isPick = d0.pickup && curDel() === "pickup", z = !isPick && zs.length ? curZone() : null, grand = t.total + (z ? z.fee : 0);
  var sl = document.getElementById("cartShip");
  if (!ids.length) sl.textContent = "";
  else if (isPick) sl.textContent = "استلام من المحل: مفيش شحن بيتضاف.";
  else if (d0.pickup && !d0.deliver) sl.textContent = "الطلب استلام من المحل.";
  else if (!d0.deliver) sl.textContent = "التوصيل غير متاح حالياً.";
  else if (!zs.length) sl.textContent = "الشحن: بيتحدد ويتأكد معاكى على واتساب (مش محسوب فى الإجمالي).";
  else if (!z) sl.textContent = "اختاري منطقة الشحن عشان يتحسب الشحن.";
  else sl.textContent = "المنتجات " + fmt(t.total) + " + الشحن " + (z.fee === 0 ? "مجاني" : fmt(z.fee) + " جنيه") + (z.time ? " · التوصيل: " + z.time : "");
  cartTotal.textContent = fmt(grand) + " جنيه";
  var sug = visible().filter(function(p){ return !p.out && ids.indexOf(p.id) < 0; }).slice(0, 2);
  document.getElementById("cartSuggest").innerHTML = (ids.length && sug.length) ? '<b>ممكن يعجبك كمان:</b><br>' + sug.map(function(p){ return '<button type="button" data-add="' + esc(p.id) + '">+ ' + esc(p.name) + ' (' + fmt(num(p.price)) + ' جنيه)</button>'; }).join("") : "";
  try { localStorage.setItem("bedaya_cart", JSON.stringify(cart)); } catch(e){}
}
function openCart(){ closeLb(); renderCart(); cartSheet.classList.add("open"); cartOverlay.classList.add("open"); document.body.classList.add("cart-open"); }
function closeCart(){ cartSheet.classList.remove("open"); document.body.classList.remove("cart-open"); if (!detSheet.classList.contains("open")) cartOverlay.classList.remove("open"); }
/* صفحة تفاصيل المنتج (صفحة كاملة) + عرض الصور المكبر */
var pp = document.getElementById("prodPage"), lb = document.getElementById("lightbox"), ppQty = 1, ppId = "", ppPushed = false, lbIdx = 0, lbImgs = [], lbZoom = 1, lbX = 0, lbY = 0;
function prodImages(p){
  var out = [], seen = {};
  [p.img].concat(Array.isArray(p.images) ? p.images : []).forEach(function(u){ if (typeof u === "string" && u && !seen[u]){ seen[u] = 1; out.push(u); } });
  return out;
}
function openDet(id){
  var p = visible().filter(function(x){ return x.id === id; })[0];
  if (!p) return;
  var imgs = prodImages(p), pct = discPct(p); ppQty = 1; ppId = id;
  var slides = imgs.map(function(u, i){ return '<div class="pp-slide"><img src="' + esc(u) + '" alt="' + esc(p.name) + (imgs.length > 1 ? ' ' + (i + 1) : '') + '" data-zoom="' + i + '"></div>'; }).join("");
  var dots = imgs.length > 1 ? '<div class="pp-dots" id="ppDots">' + imgs.map(function(u, i){ return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join("") + '</div>' : '';
  pp.innerHTML = '<div class="pp-bar"><button type="button" class="pp-back" data-pp="back">&rarr; رجوع للمتجر</button><button type="button" class="pp-cart" data-pp="cart" aria-label="سلة التسوق"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20.5 8H6"/></svg><span class="cart-count zero" id="ppCartCount">0</span></button></div>'
    + '<div class="pp-wrap"><div class="pp-gal">'
    + (imgs.length ? '<div class="pp-track" id="ppTrack" dir="ltr">' + slides + '</div>' + dots + (imgs.length > 1 ? '<div class="pp-count">' + imgs.length + ' صور · اسحبي للتنقل</div>' : '<div class="pp-count">اضغطي على الصورة للتكبير</div>') : '<div class="pp-noimg">لا توجد صورة لهذا المنتج بعد</div>')
    + '</div><div class="pp-info">' + (p.badge ? '<span class="badge pp-badge">' + esc(p.badge) + '</span>' : '')
    + '<h1>' + esc(p.name) + '</h1>'
    + '<div class="price-row pp-price"><div class="price">' + fmt(num(p.price)) + ' <small>جنيه</small>' + (pct ? ' <del class="old-price">' + esc(fmt(num(p.oldPrice))) + '</del><span class="disc">خصم ' + pct + '%</span>' : '') + '</div></div>'
    + (p.desc ? '<p class="pp-desc">' + esc(p.desc) + '</p>' : '')
    + (p.bullets && p.bullets.length ? '<ul class="pp-list">' + p.bullets.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '')
    + (p.out ? '<div class="out-stock pp-out">نفدت الكمية</div>' : '<div class="pp-buy"><div class="pp-qty"><button type="button" data-pp="dec" aria-label="أقل">−</button><b id="ppQ">1</b><button type="button" data-pp="inc" aria-label="أكثر">+</button></div><button type="button" class="add-cart pp-add" data-pp="add">أضيفي للسلة</button></div>')
    + '</div></div>';
  pp.hidden = false; pp.scrollTop = 0; document.body.classList.add("pp-open");
  var tr = document.getElementById("ppTrack");
  if (tr) tr.addEventListener("scroll", function(){ var i = Math.round(Math.abs(tr.scrollLeft) / (tr.clientWidth || 1)); var d = document.querySelectorAll("#ppDots i"); for (var k = 0; k < d.length; k++) d[k].className = k === i ? "on" : ""; }, { passive: true });
  renderCart();
  if (location.hash !== "#p=" + encodeURIComponent(id)) { try { history.pushState(null, "", "#p=" + encodeURIComponent(id)); ppPushed = true; } catch(e){} }
}
function hideDet(){ pp.hidden = true; pp.innerHTML = ""; document.body.classList.remove("pp-open"); closeLb(); }
function closeDet(){
  if (pp.hidden) return;
  if (ppPushed && /^#p=/.test(location.hash)) { ppPushed = false; try { history.back(); return; } catch(e){} }
  hideDet();
  if (/^#p=/.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search); } catch(e){} }
}
function openFromHash(){
  var m = /^#p=(.+)$/.exec(location.hash || "");
  if (m) { try { openDet(decodeURIComponent(m[1])); } catch(e){} }
}
function lbRender(){
  lb.querySelector("img").src = lbImgs[lbIdx] || "";
  lb.querySelector(".lb-n").textContent = lbImgs.length > 1 ? (lbIdx + 1) + " / " + lbImgs.length : "";
  lb.classList.toggle("single", lbImgs.length < 2);
  lbSetZoom(1, 0, 0);
}
function lbSetZoom(z, x, y){ lbZoom = z; lbX = x; lbY = y; var im = lb.querySelector("img"); im.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")"; lb.classList.toggle("zoomed", z > 1); }
function openLb(i){
  var p = PRODUCTS[ppId]; if (!p) return;
  lbImgs = prodImages(p); lbIdx = Math.max(0, Math.min(lbImgs.length - 1, i)); lb.hidden = false; lbRender();
}
function closeLb(){ if (lb) lb.hidden = true; }
function lbGo(d){ if (lbImgs.length < 2) return; lbIdx = (lbIdx + d + lbImgs.length) % lbImgs.length; lbRender(); }
(function(){
  var sx = 0, sy = 0, st = 0, mx = 0, panning = false, px = 0, py = 0, pinch = 0, pz = 1;
  function dist(t){ var a = t[0], b = t[1]; return Math.sqrt(Math.pow(a.clientX - b.clientX, 2) + Math.pow(a.clientY - b.clientY, 2)); }
  lb.addEventListener("touchstart", function(e){
    if (e.touches.length === 2){ pinch = dist(e.touches); pz = lbZoom; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); mx = 0; px = lbX; py = lbY; panning = lbZoom > 1;
  }, { passive: true });
  lb.addEventListener("touchmove", function(e){
    if (e.touches.length === 2 && pinch){ lbSetZoom(Math.max(1, Math.min(4, pz * dist(e.touches) / pinch)), lbX, lbY); e.preventDefault(); return; }
    var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy; mx = Math.max(mx, Math.abs(dx) + Math.abs(dy));
    if (panning){ lbSetZoom(lbZoom, px + dx, py + dy); e.preventDefault(); }
  }, { passive: false });
  lb.addEventListener("touchend", function(e){
    pinch = 0;
    if (e.changedTouches.length !== 1 || lbZoom > 1) { if (lbZoom <= 1.02) lbSetZoom(1, 0, 0); return; }
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50 && mx > 50) lbGo(dx < 0 ? 1 : -1);
  }, { passive: true });
  lb.addEventListener("click", function(e){
    var t = e.target;
    if (t.closest("[data-lb=close]")){ closeLb(); return; }
    if (t.closest("[data-lb=next]")){ lbGo(1); return; }
    if (t.closest("[data-lb=prev]")){ lbGo(-1); return; }
    if (t.tagName === "IMG" && mx < 10){ lbSetZoom(lbZoom > 1 ? 1 : 2.5, 0, 0); return; }
    if (t === lb || t.classList.contains("lb-stage")) closeLb();
  });
  document.addEventListener("keydown", function(e){
    if (!lb.hidden){ if (e.key === "Escape") closeLb(); else if (e.key === "ArrowRight") lbGo(1); else if (e.key === "ArrowLeft") lbGo(-1); return; }
    if (!pp.hidden && e.key === "Escape") closeDet();
  });
})();
pp.addEventListener("click", function(e){
  var z = e.target.closest("[data-zoom]"); if (z){ openLb(parseInt(z.getAttribute("data-zoom"), 10) || 0); return; }
  var t = e.target.closest("[data-pp]"); if (!t) return;
  var a = t.getAttribute("data-pp");
  if (a === "back") closeDet();
  else if (a === "cart") openCart();
  else if (a === "inc"){ ppQty = Math.min(20, ppQty + 1); document.getElementById("ppQ").textContent = ppQty; }
  else if (a === "dec"){ ppQty = Math.max(1, ppQty - 1); document.getElementById("ppQ").textContent = ppQty; }
  else if (a === "add"){ var p = PRODUCTS[ppId]; if (!p || p.out || p.hidden) return; cart[ppId] = Math.min(20, (cart[ppId] || 0) + ppQty); renderCart(); t.textContent = "اتضافت للسلة ✓"; clearTimeout(t._tm); t._tm = setTimeout(function(){ t.textContent = "أضيفي للسلة"; }, 1800); }
});
cartBtn.addEventListener("click", openCart);
cartOverlay.addEventListener("click", function(){ closeCart(); });
document.getElementById("cartClose").addEventListener("click", closeCart);
document.addEventListener("click", function(e){
  var t = e.target.closest("[data-add],[data-inc],[data-dec],[data-del],[data-det],#detClose,#retryLoad");
  if (!t) return;
  if (t.id === "detClose"){ closeDet(); return; }
  if (t.id === "retryLoad"){ loadProducts(); return; }
  if (t.dataset.det){ openDet(t.dataset.det); return; }
  var id;
  if (t.dataset.add){ id = t.dataset.add; if (!PRODUCTS[id] || PRODUCTS[id].out || PRODUCTS[id].hidden) return; cart[id] = Math.min(20, (cart[id] || 0) + 1); showToast("اتضافت للسلة ✓"); }
  if (t.dataset.inc){ id = t.dataset.inc; cart[id] = Math.min(20, (cart[id] || 0) + 1); }
  if (t.dataset.dec){ id = t.dataset.dec; cart[id] = Math.max(0, (cart[id] || 0) - 1); if (!cart[id]) delete cart[id]; }
  if (t.dataset.del){ delete cart[t.dataset.del]; }
  renderCart();
});
document.getElementById("cartClear").addEventListener("click", function(){
  if (Object.keys(cart).length && confirm("هل تريدين تفريغ السلة؟")){ cart = {}; renderCart(); }
});
document.getElementById("sQ").addEventListener("input", renderStore);
document.getElementById("sSort").addEventListener("change", renderStore);
document.querySelectorAll("input[name=cDel]").forEach(function(el){ el.addEventListener("change", function(){ ckErr.textContent = ""; syncDelWrap(); saveCust(); renderCart(); }); });
/* بيانات العميل (بتتحفظ على الجهاز بس) */
var cName = document.getElementById("cName"), cPhone = document.getElementById("cPhone"), cAddr = document.getElementById("cAddr"), ckErr = document.getElementById("ckErr");
try { var cu = JSON.parse(localStorage.getItem("bedaya_cust") || "{}") || {}; cName.value = cu.n || ""; cPhone.value = cu.p || ""; cAddr.value = cu.a || ""; } catch(e){}
[cName, cPhone, cAddr].forEach(function(el){ el.addEventListener("input", function(){
  ckErr.textContent = "";
  saveCust(); }); });
function saveCust(){ var z = curZone(); try { localStorage.setItem("bedaya_cust", JSON.stringify({ n: cName.value, p: cPhone.value, a: cAddr.value, z: z ? z.name : "" })); } catch(e){} }
document.getElementById("cZone").addEventListener("change", function(){ ckErr.textContent = ""; saveCust(); renderCart(); });
function normPhone(s){
  s = String(s).replace(/[\u0660-\u0669]/g, function(d){ return d.charCodeAt(0) - 0x0660; }).replace(/[\s\-().]/g, "");
  if (s.indexOf("+20") === 0) s = "0" + s.slice(3); else if (s.indexOf("0020") === 0) s = "0" + s.slice(4);
  return s;
}
var checking = false;
function checkout(e){
  e.preventDefault();
  if (checking) return;
  var ids = cartIds();
  if (!ids.length){ showToast("اختاري منتج الأول 🌸"); return; }
  var name = cName.value.trim(), ph = normPhone(cPhone.value), addr = cAddr.value.trim();
  if (name.length < 2){ ckErr.textContent = "اكتبي اسمك."; cName.focus(); return; }
  if (!/^\+?\d{10,15}$/.test(ph)){ ckErr.textContent = "رقم الموبايل غير صحيح. مثال: 01012345678"; cPhone.focus(); return; }
  if (addr.length < 8){ ckErr.textContent = "اكتبي العنوان بالتفصيل (المحافظة والمدينة والشارع)."; cAddr.focus(); return; }
  var d0 = delivery(), pickup = d0.pickup && (curDel() === "pickup" || !d0.deliver);
  if (d0.deliver && !pickup && zones().length && !curZone()){ ckErr.textContent = "اختاري منطقة الشحن."; document.getElementById("cZone").focus(); return; }
  /* نافذة واتساب بتتفتح دلوقتى (قبل التحقق) عشان المتصفح ما يمنعهاش */
  var w = window.open("", "_blank");
  checking = true; cartCheckout.style.opacity = ".6";
  function done(){ checking = false; cartCheckout.style.opacity = ""; }
  function fail(msg){ done(); try { if (w) w.close(); } catch(x){} ckErr.textContent = msg; }
  /* تحقق نهائى من الأسعار والشحن من الموقع قبل تأكيد الطلب */
  fetch("products.json?v=" + Date.now(), { cache: "no-store" }).then(function(r){ if (!r.ok) throw new Error("http"); return r.json(); }).then(function(d){
    var before = JSON.stringify(cartIds().map(function(id){ return [id, cart[id], PRODUCTS[id].price]; })) + JSON.stringify(zones()) + waNum() + (delivery().mode || "");
    STORE_META = d.settings || {}; STORE_PRODUCTS = Array.isArray(d.products) ? d.products : [];
    if (STORE_META.whatsapp && /^\d{8,15}$/.test(String(STORE_META.whatsapp))){ WHATSAPP_NUMBER = String(STORE_META.whatsapp); STORE_SETTINGS.whatsapp = WHATSAPP_NUMBER; }
    var zsel = curZone() ? curZone().name : "";
    rebuildProductsMap(); fillZones();
    zones().forEach(function(z){ if (z.name === zsel) document.getElementById("cZone").value = String(z.id); });
    var ids2 = cartIds();
    if (ids2.length !== ids.length || ids.some(function(id){ return ids2.indexOf(id) < 0; })){ renderStore(); renderCart(); renderInfo(); return fail("في منتج فى السلة بقى مش متاح. راجعي السلة وحاولي تاني."); }
    var after = JSON.stringify(ids2.map(function(id){ return [id, cart[id], PRODUCTS[id].price]; })) + JSON.stringify(zones()) + waNum() + (delivery().mode || "");
    renderStore(); renderCart(); renderInfo();
    if (before !== after) return fail("الأسعار أو الشحن اتحدثت. راجعي الإجمالي الجديد واضغطي إتمام الطلب تاني.");
    var zs = zones(), z = !pickup && zs.length ? curZone() : null;
    if (delivery().deliver && !pickup && zs.length && !z) return fail("منطقة الشحن اتغيرت. اختاري المنطقة تاني.");
    var t = cartTotals(), ship = z ? z.fee : 0, grand = Math.round((t.total + ship) * 100) / 100;
    var sum = 0; ids2.forEach(function(id){ sum += PRODUCTS[id].price * cart[id]; });
    if (!isFinite(grand) || grand <= 0 || Math.abs(Math.round(sum * 100) / 100 - t.total) > 0.001) return fail("فى مشكلة فى حساب الإجمالي. حدّثي الصفحة وحاولي تاني.");
    var lines = ["مرحباً كوافير بداية 🌸", "أرغب في طلب من المتجر:"];
    ids2.forEach(function(id){ var p = PRODUCTS[id]; lines.push("• " + p.name + " × " + cart[id] + " = " + fmt(p.price * cart[id]) + " ج"); });
    lines.push("إجمالي المنتجات: " + fmt(t.total) + " جنيه");
    if (pickup){
      lines.push("طريقة التسليم: استلام من المحل");
      lines.push("الإجمالي: " + fmt(grand) + " جنيه");
    } else if (z){
      lines.push("طريقة التسليم: توصيل", "الشحن (" + z.name + "): " + (z.fee === 0 ? "مجاني" : fmt(z.fee) + " جنيه") + (z.time ? " - مدة التوصيل: " + z.time : ""));
      lines.push("الإجمالي النهائي: " + fmt(grand) + " جنيه");
    } else {
      lines.push("طريقة التسليم: توصيل", "الإجمالي غير شامل الشحن، وهتأكدوا لى تكلفة الشحن");
    }
    lines.push("الدفع عند الاستلام", "الاسم: " + name, "رقم الموبايل: " + ph, "العنوان: " + (pickup ? "استلام من المحل" : addr));
    var url = "https://wa.me/" + waNum() + "?text=" + encodeURIComponent(lines.join("\n"));
    done();
    if (w) { try { w.location.href = url; } catch(x){ location.href = url; } } else { location.href = url; }
  }).catch(function(){ fail("مقدرتش أتأكد من الأسعار دلوقتى. تأكدي من الإنترنت وحاولي تاني."); });
}
cartCheckout.addEventListener("click", checkout);
window.addEventListener("hashchange", function(){ if (/^#p=/.test(location.hash)) openFromHash(); else if (!pp.hidden){ ppPushed = false; hideDet(); } });
renderStore();
renderCart();
loadProducts();
