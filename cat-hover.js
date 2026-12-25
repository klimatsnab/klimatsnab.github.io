(function(){
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var HREF_MAP = {"klapany-ognezaderzhivayushchie.html": "klap", "klapany-dymoudaleniya.html": "klap", "kanalnaya-gruppa.html": "kan"};
  // 11 approved loops, matched by exact subcategory name (pcat) first. No kond (rejected) on split/VRF/chillers.
  var KW_RULES = [
    ["канальные вентиляторы", "vent"], ["канальный вентилятор", "vent"], ["вентилятор канальный", "vent"],
    ["осевые вентиляторы", "axial"], ["вентиляторы осевые", "axial"], ["осевой вентилятор", "axial"], ["вентилятор осевой", "axial"],
    ["радиальные вентиляторы", "radial"], ["вентиляторы радиальные", "radial"], ["радиальный вентилятор", "radial"], ["вентилятор радиальный", "radial"],
    ["крышные вентиляторы", "roof"], ["вентиляторы крышные", "roof"], ["крышный вентилятор", "roof"], ["вентилятор крышный", "roof"],
    ["вентиляторы дымоудаления", "smoke"], ["вентиляторы подпора воздуха", "smoke"], ["вентилятор дымоудаления", "smoke"], ["вентилятор подпора", "smoke"],
    ["огнезадерживающие", "klap"], ["клапаны дымоудаления", "klap"], ["клапаны противопожарные", "klap"], ["обратные клапаны", "klap"], ["дроссельные", "klap"], ["клапан", "klap"],
    ["калорифер", "kan"],
    ["приточно-вытяжные установки", "ahu"], ["компактные приточные установки", "ahu"], ["приточные установки", "ahu"], ["приточная установка", "ahu"], ["центральные кондиционеры", "ahu"],
    ["шумоглушители", "shum"], ["шумоглушитель", "shum"],
    ["фильтры", "filtr"], ["фильтр", "filtr"],
    ["решётки", "grille"], ["решетки", "grille"], ["решётка", "grille"], ["решетка", "grille"]
  ];
  var TITLES = {"vent": "Канальный вентилятор — сборка", "axial": "Осевой вентилятор — сборка", "radial": "Радиальный вентилятор (улитка) — сборка", "roof": "Крышный вентилятор — сборка", "smoke": "Вентилятор дымоудаления / подпора — сборка", "kan": "Водяной калорифер — сборка", "ahu": "Приточная установка — сборка", "grille": "Вентиляционная решётка — сборка", "klap": "Клапан с приводом — сборка", "shum": "Шумоглушитель — сборка", "filtr": "Вентиляционный фильтр — сборка"};
  var BASE = 'video/cat-anim/';

  var style = document.createElement('style');
  style.textContent = [
    '.im{position:relative}',
    '.cat-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#ffffff;opacity:0;transition:opacity .32s ease;pointer-events:none;z-index:2;border-radius:inherit}',
    '.cat-vid-on .cat-vid{opacity:1}',
    '.pim{position:relative}',
    '.pim .cat-vid{z-index:2}',
    '.pbadge{z-index:3}',
    '.vh-fine .vh-play{display:none!important}',
    '.vh-play.playing{color:#0b1a26;background:#37c3ff}',
    '.vh-play{position:absolute;right:8px;bottom:8px;z-index:4;width:34px;height:34px;border-radius:50%;border:0;background:rgba(5,15,23,.78);color:#37c3ff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);transition:transform .2s,background .2s;padding:0}',
    '.vh-play:hover{background:rgba(5,15,23,.92);transform:scale(1.06)}',
    '.vh-play svg{width:16px;height:16px;margin-left:2px;fill:currentColor}',
    '.vh-pop{position:fixed;z-index:9999;width:286px;background:#ffffff;border:1px solid #d7e3ec;border-radius:16px;box-shadow:0 18px 46px rgba(3,10,18,.38),0 2px 8px rgba(3,10,18,.12);overflow:hidden;pointer-events:none;opacity:0;transform:translateY(6px) scale(.98);transition:opacity .22s ease,transform .22s ease}',
    '.vh-pop.on{opacity:1;transform:translateY(0) scale(1)}',
    '.vh-pop video{display:block;width:100%;height:214px;object-fit:contain;background:#fff}',
    '.vh-pop .vp-cap{font:600 11.5px/1.3 system-ui,sans-serif;color:#0e1d2b;padding:9px 12px;background:#f4f8fb;border-top:1px solid #e6eef4;letter-spacing:.02em}',
    '.vh-pop .vp-tag{font:700 9.5px/1 system-ui,sans-serif;color:#0b7fa8;text-transform:uppercase;letter-spacing:.1em;padding:8px 12px 0;display:block;background:#fff}'
  ].join('');
  document.head.appendChild(style);

  var isFinePointer = !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (isFinePointer) document.documentElement.classList.add('vh-fine');

  function matchByName(txt){
    if (!txt) return null;
    var t = txt.toLowerCase();
    if (t.indexOf('смесительн') >= 0 || t.indexOf('узлы для') >= 0 || t.indexOf('узел регулирования') >= 0) return null;
    for (var i = 0; i < KW_RULES.length; i++) {
      if (t.indexOf(KW_RULES[i][0].toLowerCase()) >= 0) return KW_RULES[i][1];
    }
    return null;
  }

  function makeVideo(container, key){
    var v = document.createElement('video');
    v.className = 'cat-vid';
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.setAttribute('muted', ''); v.preload = 'none';
    v.src = BASE + key + '.mp4';
    container.appendChild(v);
    return v;
  }

  var PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>';

  // 1) Cards with .im (index / catalog / catalog-new .im.cat-photo) and .pim .pim? handle both
  function initPhotoCard(card, holder, key){
    if (!key || card.dataset.vhInit) return;
    card.dataset.vhInit = '1';
    var v = makeVideo(holder, key);
    var timer = null;

    function start(){
      clearTimeout(timer);
      holder.classList.add('cat-vid-on');
      try { v.currentTime = 0; } catch(e) {}
      v.play().catch(function(){});
    }
    function stop(){
      clearTimeout(timer);
      holder.classList.remove('cat-vid-on');
      timer = setTimeout(function(){ try { v.pause(); } catch(e){} }, 340);
    }

    if (isFinePointer) {
      card.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse') start(); });
      card.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse') stop(); });
    }
    // play button (especially useful on touch devices, also handy on desktop)
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vh-play'; btn.setAttribute('aria-label', 'Показать анимацию сборки');
    btn.innerHTML = PLAY_SVG;
    var playingByBtn = false;
    btn.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      if (playingByBtn) { playingByBtn = false; btn.classList.remove('playing'); btn.innerHTML = PLAY_SVG; stop(); }
      else { playingByBtn = true; btn.classList.add('playing'); btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'; start(); }
    });
    holder.appendChild(btn);
  }

  document.querySelectorAll('a.card').forEach(function(a){
    var holder = a.querySelector('.im');
    if (!holder) return;
    var href = (a.getAttribute('href') || '').split('#')[0];
    initPhotoCard(a, holder, HREF_MAP[href]);
  });

  function bindPcars(){
    document.querySelectorAll('.pcard').forEach(function(c){
      var holder = c.querySelector('.pim');
      if (!holder) return;
      var catEl = c.querySelector('.pcat');
      var titleEl = c.querySelector('.ptitle');
      var key = matchByName(catEl ? catEl.textContent : '') || matchByName(titleEl ? titleEl.textContent : '');
      initPhotoCard(c, holder, key);
    });
  }
  bindPcars();
  if (window.MutationObserver) {
    var mo = new MutationObserver(function(){ bindPcars(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  // 2) Subcategory text links (.tr-sub) on catalog-new: floating preview popover on desktop
  if (isFinePointer) {
    var pop = document.createElement('div');
    pop.className = 'vh-pop';
    pop.innerHTML = '<span class="vp-tag">Живая сборка узла</span><video muted loop playsinline preload="none"></video><div class="vp-cap"></div>';
    document.body.appendChild(pop);
    var pv = pop.querySelector('video');
    var cap = pop.querySelector('.vp-cap');
    var curKey = null, hideTimer = null, mx = 0, my = 0;

    function positionPop(){
      var w = 286, h = 258;
      var x = mx + 24, y = my + 18;
      if (x + w > window.innerWidth - 12) x = mx - w - 20;
      if (x < 8) x = 8;
      if (y + h > window.innerHeight - 12) y = window.innerHeight - h - 12;
      if (y < 8) y = 8;
      pop.style.left = x + 'px';
      pop.style.top = y + 'px';
    }

    function findLink(node){
      if (!node || !node.closest) return null;
      return node.closest('a.tr-sub, a.tr-chead');
    }
    document.addEventListener('pointerover', function(e){
      if (e.pointerType !== 'mouse') return;
      var link = findLink(e.target);
      if (!link || link === findLink(e.relatedTarget)) return;
      var nameSpan = link.classList.contains('tr-chead') ? link.querySelector('h2') : link.querySelector('span');
      var label = nameSpan ? nameSpan.textContent : link.textContent;
      var key = matchByName(label);
      if (!key) return;
      clearTimeout(hideTimer);
      curKey = key;
      if (pv.getAttribute('data-k') !== key) {
        pv.src = BASE + key + '.mp4';
        pv.setAttribute('data-k', key);
      }
      cap.textContent = TITLES[key] || 'Сборка оборудования';
      pv.play().catch(function(){});
      mx = e.clientX; my = e.clientY;
      positionPop();
      pop.classList.add('on');
    });
    document.addEventListener('pointermove', function(e){
      if (!pop.classList.contains('on') || e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      positionPop();
    });
    document.addEventListener('pointerout', function(e){
      var link = findLink(e.target);
      if (!link || link === findLink(e.relatedTarget)) return;
      hideTimer = setTimeout(function(){
        pop.classList.remove('on');
        pv.pause();
      }, 60);
    });
  }
})();
