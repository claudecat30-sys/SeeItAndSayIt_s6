/* 六本書入口頁的小程式：
   1. 全螢幕不中斷：點書本一律不換頁，改把那一級開在同一個畫面裡的框架中（瀏覽器換頁一定會退出全螢幕，不換頁就不會）。
      框架裡的頁面按全螢幕鈕，會通知這裡切換；從各級入口頁按返回，會關掉框架回到這一頁。重新整理會回到剛才開著的那一頁。
   2. 全螢幕時右上角的「關閉」鈕：先確認，再離開全螢幕、登出，並嘗試關閉視窗（瀏覽器不允許時回到登入畫面）。 */
(function () {
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  /* 這一頁如果是被開在框架裡（從各級頁面按返回走到這裡）：通知外層關掉框架，自己不顯示 */
  try { if (window.top !== window && /sis_shell/.test(String(window.name))) { document.documentElement.style.visibility = 'hidden'; parent.postMessage({ sis: 'home' }, '*'); return; } } catch (e) {}
  var frame = null;
  function post(m) { try { if (frame && frame.contentWindow) frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
  function sync() { document.documentElement.classList.toggle('sis-fs', isFs()); post({ sis: 'fs-state', on: isFs() }); }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { document.addEventListener(ev, sync); });
  /* 使用者自己離開全螢幕（按 Esc 或全螢幕鈕）：記住「不要全螢幕」，之後點東西不會又自動跳回全螢幕；再按一次全螢幕鈕才會恢復。
     外層現在不換頁，所以這裡收到的「離開全螢幕」一定是使用者自己做的，不是換頁造成的。 */
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { document.addEventListener(ev, function () { if (!isFs()) { try { localStorage.setItem('dino_nofs', '1'); } catch (x) {} } }); });
  var KEY = 'sis_shell_url';
  function closeShell() { if (frame) { frame.remove(); frame = null; } document.documentElement.classList.remove('sis-shell'); try { sessionStorage.removeItem(KEY); } catch (e) {} }
  /* 框架裡的頁面會回報自己的網址（file:// 開啟時外層讀不到框架的網址，所以用訊息）；記下來，重新整理時才能回到同一頁 */
  function remember(href) { try { var x = new URL(href, location.href); x.searchParams.delete('sis'); x.searchParams.delete('ui'); var base = new URL('.', location.href).href; if (x.href.indexOf(base) !== 0 || !/\.html?$/i.test(x.pathname)) return; sessionStorage.setItem(KEY, x.href); } catch (e) {} }
  function openShell(href) {
    closeShell();
    var u = href; try { var x = new URL(href, location.href); if (window.SIS_TOK) x.searchParams.set('sis', window.SIS_TOK()); var ui = window.SIS_UI ? window.SIS_UI() : ''; if (ui) x.searchParams.set('ui', ui); u = x.href; } catch (e) {}
    var f = document.createElement('iframe'); f.id = 'sisShell'; f.name = 'sis_shell'; f.setAttribute('allowfullscreen', '');
    f.setAttribute('allow', 'fullscreen; microphone; camera; autoplay; web-share; clipboard-write');
    /* 先在背後載入，載好才顯示：這段時間畫面上還是六本書的入口頁，不會先閃一個空白畫面 */
    f.style.opacity = '0'; f.style.pointerEvents = 'none';
    f.src = u; document.body.appendChild(f); frame = f;
    var shown = false, show = function () { if (shown || frame !== f) return; shown = true; f.style.opacity = ''; f.style.pointerEvents = ''; document.documentElement.classList.add('sis-shell'); };
    f.addEventListener('load', function () { post({ sis: 'fs-state', on: isFs() }); setTimeout(show, 60); });
    setTimeout(show, 4000);
  }
  window.addEventListener('message', function (ev) {
    var m = ev.data; if (!m || !m.sis || !frame || ev.source !== frame.contentWindow) return;
    if (m.sis === 'fs-toggle') { if (window.__fsTog) window.__fsTog(); }
    else if (m.sis === 'fs-query') post({ sis: 'fs-state', on: isFs() });
    else if (m.sis === 'home') closeShell();
    else if (m.sis === 'loc' && typeof m.href === 'string') remember(m.href);
  });
  function ready(f) { if (document.readyState !== 'loading') f(); else document.addEventListener('DOMContentLoaded', f); }
  ready(function () {
    var grid = document.querySelector('body > .g'); if (!grid) return;
    /* 標題下方的版本列：只放「老師完整版」字樣，置中、貼近標題緞帶（使用者 12/3 最後指定：字樣在標題下方，語言切換在右上角全螢幕鈕旁）。
       介面語言切換放在右上角、全螢幕切換鈕的左邊（.sis-lg，直接掛在 body 底下，位置固定，不佔版面也不蓋到別的東西）；
       和各級封面右上角的切換是同一個設定，選了之後各級頁面都跟著換。畫面窄時按鈕只顯示短字（EN／中文）。 */
    var zh = false; try { zh = localStorage.getItem('dino_ui') === 'zh'; } catch (e2) {}
    if (!grid.querySelector('.sis-ver')) {
      var v = document.createElement('div'); v.className = 'sis-ver' + (zh ? ' zh' : '');
      v.innerHTML = '<span class="tag">' + (zh ? '老師完整版' : 'Teacher Full Version') + '</span>';
      grid.insertBefore(v, grid.firstChild);
    }
    if (!document.querySelector('body > .sis-lg')) {
      var lg = document.createElement('div'); lg.className = 'sis-lg'; lg.setAttribute('data-nosay', '1');
      lg.innerHTML = '<button type="button" data-m="en" title="English 介面" aria-label="English 介面"' + (zh ? '' : ' class="on"') + '><span class="l">English 介面</span><span class="s">EN</span></button><button type="button" data-m="zh" title="中文介面" aria-label="中文介面"' + (zh ? ' class="on"' : '') + '><span class="l">中文介面</span><span class="s">中文</span></button>';
      [].forEach.call(lg.querySelectorAll('button'), function (b) { b.onclick = function () { if (b.classList.contains('on')) return; try { localStorage.setItem('dino_ui', b.dataset.m); } catch (e3) {} location.reload(); }; });
      document.body.appendChild(lg);
    }
    /* 重新整理（或上一頁／下一頁回到這裡）：如果剛才正開著某一級，直接回到那一頁，不用重新從六本書點進去 */
    try {
      var nt = ''; try { nt = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e1) {}
      var saved = sessionStorage.getItem(KEY);
      if (saved && (nt === 'reload' || nt === 'back_forward')) { var tries = 0, t = setInterval(function () { if (window.SIS_TOK) { clearInterval(t); if (!frame) openShell(saved); } else if (++tries > 40) clearInterval(t); }, 50); }
      else if (saved) sessionStorage.removeItem(KEY);
    } catch (e0) {}
    /* 點書本：不論當時是不是全螢幕，一律開在框架裡。外層永遠不換頁，之後進了全螢幕就不會再被瀏覽器退出 */
    [].forEach.call(grid.querySelectorAll('a[href]'), function (a) {
      a.addEventListener('click', function (e) { if (!window.SIS_TOK) return; e.preventDefault(); openShell(a.getAttribute('href')); });
    });
    if (document.getElementById('sisClose')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'sisClose'; b.title = '關閉'; b.setAttribute('aria-label', '關閉'); b.textContent = '✕';
    document.body.appendChild(b); sync();
    b.onclick = function () {
      var d = document.createElement('div'); d.className = 'sis-pop';
      d.innerHTML = '<div class="bx"><h3>要關閉嗎？</h3><div>會離開全螢幕並登出，下次要重新登入。</div><div class="row"><button type="button" class="gray" data-k="0">取消</button><button type="button" data-k="1">關閉</button></div></div>';
      d.addEventListener('click', function (e) {
        var k = e.target.closest ? e.target.closest('[data-k]') : null; if (!k && e.target !== d) return; d.remove(); if (!k || k.dataset.k !== '1') return;
        try { localStorage.setItem('dino_nofs', '1'); } catch (x) {}
        try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (x) {}
        try { sessionStorage.removeItem('sis_auth'); localStorage.removeItem('sis_auth'); window.name = String(window.name).replace(/\s*sis_auth_ok/g, ''); } catch (x) {}
        try { window.close(); } catch (x) {}
        setTimeout(function () { location.replace(location.pathname); }, 250);
      });
      document.body.appendChild(d);
    };
  });
})();
