// Интерактивный вьюер двух помещений, коридора и вентиляции ГалВент (Three.js r188, локальный vendor).
// Координаты совпадают с проектными: x — восток, z — юг, y — высота (м).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ASSET_V = '20261228-2';
const params = new URLSearchParams(location.search);
if (params.get('embed') === '1') document.body.classList.add('embedded');

const holder = document.getElementById('canvas-holder');
const stage = document.getElementById('stage');
const loaderEl = document.getElementById('loader');
const loadTitle = document.getElementById('load-title');
const loadFill = document.getElementById('load-fill');
const loadSub = document.getElementById('load-sub');
const hintBar = document.getElementById('hint-bar');
const crosshair = document.getElementById('crosshair');
const joyEl = document.getElementById('joystick');
const knobEl = document.getElementById('joyknob') || document.getElementById('joystick-knob');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const isCoarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
holder.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe7f0);

// Окружение для реалистичных бликов на оцинковке и хроме
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.72;

// Свет (мало источников — быстро на телефонах, светлое помещение даже с потолком)
scene.add(new THREE.HemisphereLight(0xffffff, 0x9c907e, 0.9));
scene.add(new THREE.AmbientLight(0xffffff, 0.34));
const sun = new THREE.DirectionalLight(0xfff2dc, 1.55);
sun.position.set(42, 32, -2);
scene.add(sun);
const fillDir = new THREE.DirectionalLight(0xe8f2ff, 0.45);
fillDir.position.set(6, 18, 22);
scene.add(fillDir);
const pts = [
  [19.5, 2.95, 3.3, 12],
  [19.5, 2.95, 7.2, 13],
  [13.91, 3.15, 4.0, 8],
  [13.91, 3.15, 8.2, 8],
];
for (const [x, y, z, inten] of pts) {
  const pl = new THREE.PointLight(0xfff5e6, inten, 11, 1.5);
  pl.position.set(x, y, z);
  scene.add(pl);
}

const camera = new THREE.PerspectiveCamera(54, 1, 0.06, 220);

// Состояние
const S = {
  ready: false,
  mode: 'top', // 'top' | 'walk'
  x: 13.91, z: 2.1, yaw: Math.PI, pitch: 0.08, eyeH: 1.62,
  layers: { ducts: true, ceil: false, furn: true, cut: true },
  userToggledCeil: false,
};

const ov = { target: new THREE.Vector3(18.15, 0.5, 6.3), dist: 14.8, azim: -0.42, elev: 1.08 };
const ovCur = { azim: ov.azim, elev: ov.elev, dist: ov.dist, x: ov.target.x, y: ov.target.y, z: ov.target.z };
function snapOrbit() {
  ovCur.azim = ov.azim; ovCur.elev = ov.elev; ovCur.dist = ov.dist;
  ovCur.x = ov.target.x; ovCur.y = ov.target.y; ovCur.z = ov.target.z;
}

// Точки появления / фокуса
const PLACES = {
  corr:  { x: 13.91, z: 2.10, yaw: Math.PI, pitch: 0.08, ovT: [13.91, 1.8, 6.4], ovDist: 13.5 },
  room1: { x: 21.80, z: 2.15, yaw: 1.92, pitch: 0.12, ovT: [19.5, 1.0, 3.3], ovDist: 12.5 },
  room2: { x: 22.20, z: 7.15, yaw: Math.PI / 2, pitch: 0.12, ovT: [19.5, 1.0, 7.2], ovDist: 13.5 },
};

// Слои и коллизии
let modelRoot = null;
const groups = { Walls: [], Ducts: [], Ceiling: [], Furniture: [], Arch: [], Floor: [], Exterior: [] };
let collBoxes = [];

const RADIUS = 0.26;

function pushCircleAABB(px, pz, r, b) {
  const cx = Math.max(b.x0, Math.min(px, b.x1));
  const cz = Math.max(b.z0, Math.min(pz, b.z1));
  const dx = px - cx, dz = pz - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return [px, pz, false];
  if (d2 > 1e-12) {
    const d = Math.sqrt(d2);
    return [px + dx / d * (r - d), pz + dz / d * (r - d), true];
  }
  const pl = px - b.x0, pr = b.x1 - px, pt = pz - b.z0, pb = b.z1 - pz;
  const m = Math.min(pl, pr, pt, pb);
  if (m === pl) return [b.x0 - r, pz, true];
  if (m === pr) return [b.x1 + r, pz, true];
  if (m === pt) return [px, b.z0 - r, true];
  return [px, b.z1 + r, true];
}

