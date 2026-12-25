(function(){
  if (window.__vkk3dModalInit) return;
  window.__vkk3dModalInit = true;

  var css = `
  .vkk3d-modal{position:fixed;inset:0;z-index:99999;display:none;align-items:stretch;justify-content:stretch;background:rgba(3,9,15,.86);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .vkk3d-modal.on{display:flex}
  .vkk3d-box{position:relative;margin:20px;width:100%;display:flex;flex-direction:column;background:#0b1118;border:1px solid rgba(45,212,191,.32);border-radius:18px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.6)}
  .vkk3d-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:#0d1720;border-bottom:1px solid rgba(45,212,191,.18);color:#e6f3f8;font:600 14px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif}
  .vkk3d-bar-left{display:flex;align-items:center;gap:10px;min-width:0}
  .vkk3d-dot{width:8px;height:8px;border-radius:50%;background:#2dd4bf;box-shadow:0 0 10px #2dd4bf;flex:none}
  .vkk3d-bar-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .vkk3d-bar-right{display:flex;align-items:center;gap:10px;flex:none}
  .vkk3d-open-tab{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:9px;border:1px solid rgba(45,212,191,.3);color:#9ef0e2;text-decoration:none;font-size:12.5px;font-weight:600}
  .vkk3d-open-tab:hover{background:rgba(45,212,191,.12)}
  .vkk3d-close{width:34px;height:34px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#fff;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
  .vkk3d-close:hover{background:rgba(255,255,255,.14)}
  .vkk3d-frame-wrap{flex:1;position:relative;background:#0b1118;min-height:0}
  .vkk3d-frame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
  .vkk3d-ghost{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 22px;border-radius:12px;border:1px solid rgba(45,212,191,.45);background:rgba(45,212,191,.1);color:#7ff5e3;font:600 15px/1.2 inherit;text-decoration:none;cursor:pointer;transition:background .2s}
  .vkk3d-ghost:hover{background:rgba(45,212,191,.2);color:#b5fff2}
  .vkk3d-card-btn{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:8px 12px;border-radius:9px;border:1px solid rgba(45,212,191,.35);background:rgba(45,212,191,.08);color:#5eead4;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer}
  .vkk3d-card-btn:hover{background:rgba(45,212,191,.18)}
  .vkk3d-sub-btn{display:inline-flex;align-items:center;gap:8px;margin:0 0 18px;padding:10px 16px;border-radius:11px;border:1px solid rgba(45,212,191,.4);background:rgba(45,212,191,.1);color:#5eead4;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer}
  .vkk3d-sub-btn:hover{background:rgba(45,212,191,.2)}
  @media (max-width: 640px){
    .vkk3d-box{margin:0;border-radius:0;border:0}
    .vkk3d-bar{padding:8px 10px;font-size:12.5px}
    .vkk3d-open-tab{padding:6px 9px;font-size:11.5px}
  }`;

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var modal = document.createElement('div');
  modal.className = 'vkk3d-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Интерактивная 3D-модель вентилятора ВКК 125');
  modal.innerHTML =
    '<div class="vkk3d-box">' +
      '<div class="vkk3d-bar">' +
        '<div class="vkk3d-bar-left"><span class="vkk3d-dot"></span><span class="vkk3d-bar-title">ВКК 125 — интерактивный 3D-разбор</span></div>' +
        '<div class="vkk3d-bar-right">' +
          '<a class="vkk3d-open-tab" href="vkk-3d/" target="_blank" rel="noopener">На весь экран ↗</a>' +
          '<button type="button" class="vkk3d-close" aria-label="Закрыть 3D-модель">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="vkk3d-frame-wrap"></div>' +
    '</div>';
  document.body.appendChild(modal);

  var wrap = modal.querySelector('.vkk3d-frame-wrap');
  var iframe = null;

  function open(){
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.className = 'vkk3d-frame';
      iframe.allow = 'fullscreen';
      iframe.title = 'ВКК 125 — интерактивная 3D-модель';
      wrap.appendChild(iframe);
    }
    iframe.src = 'vkk-3d/';
    modal.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    if (document.body) document.body.style.overflow = 'hidden';
  }

  function close(){
    modal.classList.remove('on');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (iframe) iframe.src = 'about:blank';
  }

  window.openVkk3d = open;

  modal.querySelector('.vkk3d-close').addEventListener('click', close);
  modal.addEventListener('click', function(e){ if (e.target === modal) close(); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && modal.classList.contains('on')) close();
  });
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-open-vkk3d]') : null;
    if (b) { e.preventDefault(); open(); }
  });
})();
