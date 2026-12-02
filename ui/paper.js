/* 測驗紙「一次一大題」：活動單、課程模擬測驗、GEPT／劍橋模式、文章閱讀測驗等，凡是有兩大題以上的測驗紙，
   改成一次只顯示一大題，上方多一列「上一大題／第 n 大題／下一大題」可以切換。
   只是把其他大題先收起來，題目、作答、計分、看答案全部照原本的程式運作；交卷後一樣可以切換各大題看對錯。
   交卷時若還有大題沒顯示，成績出來後會自動停在成績那一格。這支程式不新增、不修改任何學習紀錄。 */
(function () {
  var idx = 0, lastKey = '';
  var key = function () { return location.pathname + location.hash; };
  var secs = function (p) { return [].filter.call(p.children, function (c) { return c.classList && c.classList.contains('sec'); }); };
  function show(p, i, scroll) {
    var s = secs(p); if (!s.length) return;
    idx = Math.max(0, Math.min(s.length - 1, i));
    s.forEach(function (x, k) { x.classList.toggle('ppon', k === idx); });
    var n = p.querySelector(':scope > .ppnav'); if (!n) return;
    n.querySelector('.ppv').disabled = idx === 0;
    n.querySelector('.ppx').disabled = idx === s.length - 1;
    n.querySelector('.ppc').innerHTML = '<span class="zh">第 ' + (idx + 1) + ' / ' + s.length + ' 大題</span><span class="en">Part ' + (idx + 1) + ' / ' + s.length + '</span>';
    [].forEach.call(n.querySelectorAll('.ppd > i'), function (d, k) { d.classList.toggle('on', k === idx); });
    p.classList.toggle('pplast', idx === s.length - 1);
    if (scroll) { try { var sc = p.closest('#stage') || document.scrollingElement; if (p.closest('#stage')) sc.scrollTop = 0; else window.scrollTo(0, 0); } catch (e) {} }
  }
  function enhance(p) {
    var s = secs(p);
    if (s.length < 2) { p.classList.remove('pp1'); return; }
    if (p.querySelector(':scope > .ppnav')) return;
    if (key() !== lastKey) { lastKey = key(); idx = 0; }
    var n = document.createElement('div'); n.className = 'ppnav'; n.setAttribute('data-nosay', '1');
    n.innerHTML = '<button type="button" class="btn sec ppv"><span class="zh">◀ 上一大題</span><span class="en">◀ Prev part</span></button>' +
      '<span class="ppm"><b class="ppc"></b><span class="ppd">' + s.map(function () { return '<i></i>'; }).join('') + '</span></span>' +
      '<button type="button" class="btn ppx"><span class="zh">下一大題 ▶</span><span class="en">Next part ▶</span></button>';
    p.insertBefore(n, s[0]);
    n.querySelector('.ppv').onclick = function () { show(p, idx - 1, true); };
    n.querySelector('.ppx').onclick = function () { show(p, idx + 1, true); };
    [].forEach.call(n.querySelectorAll('.ppd > i'), function (d, k) { d.onclick = function () { show(p, k, true); }; });
    p.classList.add('pp1');
    show(p, idx, false);
  }
  var busy = false;
  function scan() {
    if (busy) return; busy = true;
    try { [].forEach.call(document.querySelectorAll('.paper'), enhance); } catch (e) {}
    busy = false;
  }
  function start() {
    scan();
    try { new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.addEventListener('hashchange', function () { setTimeout(scan, 0); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