function resolvePos(px, pz) {
  for (let iter = 0; iter < 6; iter++) {
    let moved = false;
    for (const b of collBoxes) {
      const [nx, nz, m] = pushCircleAABB(px, pz, RADIUS, b);
      px = nx; pz = nz;
      if (m) moved = true;
    }
    // внешний контур на всякий случай
    px = Math.max(12.64, Math.min(23.59, px));
    pz = Math.max(1.74, Math.min(11.27, pz));
    if (!moved) break;
  }
  return [px, pz];
}

// ---------- Слои и переключатели ----------
const chipMap = {
  cbD: document.getElementById('cb-ducts'),
  cbC: document.getElementById('cb-ceil'),
  cbF: document.getElementById('cb-furn'),
  cbCut: document.getElementById('cb-cut'),
};

function syncLayerChips() {
  const map = [['chip-ducts', 'cbD', 'ducts'], ['chip-ceil', 'cbC', 'ceil'], ['chip-furn', 'cbF', 'furn'], ['chip-cut', 'cbCut', 'cut']];
  for (const [chipId, cbKey, key] of map) {
    const val = !!S.layers[key];
    document.getElementById(chipId).classList.toggle('on', val);
    chipMap[cbKey].checked = val;
  }
}

function applyLayers() {
  const isTop = S.mode === 'top';
  for (const o of groups.Ducts) o.visible = S.layers.ducts;
  for (const o of groups.Ceiling) o.visible = S.layers.ceil && !isTop ? true : (!isTop && S.layers.ceil);
  // Вид сверху: потолок и подвесные светильники скрываются, чтобы смотреть на трассу
  for (const o of groups.Ceiling) o.visible = (!isTop) && S.layers.ceil;
  for (const o of groups.Furniture) o.visible = S.layers.furn;
  for (const o of groups.Exterior) o.visible = !isTop;
  for (const o of groups.Walls) o.scale.y = (isTop && S.layers.cut) ? 0.45 : 1.0;
  // Верхние части стекол в виде сверху при срезе не нужны
  for (const o of groups.Arch) {
    if (o.name.includes('glass')) o.visible = !(isTop && S.layers.cut);
  }
  scene.updateMatrixWorld(true);
  syncLayerChips();
}

chipMap.cbD.addEventListener('change', () => { S.layers.ducts = chipMap.cbD.checked; applyLayers(); });
chipMap.cbC.addEventListener('change', () => { S.layers.ceil = chipMap.cbC.checked; S.userToggledCeil = true; applyLayers(); });
chipMap.cbF.addEventListener('change', () => { S.layers.furn = chipMap.cbF.checked; applyLayers(); });
chipMap.cbCut.addEventListener('change', () => { S.layers.cut = chipMap.cbCut.checked; applyLayers(); });

