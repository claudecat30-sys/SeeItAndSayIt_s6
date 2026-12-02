/* 點讀學習（book1a）被別的頁面用浮層打開時：把「關閉」統一成左上角的返回鍵。
   原本浮層右上角有一顆「✕ 關閉」，會蓋在頂列的按鈕上，位置也和其他內頁（左上角返回）不一樣。
   做法：這一頁在浮層裡時，在首頁頂列最左邊放一顆和內頁相同的「←」；按下去請外層把浮層關掉（回到原本那一頁）。
   外層頁面有回應才會顯示這顆鍵；外層收到招呼後會把自己的「✕ 關閉」藏起來。不動任何學習紀錄。 */
(function () {
  if (window.parent === window) return;
  var ok = false, busy = false;
  function ensure() {
    if (busy) return; busy = true;
    try {
      var bar = document.querySelector('#app > .top > .bar'), mine = bar && bar.querySelector('.sis-ovback');
      var inner = bar && bar.querySelector('button[data-go="home"]');
      if (bar && ok && !inner && !mine) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ib sis-ovback'; b.textContent = '←';
        b.setAttribute('aria-label', 'Back'); b.setAttribute('data-nosay', '1');
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { window.parent.postMessage({ sis: 'ov-close' }, '*'); } catch (x) {} });
        bar.insertBefore(b, bar.firstChild);
      } else if (mine && inner) mine.remove();
    } catch (e) {}
    busy = false;
  }
  window.addEventListener('message', function (ev) { if (ev.source === window.parent && ev.data && ev.data.sis === 'ov-ok') { ok = true; ensure(); } });
  function start() {
    try { window.parent.postMessage({ sis: 'ov-hello' }, '*'); } catch (e) {}
    try { new MutationObserver(ensure).observe(document.getElementById('app') || document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
