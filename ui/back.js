/* 返回鍵「從哪裡來就回哪裡」：
   頁面左上角的返回鍵，原本每一頁都寫死回到固定的上一層（例如字母動畫一律回「動畫專區」）。
   但有些頁面可以從別的地方跳過來（例如在讀本裡按「字母動畫」），這時按返回應該回到讀本那一頁，而不是動畫專區。
   做法：記下「這一頁是從哪一頁進來的」。按返回鍵時，如果來源是另一個單元（網址第一段不同），就回來源；
   同一單元裡的切換（例如動畫專區 → 某一部動畫、上一部／下一部）維持原本的回上一層。
   只改返回鍵要去哪一頁，不動任何內容和紀錄；記錄只放在這個分頁的暫存區，關掉就消失。 */
(function () {
  var KEY = 'sis_from:' + location.pathname, from = {}, skip = false, last = location.hash || '#home';
  try { from = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { from = {}; }
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(from)); } catch (e) {} };
  var unit = function (h) { return String(h || '').replace(/^#/, '').split('/')[0] || 'home'; };
  var depth = function (h) { return String(h || '').replace(/^#/, '').split('/').length; };
  window.addEventListener('hashchange', function () {
    var now = location.hash || '#home';
    if (skip) { skip = false; delete from[last]; }                 /* 這次是按返回鍵離開的：不算「從 last 進到 now」，並把 last 的來源清掉 */
    else if (unit(last) !== unit(now)) from[now] = last;           /* 從別的單元進來：記下來源 */
    else if (from[last] && depth(last) === depth(now)) from[now] = from[last]; /* 同一單元、同一層換一部（上一部／下一部）：沿用同一個來源 */
    else delete from[now];                                         /* 同一單元裡往下一層走（例如動畫專區 → 某一部）：照原本回上一層 */
    last = now; save();
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('#top > button[data-go]');
    if (!b || b !== document.querySelector('#top > button[data-go]')) return;   /* 只管頂列最左邊那顆返回鍵 */
    var now = location.hash || '#home', want = b.getAttribute('data-go') || '', src = from[now];
    skip = true;
    if (!src || src === want || src === now || unit(src) === unit(now)) return; /* 沒有另外的來源：照原本的回上一層 */
    ev.preventDefault(); ev.stopImmediatePropagation();
    location.hash = src;
  }, true);
})();

/* 浮層（.ov）裡開的點讀學習頁：它會自己在左上角放返回鍵（見 ovback.js）。
   收到它的招呼就把浮層右上角的「✕ 關閉」藏起來；它按返回時，替它按下原本的關閉鍵（關閉的動作完全沿用原本的程式）。 */
(function () {
  window.addEventListener('message', function (ev) {
    var d = ev.data; if (!d || (d.sis !== 'ov-hello' && d.sis !== 'ov-close')) return;
    var fr = [].filter.call(document.querySelectorAll('.ov > iframe'), function (f) { return f.contentWindow === ev.source; })[0];
    if (!fr) return; var ov = fr.parentNode, x = ov.querySelector(':scope > .x'); if (!x) return;
    if (d.sis === 'ov-hello') { ov.classList.add('sis-ovb'); try { ev.source.postMessage({ sis: 'ov-ok' }, '*'); } catch (e) {} }
    else x.click();
  });
})();

/* 影片專區：「待加入」的卡片由樣式隱藏（影片檔還沒放進來）。這裡補上樣式做不到的三件事：
   ・整組都沒有可播放的影片 → 那一組和它的標題一起收起來
   ・標題上的「（N 部）」改成實際看得到的數量
   ・整個分類都沒有可播放的影片 → 加記號，讓樣式顯示一句說明
   只改顯示，不動影片清單；影片檔放進去、卡片變成「可播放」後會自動恢復。 */
(function () {
  var busy = false, timer = 0;
  function run() {
    timer = 0; if (busy) return; busy = true;
    try {
      var grids = document.querySelectorAll('.vgrid'), any = 0, box = null;
      [].forEach.call(grids, function (g) {
        var n = g.querySelectorAll(':scope > .vc .st:not(.no)').length; any += n; box = g.parentNode;
        if (g.classList.contains('vz0') !== (n === 0)) g.classList.toggle('vz0', n === 0);
        var h = g.previousElementSibling;
        if (h && h.tagName === 'H3') {
          if (h.classList.contains('vz0') !== (n === 0)) h.classList.toggle('vz0', n === 0);
          var sm = h.querySelector('small');
          if (sm) { if (!sm.hasAttribute('data-vz0')) sm.setAttribute('data-vz0', sm.textContent); var t = sm.getAttribute('data-vz0').replace(/\d+/, String(n)); if (sm.textContent !== t) sm.textContent = t; }
        }
      });
      [].forEach.call(document.querySelectorAll('.vzall0'), function (b) { if (b !== box || any) b.classList.remove('vzall0'); });
      if (box && !any && !box.classList.contains('vzall0')) box.classList.add('vzall0');
    } catch (e) {}
    busy = false;
  }
  function kick() { if (!timer) timer = setTimeout(run, 60); }
  function start() {
    try { new MutationObserver(kick).observe(document.getElementById('app') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    window.addEventListener('hashchange', kick); kick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* 正式教案上課頁：從步驟選單點「大段」（例如課本活動）時，頁面原本會讓選單保持開著，方便接著挑小步驟。
   但有些大段的第一步會自動進入放大模式，放大模式下選單本身看不到，只剩選單的半透明遮罩蓋住整個畫面：
   畫面變灰，而且第一下點哪裡都只是把遮罩關掉。
   做法：進入放大模式時如果選單還開著，就替使用者按一下遮罩（遮罩原本的功能就是關選單），其他什麼都不動。 */
(function () {
  function fix() {
    try {
      var v = document.querySelector('.lp4.menu.full'), k = document.getElementById('rbk');
      if (v && k) k.click();
    } catch (e) {}
  }
  function later() { setTimeout(fix, 120); setTimeout(fix, 600); }
  window.addEventListener('hashchange', later);
  document.addEventListener('click', function (ev) { if (ev.target && ev.target.closest && ev.target.closest('.lp4 .rail')) later(); }, true);
})();

/* 手機直式的動畫配音（我來配音）：動畫釘在標題列下方（樣式在 skin.css 的 B17），
   每次換到另一句（進入配音頁、念完換下一句、點別句重錄、全部念完）時，把「要錄音的那一句」捲到動畫正下方，
   句子順序不變。只在換句那一刻對齊，之後使用者自己捲動不會被拉回來。
   清單最後幾句下面沒有內容可以往上推時，在清單底部補剛好夠用的空白。
   只在手機直式（直向且寬度不到 600）作用；不讀不寫任何紀錄，也不改頁面內容。 */
(function () {
  var mq = window.matchMedia ? window.matchMedia('(orientation:portrait) and (max-width:599px)') : null;
  if (!mq || !window.MutationObserver) return;
  var lastEl = null, lastKey = '', dubRaf = 0, holdRaf = 0, holdEnd = 0;
  /* 量出「要錄音的那一句剛好在動畫正下方」時頁面該捲到哪裡；清單下面不夠長就補空白 */
  function measure(d) {
    var adl = d.querySelector(':scope > .adl'), adr = d.querySelector(':scope > .adr'); if (!adl || !adr) return null;
    var t = adr.querySelector(':scope > .ads.on') || adr.querySelector(':scope > .adfin'); if (!t) return null;
    var top = document.getElementById('top'), th = top ? top.offsetHeight : 0;
    if (document.documentElement.style.getPropertyValue('--sis-dubtop') !== th + 'px') document.documentElement.style.setProperty('--sis-dubtop', th + 'px');
    /* 動畫區釘住時，它的下緣在「標題列高度 − 自己上方的留白 ＋ 自己的高度」；要錄音的那句的上緣對到這裡 */
    var want = Math.max(0, Math.round(t.getBoundingClientRect().top + window.pageYOffset - (th - (parseFloat(getComputedStyle(adl).paddingTop) || 0) + adl.offsetHeight)));
    var pad = parseFloat(adr.style.paddingBottom) || 0;
    var need = Math.max(0, Math.ceil(want - (document.documentElement.scrollHeight - pad - window.innerHeight)));
    if (need !== pad) adr.style.paddingBottom = need ? need + 'px' : '';
    return { want: want, key: location.hash + '|' + [].indexOf.call(adr.children, t) + '|' + (t.classList.contains('adfin') ? 'f' : 's') };
  }
  /* 換句後的 3 秒內版面還在變（補上朗讀鈕、按鈕列換行、頁面自己捲回頂端），這段時間持續對齊；
     使用者一碰畫面（觸控、滾輪、按鍵）就立刻停止，不和使用者搶捲動 */
  function hold() {
    holdRaf = 0;
    var d = lastEl; if (!d || !d.isConnected || !mq.matches || Date.now() > holdEnd) return;
    var m = measure(d); if (m && Math.abs(window.pageYOffset - m.want) > 1) window.scrollTo(0, m.want);
    holdRaf = setTimeout(hold, 40);
  }
  function stopHold() { holdEnd = 0; }
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, stopHold, { passive: true, capture: true }); });
  function dubRun() {
    dubRaf = 0;
    var d = document.querySelector('.adub');
    if (!d) { lastEl = null; lastKey = ''; holdEnd = 0; return; }
    if (d === lastEl) return;
    if (!mq.matches || d.classList.contains('anfull')) return;
    var m = measure(d); if (!m) return;
    lastEl = d;
    if (m.key !== lastKey) { lastKey = m.key; holdEnd = Date.now() + 3000; if (!holdRaf) holdRaf = setTimeout(hold, 0); }
  }
  /* 用計時器而不是畫面更新的時機：頁面在背景或被遮住時畫面不更新，計時器仍然會跑 */
  function dubKick() { if (!dubRaf) dubRaf = setTimeout(dubRun, 30); }
  /* 另外每 0.7 秒看一次（只比對配音頁有沒有換過，很輕）：補上載入當下尺寸還沒定、沒被上面偵測到的情況 */
  function dubStart() { new MutationObserver(dubKick).observe(document.body, { childList: true, subtree: true }); setInterval(dubKick, 700); dubKick(); }
  var re = function () { lastEl = null; dubKick(); };
  if (mq.addEventListener) mq.addEventListener('change', re); else if (mq.addListener) mq.addListener(re);
  /* 畫面尺寸或方向在載入後才定下來的情況（轉向、瀏覽器列收合）：重新判斷一次 */
  window.addEventListener('resize', re); window.addEventListener('orientationchange', re); window.addEventListener('load', re);
  if (document.body) dubStart(); else document.addEventListener('DOMContentLoaded', dubStart);
})();