// ---------- Камеры ----------
function updateOverviewCamera() {
  const ce = Math.cos(ovCur.elev), se = Math.sin(ovCur.elev);
  const fit = Math.max(1, 1.18 / (camera.aspect || 1.5));
  const d = ovCur.dist * fit;
  const tx = ovCur.x, ty = ovCur.y, tz = ovCur.z;
  camera.position.set(
    tx + d * ce * Math.sin(ovCur.azim),
    ty + d * se,
    tz + d * ce * Math.cos(ovCur.azim)
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(tx, ty, tz);
}

function syncWalkCamera() {
  camera.position.set(S.x, S.eyeH, S.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(S.pitch, S.yaw, 0);
}

function updateHint() {
  const touch = isCoarse || document.body.classList.contains('touch-device');
  if (S.mode === 'top') {
    hintBar.textContent = touch
      ? '1 палец — поворот · щипок — зум и сдвиг · «Прогулка» — зайти внутрь'
      : 'Перетаскивание левой кнопкой — поворот · колесо — приближение · правая кнопка или Shift + перетаскивание — сдвиг. «Прогулка» — зайти внутрь.';
  } else {
    hintBar.textContent = touch
      ? 'Слева джойстик · справа обзор · двери в комнаты открыты'
      : (document.pointerLockElement === canvas
        ? 'WASD / стрелки — ходьба, Shift — быстрее, мышь — обзор. Esc — освободить курсор.'
        : 'WASD / стрелки — ходьба, Shift — быстрее. Клик по модели — захват мыши (или поворачивайте, зажав кнопку).');
  }
  crosshair.style.display = S.mode === 'walk' ? 'block' : 'none';
}

function setMode(mode) {
  if (S.mode === mode) return;
  S.mode = mode;
  document.getElementById('btn-top').classList.toggle('active', mode === 'top');
  document.getElementById('btn-walk').classList.toggle('active', mode === 'walk');
  if (document.pointerLockElement === canvas) {
    try { document.exitPointerLock(); } catch (_) {}
  }
  if (mode === 'top') {
    // потолок в виде сверху выключаем для обзора, срез стен включаем
    S.layers.ceil = false;
    S.layers.cut = true;
    camera.fov = 54;
    scene.background = new THREE.Color(0x17242f);
    renderer.toneMappingExposure = 0.95;
  } else {
    scene.background = new THREE.Color(0xdbe7f0);
    renderer.toneMappingExposure = 1.02;
    // в прогулку возвращаем потолок
    S.layers.ceil = true;
    S.layers.cut = false;
    camera.fov = 70;
    const [nx, nz] = resolvePos(S.x, S.z);
    S.x = nx; S.z = nz;
  }
  camera.updateProjectionMatrix();
  applyLayers();
  updateHint();
  if (S.mode === 'walk') syncWalkCamera(); else updateOverviewCamera();
  renderer.render(scene, camera);
}

document.getElementById('btn-top').addEventListener('click', () => setMode('top'));
document.getElementById('btn-walk').addEventListener('click', () => setMode('walk'));

document.getElementById('btn-reset').addEventListener('click', () => {
  if (S.mode === 'top') {
    ov.target.set(18.15, 0.5, 6.3); ov.dist = 14.8; ov.azim = -0.42; ov.elev = 1.08;
    snapOrbit(); updateOverviewCamera(); renderer.render(scene, camera);
  } else {
    goPlace('corr');
  }
});

document.getElementById('btn-full').addEventListener('click', () => {
  const el = document.getElementById('page');
  try {
    if (!document.fullscreenElement) {
      const p = el.requestFullscreen && el.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } else {
      document.exitFullscreen();
    }
  } catch (_) {}
});

function goPlace(key) {
  const p = PLACES[key];
  if (!p) return;
  if (S.mode === 'walk') {
    S.x = p.x; S.z = p.z; S.yaw = p.yaw; S.pitch = p.pitch;
    const [nx, nz] = resolvePos(S.x, S.z);
    S.x = nx; S.z = nz;
    syncWalkCamera();
    renderer.render(scene, camera);
  } else {
    ov.target.set(p.ovT[0], p.ovT[1], p.ovT[2]);
    ov.dist = p.ovDist;
    ov.elev = Math.max(0.95, ov.elev);
    snapOrbit(); updateOverviewCamera();
    renderer.render(scene, camera);
  }
}
for (const btn of document.querySelectorAll('[data-go]')) {
  btn.addEventListener('click', () => goPlace(btn.getAttribute('data-go')));
}

// ---------- Клавиатура ----------
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') return;
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    if (S.mode === 'walk') e.preventDefault();
  }
  if (e.code === 'Digit1') { S.layers.ducts = !S.layers.ducts; applyLayers(); }
  if (e.code === 'Digit2') { S.layers.ceil = !S.layers.ceil; applyLayers(); }
  if (e.code === 'Digit3') { S.layers.furn = !S.layers.furn; applyLayers(); }
  if (e.code === 'Digit5') { setMode(S.mode === 'top' ? 'walk' : 'top'); }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('pointerlockchange', updateHint);

// ---------- Мышь ----------
let mouseDrag = false, dragButton = 0, lastMX = 0, lastMY = 0, downX = 0, downY = 0;

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  mouseDrag = true; dragButton = e.button;
  lastMX = downX = e.clientX; lastMY = downY = e.clientY;
  if (S.mode === 'walk' && e.button === 0 && !isCoarse) {
    try {
      const p = canvas.requestPointerLock && canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }
});
window.addEventListener('mouseup', () => { mouseDrag = false; });
window.addEventListener('mousemove', (e) => {
  if (S.mode === 'walk') {
    if (document.pointerLockElement === canvas) {
      S.yaw -= (e.movementX || 0) * 0.0021;
      S.pitch = Math.max(-1.38, Math.min(1.38, S.pitch - (e.movementY || 0) * 0.0021));
      syncWalkCamera();
    } else if (mouseDrag) {
      const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
      lastMX = e.clientX; lastMY = e.clientY;
      S.yaw -= dx * 0.0042;
      S.pitch = Math.max(-1.38, Math.min(1.38, S.pitch - dy * 0.0042));
      syncWalkCamera();
    }
    return;
  }
  // Вид сверху
  const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
  lastMX = e.clientX; lastMY = e.clientY;
  if (!mouseDrag) return;
  if (dragButton === 2 || dragButton === 1 || e.shiftKey) {
    panOverview(dx, dy);
  } else {
    ov.azim -= dx * 0.006;
    ov.elev = Math.max(0.04, Math.min(1.55, ov.elev + dy * 0.0045));
  }
  updateOverviewCamera();
});

