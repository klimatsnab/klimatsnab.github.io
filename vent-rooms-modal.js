(function () {
  if (window.__ventRoomsModalInit) return;
  window.__ventRoomsModalInit = true;

  var css = `
  .vr3d-modal{position:fixed;inset:0;z-index:99998;display:none;align-items:stretch;justify-content:stretch;background:rgba(3,9,15,.88);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .vr3d-modal.on{display:flex}
  .vr3d-box{position:relative;margin:14px;width:100%;display:flex;flex-direction:column;background:#0b1118;border:1px solid rgba(45,212,191,.32);border-radius:18px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.6)}
  .vr3d-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0d1720;border-bottom:1px solid rgba(45,212,191,.18);color:#e6f3f8;font:600 14px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;flex:none}
  .vr3d-left{display:flex;align-items:center;gap:10px;min-width:0}
  .vr3d-dot{width:8px;height:8px;border-radius:50%;background:#2dd4bf;box-shadow:0 0 10px #2dd4bf;flex:none}
  .vr3d-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .vr3d-right{display:flex;align-items:center;gap:8px;flex:none}
  .vr3d-open-tab{display:inline-flex;align-items:center;padding:7px 11px;border-radius:9px;border:1px solid rgba(45,212,191,.3);color:#9ef0e2;text-decoration:none;font-size:12.5px;font-weight:600;white-space:nowrap}
  .vr3d-open-tab:hover{background:rgba(45,212,191,.12)}
  .vr3d-close{width:34px;height:34px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#e6f3f8;font-size:20px;line-height:1;cursor:pointer}
  .vr3d-close:hover{background:rgba(255,255,255,.12)}
  .vr3d-body{position:relative;flex:1 1 auto;min-height:0;background:#08121a}
  .vr3d-frame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
  .vr3d-thumbs{display:flex;gap:8px;margin-top:10px}
  .vr3d-thumb{flex:1;padding:0;border:2px solid rgba(255,255,255,.1);border-radius:9px;overflow:hidden;cursor:pointer;background:#0d1b24;opacity:.75;transition:opacity .15s,border-color .15s}
  .vr3d-thumb.on,.vr3d-thumb:hover{opacity:1;border-color:rgba(45,212,191,.6)}
  .vr3d-thumb img{display:block;width:100%;height:auto}
  @media(max-width:700px){.vr3d-box{margin:0;border-radius:0;border-left:0;border-right:0}.vr3d-bar{font-size:12.5px;padding:8px 10px}.vr3d-open-tab{font-size:11.5px;padding:6px 8px}}
  `;
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var modal = document.createElement('div');
  modal.className = 'vr3d-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Интерактивная 3D-прогулка по помещениям с вентиляцией');
  modal.innerHTML =
    '<div class="vr3d-box">' +
      '<div class="vr3d-bar">' +
        '<div class="vr3d-left"><span class="vr3d-dot"></span><span class="vr3d-title">3D-прогулка: помещения и вентиляция</span></div>' +
        '<div class="vr3d-right">' +
          '<a class="vr3d-open-tab" href="vent-rooms-3d/" target="_blank" rel="noopener">Отдельная вкладка ↗</a>' +
          '<button type="button" class="vr3d-close" aria-label="Закрыть">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="vr3d-body"><iframe class="vr3d-frame" title="3D-прогулка по помещениям" allow="pointer-lock; fullscreen" allowfullscreen></iframe></div>' +
    '</div>';
  document.body.appendChild(modal);

  var frame = modal.querySelector('.vr3d-frame');
  var prevOverflow = '';

  function openModal() {
    if (!modal.classList.contains('on')) {
      prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      frame.src = 'vent-rooms-3d/?embed=1&v=3';
      modal.classList.add('on');
    }
  }
  function closeModal() {
    if (modal.classList.contains('on')) {
      modal.classList.remove('on');
      document.documentElement.style.overflow = prevOverflow;
      setTimeout(function () { frame.src = 'about:blank'; }, 50);
    }
  }

  modal.querySelector('.vr3d-close').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('on')) closeModal();
  });

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-open-ventrooms]') : null;
    if (t) {
      e.preventDefault();
      openModal();
      return;
    }
    var th = e.target && e.target.closest ? e.target.closest('.vr3d-thumb[data-vrp-src]') : null;
    if (th) {
      e.preventDefault();
      var main = document.getElementById('vr3d-main-img');
      if (main) {
        main.src = th.getAttribute('data-vrp-src');
        main.alt = th.getAttribute('data-alt') || main.alt;
      }
      var all = document.querySelectorAll('.vr3d-thumb');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
      th.classList.add('on');
    }
  });
})();
