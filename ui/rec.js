/* 學習紀錄頁加值：在原本的「名字／四個統計／上線紀錄／完成項目」之間，加上三張圖表卡
   1. 能力分析（雷達圖）：把完成項目依類型歸到六種能力，取各能力的平均分數
   2. 成長曲線（折線圖）：最近有練習的日子，每天的平均分數
   3. 每日上線分鐘（長條圖）：最近的上線紀錄
   只讀取頁面原本就有的學習紀錄（ST.rec、ST.log），不新增、不修改任何紀錄；原本的表格和按鈕都保留。
   沒有紀錄的能力／日子會明白寫「還沒有紀錄」，不會畫假資料。 */
(function () {
  var ZH = function () { try { return !!window.UIZH; } catch (e) { return true; } };
  var L = function (zh, en) { return ZH() ? zh : en; };
  /* 六種能力：依紀錄的代號開頭或名稱關鍵字歸類（先比對到的為準） */
  var ABIL = [
    { k: 'listen', zh: '聽力', en: 'Listening', id: /^(anw_)/, t: /聽力|看動畫|Listening/i },
    { k: 'speak', zh: '口說', en: 'Speaking', id: /^(an_|dub_|fr_|fv_|rd_)/, t: /配音|跟讀|朗讀|口說|Speaking/i },
    { k: 'read', zh: '閱讀', en: 'Reading', id: /^(pg_|pk_)/, t: /閱讀|讀寫|文章|頁作答|檢查答案|Reading/i },
    { k: 'write', zh: '書寫', en: 'Writing', id: /^(wr_|ehw_)/, t: /練寫|字母測驗|作業本|Writing/i },
    { k: 'vocab', zh: '單字句型', en: 'Words', id: /^(act_|gz_)/, t: /單字|句型|活動本|遊戲|活動單/i },
    { k: 'gram', zh: '文法測驗', en: 'Grammar', id: /^(pets_)/, t: /文法|小考|測驗|GEPT|劍橋|Quiz|Test/i }
  ];
  function abilOf(r) {
    var id = String(r.id || ''), t = String(r.t || ''), i;
    for (i = 0; i < ABIL.length; i++) if (ABIL[i].id.test(id)) return ABIL[i].k;
    for (i = 0; i < ABIL.length; i++) if (ABIL[i].t.test(t)) return ABIL[i].k;
    return null;
  }
  function pct(r) { var s = Number(r.s), m = Number(r.m) || 100; if (!isFinite(s)) return null; return Math.max(0, Math.min(100, Math.round(s / m * 100))); }
  function data(fake) {
    var st = fake || null; if (!st) try { st = ST; } catch (e) {} /* 頁面自己的學習紀錄物件 */
    if (!st) return null;
    var rec = (st.rec || []).filter(function (r) { return pct(r) !== null; });
    var ab = {}, byDay = {};
    ABIL.forEach(function (a) { ab[a.k] = { n: 0, sum: 0 }; });
    rec.forEach(function (r) {
      var k = abilOf(r), p = pct(r); if (k) { ab[k].n++; ab[k].sum += p; }
      if (r.d) { (byDay[r.d] = byDay[r.d] || { n: 0, sum: 0 }); byDay[r.d].n++; byDay[r.d].sum += p; }
    });
    var days = Object.keys(byDay).sort().slice(-10).map(function (d) { return { d: d, v: Math.round(byDay[d].sum / byDay[d].n), n: byDay[d].n }; });
    var log = st.log || {}, mins = Object.keys(log).sort().slice(-10).map(function (d) { return { d: d, v: Number(log[d].m) || 0 }; });
    return { abil: ABIL.map(function (a) { return { k: a.k, name: L(a.zh, a.en), n: ab[a.k].n, v: ab[a.k].n ? Math.round(ab[a.k].sum / ab[a.k].n) : null }; }), days: days, mins: mins, total: rec.length };
  }
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, at, txt) { var e = document.createElementNS(NS, tag), k; for (k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; }
  function md(d) { return String(d).slice(5).replace('-', '/'); }
  /* 共用的提示框 */
  var tip;
  function showTip(ev, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'recx-tip'; document.body.appendChild(tip); }
    tip.innerHTML = html; tip.style.display = 'block';
    var x = ev.clientX + 14, y = ev.clientY - 10, w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y + h > innerHeight - 8) y = innerHeight - h - 8; if (y < 8) y = 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }
  function hot(node, html) { node.addEventListener('pointermove', function (e) { showTip(e, html); }); node.addEventListener('pointerleave', hideTip); node.addEventListener('pointerdown', function (e) { showTip(e, html); }); }

  function put(box, svg) { var w = document.createElement('div'); w.className = 'recx-svg'; w.setAttribute('data-nosay', ''); w.appendChild(svg); box.insertBefore(w, box.firstChild); }
  /* —— 雷達圖 —— */
  function radar(box, ab) {
    var W = 320, H = 270, cx = 160, cy = 138, R = 92, n = ab.length, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': L('能力分析雷達圖', 'Ability radar chart') });
    function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    [25, 50, 75, 100].forEach(function (g) { svg.appendChild(el('polygon', { points: ab.map(function (_, i) { return pt(i, R * g / 100).join(','); }).join(' '), class: 'rx-grid' + (g === 100 ? ' rx-grid-o' : '') })); });
    ab.forEach(function (_, i) { var p = pt(i, R); svg.appendChild(el('line', { x1: cx, y1: cy, x2: p[0], y2: p[1], class: 'rx-grid' })); });
    svg.appendChild(el('text', { x: cx + 4, y: cy - R * .5 + 3, class: 'rx-tick' }, '50'));
    svg.appendChild(el('text', { x: cx + 4, y: cy - R + 3, class: 'rx-tick' }, '100'));
    var has = ab.some(function (a) { return a.v !== null; });
    if (has) svg.appendChild(el('polygon', { points: ab.map(function (a, i) { return pt(i, R * (a.v || 0) / 100).join(','); }).join(' '), class: 'rx-area' }));
    ab.forEach(function (a, i) {
      var lp = pt(i, R + 20), anc = Math.abs(lp[0] - cx) < 6 ? 'middle' : (lp[0] > cx ? 'start' : 'end');
      var t = el('text', { x: lp[0], y: lp[1] - 2, 'text-anchor': anc, class: 'rx-lab' }, a.name); svg.appendChild(t);
      svg.appendChild(el('text', { x: lp[0], y: lp[1] + 12, 'text-anchor': anc, class: 'rx-val' + (a.v === null ? ' rx-none' : '') }, a.v === null ? L('還沒有紀錄', 'No record yet') : a.v + L(' 分', ' pts')));
      if (a.v !== null) {
        var p = pt(i, R * a.v / 100); svg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 5, class: 'rx-dot' }));
        var h = el('circle', { cx: p[0], cy: p[1], r: 16, class: 'rx-hit' }); hot(h, '<b>' + a.name + '</b>' + L('平均 ', 'Average ') + a.v + L(' 分', ' pts') + '<br><span>' + L('共 ', '') + a.n + L(' 次練習', ' activities') + '</span>'); svg.appendChild(h);
      }
    });
    put(box, svg);
    if (!has) { var e = document.createElement('div'); e.className = 'recx-empty'; e.setAttribute('data-nosay', ''); e.textContent = L('完成練習之後，這裡會畫出各項能力的平均分數。', 'Finish some activities to see your ability scores here.'); box.appendChild(e); }
  }
  /* —— 折線圖／長條圖共用的座標 —— */
  function frame(svg, W, H, P, max, unit) {
    [0, .5, 1].forEach(function (f) {
      var y = P.t + (H - P.t - P.b) * (1 - f); svg.appendChild(el('line', { x1: P.l, y1: y, x2: W - P.r, y2: y, class: 'rx-grid' + (f === 0 ? ' rx-base' : '') }));
      svg.appendChild(el('text', { x: P.l - 6, y: y + 4, 'text-anchor': 'end', class: 'rx-tick' }, Math.round(max * f) + (f === 1 ? unit : '')));
    });
  }
  function line(box, days) {
    if (!days.length) { var e = document.createElement('div'); e.className = 'recx-empty big'; e.setAttribute('data-nosay', ''); e.textContent = L('還沒有完成項目。完成練習之後，這裡會畫出每天的平均分數。', 'No finished activities yet. Your daily average score will appear here.'); box.appendChild(e); return; }
    var W = 360, H = 250, P = { l: 38, r: 34, t: 22, b: 34 }, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': L('每天的平均分數折線圖', 'Daily average score line chart') });
    frame(svg, W, H, P, 100, L(' 分', ''));
    var iw = W - P.l - P.r, ih = H - P.t - P.b, n = days.length;
    function X(i) { return n === 1 ? P.l + iw / 2 : P.l + iw * i / (n - 1); } function Y(v) { return P.t + ih * (1 - v / 100); }
    if (n > 1) svg.appendChild(el('polyline', { points: days.map(function (d, i) { return X(i) + ',' + Y(d.v); }).join(' '), class: 'rx-line' }));
    var cross = el('line', { x1: 0, y1: P.t, x2: 0, y2: H - P.b, class: 'rx-cross' }); cross.style.display = 'none'; svg.appendChild(cross);
    days.forEach(function (d, i) {
      svg.appendChild(el('circle', { cx: X(i), cy: Y(d.v), r: 4.5, class: 'rx-pt' }));
      if (i === 0 || i === n - 1 || (n > 6 ? i % 3 === 0 && i < n - 2 : true)) svg.appendChild(el('text', { x: X(i), y: H - P.b + 16, 'text-anchor': 'middle', class: 'rx-tick' }, md(d.d)));
      var hit = el('rect', { x: X(i) - Math.max(10, iw / n / 2), y: P.t, width: Math.max(20, iw / n), height: ih, class: 'rx-hit' });
      hot(hit, '<b>' + d.d + '</b>' + L('平均 ', 'Average ') + d.v + L(' 分', ' pts') + '<br><span>' + L('完成 ', '') + d.n + L(' 項', ' done') + '</span>');
      hit.addEventListener('pointermove', function () { cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.style.display = ''; }); hit.addEventListener('pointerleave', function () { cross.style.display = 'none'; });
      svg.appendChild(hit);
    });
    var last = days[n - 1]; svg.appendChild(el('text', { x: Math.min(W - 4, X(n - 1) + 8), y: Y(last.v) - 9, 'text-anchor': 'end', class: 'rx-val' }, last.v + L(' 分', '')));
    put(box, svg);
  }
  function bars(box, mins) {
    if (!mins.length) { var e = document.createElement('div'); e.className = 'recx-empty big'; e.setAttribute('data-nosay', ''); e.textContent = L('還沒有上線紀錄。', 'No online record yet.'); box.appendChild(e); return; }
    var W = 360, H = 250, P = { l: 38, r: 14, t: 22, b: 34 }, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': L('每日上線分鐘長條圖', 'Minutes online per day bar chart') });
    var mx = Math.max.apply(null, mins.map(function (d) { return d.v; })), max = Math.max(10, Math.ceil(mx / 10) * 10);
    frame(svg, W, H, P, max, L(' 分', ' min'));
    var iw = W - P.l - P.r, ih = H - P.t - P.b, n = mins.length, slot = iw / n, bw = Math.min(26, slot - 6);
    mins.forEach(function (d, i) {
      var h = Math.max(d.v > 0 ? 3 : 0, ih * d.v / max), x = P.l + slot * i + (slot - bw) / 2, y = P.t + ih - h, r = Math.min(4, h);
      svg.appendChild(el('path', { d: 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'V' + (y + h) + 'z', class: 'rx-bar' }));
      if (i === 0 || i === n - 1 || (n > 6 ? i % 3 === 0 && i < n - 2 : true)) svg.appendChild(el('text', { x: x + bw / 2, y: H - P.b + 16, 'text-anchor': 'middle', class: 'rx-tick' }, md(d.d)));
      if (i === n - 1 || d.v === mx) svg.appendChild(el('text', { x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', class: 'rx-val' }, d.v));
      var hit = el('rect', { x: P.l + slot * i, y: P.t, width: slot, height: ih, class: 'rx-hit' }); hot(hit, '<b>' + d.d + '</b>' + L('上線 ', 'Online ') + d.v + L(' 分鐘', ' min')); svg.appendChild(hit);
    });
    put(box, svg);
  }
  function card(cls, icon, title, sub) {
    var c = document.createElement('section'); c.className = 'recx-card ' + cls;
    /* 標題列用 div（頁面的自動發音鍵不處理 header 標籤裡的文字）；標題＋說明是固定文字，有預錄語音 */
    c.innerHTML = '<div class="recx-hd"><i class="recx-ic ' + icon + '"></i><div class="recx-ttl"><b></b> <small></small></div></div><div class="recx-plot"></div>';
    c.querySelector('b').textContent = title; c.querySelector('small').textContent = sub; return c;
  }
  var PAGE = 1;   /* 目前在第幾頁（1 總覽、2 紀錄明細）；頁面重畫時維持同一頁 */
  function enhance(fake) {
    var app = document.getElementById('app'); if (!app || app.classList.contains('recx')) return;
    var send = document.getElementById('sall'), grid = app.querySelector(':scope > .grid'), tb = app.querySelectorAll(':scope > table.t');
    if (!send || !grid || tb.length < 2 || !document.getElementById('nm')) return;   /* 不是學習紀錄頁 */
    var d = data(fake); if (!d) return;
    app.classList.add('recx');
    var wrap = document.createElement('div'); wrap.className = 'recx-charts';
    var c1 = card('c-radar', 'i-radar', L('能力分析', 'Ability analysis'), L('各類練習的平均分數（滿分 100）', 'Average score by activity type (out of 100)'));
    var c2 = card('c-line', 'i-line', L('成長曲線', 'Growth curve'), L('最近的練習日，每天的平均分數', 'Daily average score on recent practice days'));
    var c3 = card('c-bar', 'i-bar', L('每日上線時間', 'Minutes online'), L('最近幾天，每天上線幾分鐘', 'Minutes online per day, recent days'));
    radar(c1.querySelector('.recx-plot'), d.abil); line(c2.querySelector('.recx-plot'), d.days); bars(c3.querySelector('.recx-plot'), d.mins);
    wrap.appendChild(c1); wrap.appendChild(c2); wrap.appendChild(c3);
    /* 「傳給老師」移到名字那一列的右邊，圖表緊接在統計卡下面 */
    var nameRow = document.getElementById('nm').closest('.row'), oldRow = send.closest('.row');
    if (nameRow && oldRow && nameRow !== oldRow) { nameRow.appendChild(send); if (!oldRow.children.length) oldRow.remove(); }
    grid.parentNode.insertBefore(wrap, grid.nextSibling);
    /* 兩張表放進並排的兩欄（表格本身不動） */
    var cols = document.createElement('div'); cols.className = 'recx-tables';
    [0, 1].forEach(function (i) { var t = tb[i], h = t.previousElementSibling, col = document.createElement('div'); col.className = 'recx-tcol'; app.insertBefore(cols, t); if (h && h.tagName === 'H3') col.appendChild(h); var sc = document.createElement('div'); sc.className = 'recx-scroll'; sc.appendChild(t); col.appendChild(sc); cols.appendChild(col); });
    app.insertBefore(cols, null);
    /* 分成兩頁：「總覽」（統計卡＋三張圖表）和「紀錄明細」（上線紀錄＋完成項目兩張表），用名字列上的兩顆鈕切換。
       兩張表原本擠在圖表下面只剩兩三列高，分頁後可以用整個畫面顯示。只是切換顯示，不動任何紀錄。 */
    var tabs = document.createElement('span'); tabs.className = 'recx-tabs'; tabs.setAttribute('data-nosay', '1');
    tabs.innerHTML = '<button type="button" class="recx-tab" data-p="1"></button><button type="button" class="recx-tab" data-p="2"></button>';
    tabs.children[0].textContent = L('📊 總覽', '📊 Overview'); tabs.children[1].textContent = L('📋 紀錄明細', '📋 Details');
    var setPage = function (p) { PAGE = p; app.classList.toggle('recx-p2', p === 2); [].forEach.call(tabs.children, function (b) { b.classList.toggle('on', Number(b.getAttribute('data-p')) === p); }); hideTip(); try { window.scrollTo(0, 0); } catch (e) {} };
    [].forEach.call(tabs.children, function (b) { b.onclick = function () { setPage(Number(b.getAttribute('data-p'))); }; });
    if (nameRow) nameRow.insertBefore(tabs, send && send.parentNode === nameRow ? send : null); else app.insertBefore(tabs, grid);
    setPage(PAGE);
  }
  function watch() {
    var app = document.getElementById('app'); if (!app) return;
    new MutationObserver(function () { hideTip(); if (!app.querySelector(':scope > .recx-charts')) { app.classList.remove('recx'); app.classList.remove('recx-p2'); enhance(); } }).observe(app, { childList: true });
    enhance();
  }
  /* 預覽用：傳入一份示範紀錄，只重畫三張圖表（不讀也不改真正的學習紀錄）。 */
  window.SIS_REC_PREVIEW = function (fake) {
    var app = document.getElementById('app'), old = app && app.querySelector(':scope > .recx-charts'); if (!old) return false;
    var d = data(fake), cs = old.querySelectorAll('.recx-plot'); [].forEach.call(cs, function (c) { c.innerHTML = ''; });
    radar(cs[0], d.abil); line(cs[1], d.days); bars(cs[2], d.mins); return true;
  };
  if (document.readyState !== 'loading') watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