function panOverview(dx, dy) {
  // сдвиг цели в плоскости земли вдоль камерных осей
  const k = ov.dist * 0.0016;
  const sa = Math.sin(ov.azim), ca = Math.cos(ov.azim);
  // экранное правое направление = (cos(azim), -sin(azim)) в (x,z)? Вычислим из lookAt: forward в плане (-sa, -ca)
  const rightX = ca, rightZ = -sa;
  const fwdX = -sa, fwdZ = -ca;
  ov.target.x -= (dx * rightX - dy * fwdX) * k;
  ov.target.z -= (dx * rightZ - dy * fwdZ) * k;
}

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (S.mode === 'top') {
    ov.dist = Math.max(3.5, Math.min(46, ov.dist * Math.exp(e.deltaY * 0.0011)));
    updateOverviewCamera();
    renderer.render(scene, camera);
  }
}, { passive: false });

// ---------- Касания: вид сверху (вращение/пинч/панорама), прогулка (джойстик + обзор) ----------
const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
const lookT = { active: false, id: null, lx: 0, ly: 0 };
let pinchPrev = null; // { d, mx, my }

function canvasTouches(e) {
  const arr = [];
  for (let i = 0; i < e.touches.length; i++) arr.push(e.touches[i]);
  return arr;
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  document.body.classList.add('touch-device');
  updateHint();
  if (S.mode === 'walk') {
    for (const t of e.changedTouches) {
      const rect = canvas.getBoundingClientRect();
      if (t.clientX - rect.left < rect.width * 0.5 && !joy.active) {
        joy.active = true; joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = 0; joy.y = 0;
        joyEl.style.left = (t.clientX - stage.getBoundingClientRect().left) + 'px';
        joyEl.style.top = (t.clientY - stage.getBoundingClientRect().top) + 'px';
        joyEl.style.display = 'block';
        knobEl.style.transform = 'translate(0px, 0px)';
      } else if (!lookT.active) {
        lookT.active = true; lookT.id = t.identifier; lookT.lx = t.clientX; lookT.ly = t.clientY;
      }
    }
    return;
  }
  // Вид сверху
  const ts = canvasTouches(e);
  pinchPrev = null;
  if (ts.length >= 2) {
    const d = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    const mx = (ts[0].clientX + ts[1].clientX) * 0.5, my = (ts[0].clientY + ts[1].clientY) * 0.5;
    pinchPrev = { d: Math.max(10, d), mx, my };
  } else if (ts.length === 1) {
    lookT.active = true; lookT.id = ts[0].identifier; lookT.lx = ts[0].clientX; lookT.ly = ts[0].clientY;
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (S.mode === 'walk') {
    for (const t of e.changedTouches) {
      if (joy.active && t.identifier === joy.id) {
        let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy;
        const maxR = 50;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx *= maxR / d; dy *= maxR / d; }
        joy.x = dx / maxR; joy.y = -dy / maxR;
        knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      } else if (lookT.active && t.identifier === lookT.id) {
        const dx = t.clientX - lookT.lx, dy = t.clientY - lookT.ly;
        lookT.lx = t.clientX; lookT.ly = t.clientY;
        S.yaw -= dx * 0.0048;
        S.pitch = Math.max(-1.38, Math.min(1.38, S.pitch - dy * 0.0048));
      }
    }
    return;
  }
  const ts = canvasTouches(e);
  if (ts.length >= 2) {
    const d = Math.max(10, Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY));
    const mx = (ts[0].clientX + ts[1].clientX) * 0.5, my = (ts[0].clientY + ts[1].clientY) * 0.5;
    if (pinchPrev) {
      ov.dist = Math.max(3.5, Math.min(46, ov.dist * (pinchPrev.d / d)));
      panOverview(mx - pinchPrev.mx, my - pinchPrev.my);
    }
    pinchPrev = { d, mx, my };
  } else if (ts.length === 1) {
    for (const t of e.changedTouches) {
      if (t.identifier === lookT.id || ts.length === 1) {
        const dx = t.clientX - lookT.lx, dy = t.clientY - lookT.ly;
        lookT.lx = t.clientX; lookT.ly = t.clientY;
        ov.azim -= dx * 0.0065;
        ov.elev = Math.max(0.04, Math.min(1.55, ov.elev + dy * 0.005));
        break;
      }
    }
  }
}, { passive: false });

function endTouch(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (joy.active && t.identifier === joy.id) {
      joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
      joyEl.style.display = 'none';
    }
    if (lookT.active && t.identifier === lookT.id) {
      lookT.active = false; lookT.id = null;
    }
  }
  const ts = canvasTouches(e);
  if (ts.length < 2) pinchPrev = null;
  if (S.mode === 'top' && ts.length === 1) {
    lookT.active = true; lookT.id = ts[0].identifier; lookT.lx = ts[0].clientX; lookT.ly = ts[0].clientY;
  }
}
canvas.addEventListener('touchend', endTouch, { passive: false });
canvas.addEventListener('touchcancel', endTouch, { passive: false });

// ---------- Шаг физики и цикл ----------
function stepPhysics(dt) {
  if (S.mode === 'top') {
    // WASD сдвигают план
    let mx = 0, mz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (mx || mz) {
      const k = 11 * dt * (keys.has('ShiftLeft') ? 2 : 1);
      ov.target.x += mx * k;
      ov.target.z += mz * k;
      updateOverviewCamera();
    }
    return false;
  }
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  mx += joy.x; mz += joy.y;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  if (len < 0.001) return false;
  const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 5.0 : 2.85;
  const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw);
  const rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw);
  const dx = (fx * mz + rx * mx) * speed * dt;
  const dz = (fz * mz + rz * mx) * speed * dt;
  // 2 подшага для гладкого скольжения вдоль стен
  let [nx, nz] = resolvePos(S.x + dx * 0.5, S.z + dz * 0.5);
  [nx, nz] = resolvePos(nx + dx * 0.5, nz + dz * 0.5);
  S.x = nx; S.z = nz;
  return true;
}

function resize() {
  updateHint();
  const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);
resize();

// ---------- Загрузка GLB и коллизий ----------
async function boot() {
  try {
    const cRes = await fetch('./collisions.json?v=' + ASSET_V);
    const cj = await cRes.json();
    collBoxes = [...(cj.walls || []), ...(cj.door_leaves || [])];

    const loader = new GLTFLoader();
    const gltf = await new Promise((resolve, reject) => {
      loader.load('./rooms_scene.glb?v=' + ASSET_V, resolve, (ev) => {
        if (ev.total) {
          const pct = Math.min(100, Math.round(ev.loaded / ev.total * 100));
          loadFill.style.width = pct + '%';
          loadTitle.textContent = `Загружаю 3D-модель… ${pct}%`;
        } else if (ev.loaded) {
          loadSub.textContent = `Загружено ${(ev.loaded / 1048576).toFixed(1)} МБ`;
        }
      }, reject);
    });

    modelRoot = gltf.scene;
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd6ebf5, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.05,
      depthWrite: false, side: THREE.DoubleSide,
    });

    modelRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      // GLTFLoader при совпадении имён может давать узлам непосредственно имена наших объектов
      let nm = obj.name || '';
      // Иногда Blender экспортирует дочерний Mesh как ObjectName / ObjectName_1 — поднимемся к родителю, если префикс не наш
      const prefixes = ['Walls__', 'Ducts__', 'Ceiling__', 'Furniture__', 'Arch__', 'Floor__', 'Exterior__'];
      let foundPrefix = prefixes.find((p) => nm.startsWith(p));
      if (!foundPrefix && obj.parent) {
        const pnm = obj.parent.name || '';
        foundPrefix = prefixes.find((p) => pnm.startsWith(p));
        if (foundPrefix) nm = pnm;
      }
      if (foundPrefix) {
        const grpName = foundPrefix.slice(0, -2);
        (groups[grpName] || (groups[grpName] = [])).push(obj);
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) {
          m.map.wrapS = THREE.RepeatWrapping;
          m.map.wrapT = THREE.RepeatWrapping;
          m.map.anisotropy = maxAniso;
        }
        const mn = (m.name || '').split('.')[0];
        if (mn === 'galv' || mn === 'galv_flange') {
          if (m.map) m.map.repeat.set(2.3, 2.3);
          m.metalness = 0.74;
          m.roughness = mn === 'galv' ? 0.36 : 0.43;
          m.envMapIntensity = 1.0;
        } else if (mn === 'led_emit') {
          m.emissiveIntensity = 2.5;
        } else if (mn === 'glass' || nm.includes('__glass')) {
          obj.material = glassMat;
        }
      }
    });

    scene.add(modelRoot);

    // Стартовый вид — план сверху (потолок скрыт, стены в срезе, двери в комнаты открыты)
    S.mode = 'top';
    S.layers.ceil = false;
    S.layers.cut = true;
    camera.fov = 54;
    scene.background = new THREE.Color(0x17242f);
    renderer.toneMappingExposure = 0.95;
    camera.updateProjectionMatrix();
    applyLayers();
    snapOrbit();
    updateOverviewCamera();
    updateHint();
    renderer.render(scene, camera);

    S.ready = true;
    loaderEl.classList.add('hide');
    setTimeout(() => { loaderEl.style.display = 'none'; }, 450);

    // Тестовый API для проверки через CDP/скрипты
    window.__ventRooms = {
      get ready() { return S.ready; },
      getState() {
        return { mode: S.mode, x: S.x, y: camera.position.y, z: S.z, yaw: S.yaw, pitch: S.pitch, camX: camera.position.x, camY: camera.position.y, camZ: camera.position.z, layers: { ...S.layers }, groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])) };
      },
      setMode(m) { setMode(m); },
      goPlace(k) { goPlace(k); },
      setPlayer(x, z, yaw = S.yaw, pitch = S.pitch) {
        if (S.mode !== 'walk') setMode('walk');
        S.x = x; S.z = z; S.yaw = yaw; S.pitch = pitch;
        const [nx, nz] = resolvePos(S.x, S.z); S.x = nx; S.z = nz;
        syncWalkCamera(); renderer.render(scene, camera);
      },
      setOverviewPose(tx, ty, tz, dist, azim, elev) {
        if (S.mode !== 'top') setMode('top');
        ov.target.set(tx, ty, tz); ov.dist = dist; ov.azim = azim; ov.elev = elev;
        snapOrbit(); updateOverviewCamera(); renderer.render(scene, camera);
      },
      step(dt, n = 1) {
        for (let i = 0; i < n; i++) stepPhysics(dt);
        if (S.mode === 'walk') syncWalkCamera(); else updateOverviewCamera();
        renderer.render(scene, camera);
      },
      resolvePos,
      render() { if (S.mode === 'walk') syncWalkCamera(); else updateOverviewCamera(); renderer.render(scene, camera); },
      scene, camera, renderer,
    };

    let last = performance.now();
    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries[0] ? entries[0].isIntersecting : true;
    }, { threshold: 0.01 });
    io.observe(stage);

    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!visible || document.hidden) return;
      const moved = stepPhysics(dt);
      if (S.mode === 'top') {
        const k = 1 - Math.exp(-dt * 14);
        ovCur.azim += (ov.azim - ovCur.azim) * k;
        ovCur.elev += (ov.elev - ovCur.elev) * k;
        ovCur.dist += (ov.dist - ovCur.dist) * k;
        ovCur.x += (ov.target.x - ovCur.x) * k;
        ovCur.y += (ov.target.y - ovCur.y) * k;
        ovCur.z += (ov.target.z - ovCur.z) * k;
        updateOverviewCamera();
      } else if (moved) {
        syncWalkCamera();
      }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
  } catch (err) {
    console.error(err);
    loadTitle.textContent = 'Не удалось загрузить 3D-модель';
    loadSub.textContent = (err && err.message) ? err.message : String(err);
  }
}

boot();
