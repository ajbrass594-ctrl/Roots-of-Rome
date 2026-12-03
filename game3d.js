// Roots of Rome — 3D first-person game engine
import * as THREE from 'three';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
import { buildWorld, collide, makePerson, animatePerson, makeLabel, makeMarker } from './world.js';
const { ROOTS, ROLES, LOCS, FINALE, FORGE, PREFIXES, SUFFIXES, RANKS, QUIZ_SKIP } = window.RR;

/* ===================== people you can talk to ===================== */
const NPCS = [
  { id: 'forum', kind: 'loc', loc: 'forum', name: 'Lucia', title: 'Citizen of Rome', x: 8, z: 5, st: { dress: true, tunic: '#9a5a6a', long: true } },
  { id: 'curia', kind: 'loc', loc: 'curia', name: 'Senator Valerius', title: 'Senate House', x: -18, z: -13.5, st: { tunic: '#e8e0cc', toga: '#efe8d8', stripe: '#6b2a6b', hair: '#6d6d6d' } },
  { id: 'temple', kind: 'loc', loc: 'temple', name: 'Quintus', title: 'Treasurer', x: -26, z: 6, st: { tunic: '#6b5a3a', toga: '#e6dcc6' } },
  { id: 'market', kind: 'loc', loc: 'market', name: 'Mago', title: 'Spice Seller', x: 35, z: -48.2, st: { tunic: '#a0522d', apron: '#d8c39d' } },
  { id: 'library', kind: 'loc', loc: 'library', name: 'Sabina', title: 'Librarian', x: -28, z: -64, st: { dress: true, tunic: '#4f6a7a', long: true } },
  { id: 'colosseum', kind: 'loc', loc: 'colosseum', name: 'Crescens', title: 'Arena Manager', x: 80, z: 6.5, st: { tunic: '#7a4a3a' } },
  { id: 'baths', kind: 'loc', loc: 'baths', name: 'Fausta', title: 'Bath Manager', x: 104.5, z: -29, st: { dress: true, tunic: '#c9b28a', long: true } },
  { id: 'harbor', kind: 'loc', loc: 'harbor', name: 'Decimus', title: 'Harbor Master', x: -92, z: 108, st: { tunic: '#3f5f7a' } },
  { id: 'm_senator', kind: 'mentor', role: 'senator', name: 'Felix', title: 'Messenger', x: -46, z: 28, st: { tunic: '#c9b28a' }, other: 'I have an urgent message, but only for a senator.' },
  { id: 'm_merchant', kind: 'mentor', role: 'merchant', name: 'Julia', title: 'Merchant', x: -97, z: -14, st: { dress: true, tunic: '#7a4a8a', long: true }, other: 'No water means no dye, and no dye means no trade. I need my partner!' },
  { id: 'm_legionary', kind: 'mentor', role: 'legionary', name: 'Rufus', title: 'Centurion', x: 141, z: 2, st: { helmet: true, armor: true, tunic: '#9e2a20' }, other: 'Move along, citizen. I am waiting for my soldier.' },
  { id: 'm_priest', kind: 'mentor', role: 'priest', name: 'Flavius', title: 'Senior Priest', x: 31, z: -6, st: { toga: '#efe8d8', tunic: '#e8e0cc', hood: '#efe8d8' }, other: 'Peace be with you. I am looking for the young priest.' },
  { id: 'm_scribe', kind: 'mentor', role: 'scribe', name: 'Tiro', title: 'Record-Keeper', x: -67, z: -6, st: { tunic: '#8a8a6a', hair: '#8d8d8d' }, other: 'These records will not copy themselves. Where is my scribe?' },
  { id: 'm_engineer', kind: 'mentor', role: 'engineer', name: 'Gaius', title: 'Aqueduct Foreman', x: 176, z: -24, st: { tunic: '#7a6040', apron: '#5a3a22' }, other: 'The channel is nearly empty. I need an engineer up here!' },
  { id: 'm_baker', kind: 'mentor', role: 'baker', name: 'Marcus', title: 'Neighbor', x: 53, z: -7, st: { tunic: '#e8dcc4', apron: '#f4efe4' }, other: 'No water, no bread. Have you seen the baker?' },
  { id: 'm_charioteer', kind: 'mentor', role: 'charioteer', name: 'Scorpus', title: 'Trainer, Green Team', x: -33, z: 75, st: { tunic: '#2f7a3b' }, other: 'Go Greens! I am waiting for my charioteer.' },
  { id: 'forge', kind: 'forge', name: 'Faber', title: 'Smith · Word Forge', x: 62, z: -40, st: { tunic: '#5a4a3a', apron: '#3a2414' } },
  { id: 'guard', kind: 'guard', name: 'Titus', title: 'Guard · Hill Road', x: 206, z: 6, st: { helmet: true, armor: true, tunic: '#9e2a20' } },
  { id: 'finale', kind: 'finale', name: 'Livia', title: 'Water Inspector', x: 296, z: -21, st: { dress: true, tunic: '#5a7a5a', long: true } }
];
const SPAWN = { senator: [-46, 23], merchant: [-93, -12], legionary: [136.5, 2], priest: [27, -3], scribe: [-63, -4], engineer: [176, -19.5], baker: [53, -2.5], charioteer: [-33, 70.5] };
const ROLE_STYLE = {
  senator: { tunic: '#e8e0cc', toga: '#efe8d8', stripe: '#6b2a6b' }, merchant: { tunic: '#5a4a8a', toga: '#d9cfb8' }, legionary: { helmet: true, armor: true, tunic: '#9e2a20' },
  priest: { toga: '#efe8d8', tunic: '#e8e0cc', hood: '#efe8d8' }, scribe: { tunic: '#8a8a6a' }, engineer: { tunic: '#7a6040', apron: '#5a3a22' },
  baker: { tunic: '#e8dcc4', apron: '#f4efe4' }, charioteer: { tunic: '#2f7a3b' }
};

/* ===================== basics ===================== */
const KEY = 'rootsOfRome.v1', QKEY = 'rootsOfRome.quality';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hl = s => esc(s).replace(/\*(.+?)\*/g, '<mark class="kw">$1</mark>');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
let S = null, online = false;
let srv = { water: 0, milestone: 0, feed: [], here: [], crowd: {}, leaderboard: null, paused: false, quizNow: false, ended: false, need: 5 };
let syncTimer = null, posTimer = null, outbox = [], toastTimer = null, speechTimer = null, spinTimer = null;
const store = () => lsSet(KEY, JSON.stringify(S));
const loadStore = () => { try { return JSON.parse(lsGet(KEY) || 'null'); } catch (e) { return null; } };
const needN = () => S && !S.practice ? (srv.need || 5) : 5;
const rootCount = () => Object.keys(S.roots).length;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 4200); }
function speech(name, text, ms = 5200) { const b = $('#speech'); b.innerHTML = `<b>${esc(name)}:</b> ${hl(text)}`; b.classList.remove('hidden'); clearTimeout(speechTimer); speechTimer = setTimeout(() => b.classList.add('hidden'), ms); }

/* ===================== server ===================== */
async function api(path, body) {
  const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok) { const e = new Error(j.error || ('Error ' + r.status)); e.status = r.status; throw e; }
  return j;
}
async function ping() {
  try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 7000); const r = await fetch('/api/ping', { signal: c.signal }); clearTimeout(t); const j = await r.json(); return !!(j && j.game === 'roots-of-rome'); }
  catch (e) { return false; }
}
function emit(ev) { if (!online || !S || S.practice) return; outbox.push(ev); schedule(250); }
function schedule(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, ms); }
async function sync() {
  if (!online || !S || S.practice) return;
  const events = outbox.splice(0);
  try { applyServer(await api('/api/progress', { code: S.code, id: S.id, state: S, events })); }
  catch (e) { outbox = events.concat(outbox).slice(-60); }
  schedule(4000);
}
const MILESTONES = {
  1: '💧 Class Aqueduct 25%! Water is splashing in the Forum fountain again.',
  2: '💧 Class Aqueduct 50%! The pool at the Baths of Trajan is filling up.',
  3: '💧 Class Aqueduct 75%! Water is pouring from the city water tower.',
  4: '🌊 Class Aqueduct 100%! The aqueduct is full. Your class saved Rome!'
};
function applyServer(j) {
  const wasPaused = srv.paused;
  srv = Object.assign(srv, j);
  renderMeter(); renderNews();
  world && world.setWater(srv.water || 0, S.finished);
  if (j.milestone > (S.seenMs || 0)) { const m = MILESTONES[j.milestone]; if (m) toast(m); S.seenMs = j.milestone; store(); }
  $('#pause').classList.toggle('hidden', !srv.paused);
  if (srv.paused) releaseMouse();
  if (srv.ended && S.phase !== 'results') { toast('Your teacher has ended the game.'); closePanel(true); finishGame(); return; }
  if (srv.quizNow && !['quiz', 'results'].includes(S.phase)) { toast('Your teacher is sending everyone to the Final Exam!'); closePanel(true); startQuiz(); return; }
  if (wasPaused && !srv.paused) toast('Back to the game!');
}
async function syncPos() {
  if (!online || !S || S.practice || !inWorld) return;
  try {
    const j = await api('/api/pos', { code: S.code, id: S.id, x: +P.x.toFixed(2), z: +P.z.toFixed(2), ry: +P.yaw.toFixed(2) });
    updateOthers(j.others || []);
  } catch (e) { }
}

/* ===================== 3D setup ===================== */
// Graphics levels: high = Pretty (soft contact shadows, glow), medium = Balanced, low = Fast
const cores = navigator.hardwareConcurrency || 4, mobile = matchMedia('(pointer: coarse)').matches;
let quality = lsGet(QKEY) || (cores >= 8 && !mobile ? 'high' : cores >= 4 && !mobile ? 'medium' : 'low');
if (!['high', 'medium', 'low'].includes(quality)) quality = 'medium';
let renderer, scene, camera, world, composer = null, gtao = null, glOK = true;
const pixelRatio = q => Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.5 : q === 'medium' ? 1.25 : 1);
function buildComposer() {
  if (composer) { composer.dispose && composer.dispose(); composer = null; gtao = null; }
  if (quality !== 'high') return;
  const w = window.innerWidth, h = window.innerHeight, pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, w, h);
  gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.6, scale: 1.15, samples: 16, distanceFallOff: 1 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 16 });
  composer.addPass(gtao);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.16, 0.5, 0.92));
  composer.addPass(new OutputPass());
}
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: quality !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio(quality));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.5;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.15, 2600);
  camera.rotation.order = 'YXZ';
  world = buildWorld(scene, { quality, renderer });
  buildComposer();
} catch (e) {
  console.error(e); glOK = false;
}
window.addEventListener('resize', () => {
  if (!glOK) return; camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
});

/* NPC objects */
const npcObjs = [];
if (glOK) for (const n of NPCS) {
  const p = makePerson(n.st); p.position.set(n.x, 0, n.z); scene.add(p);
  const lbl = makeLabel(n.name, n.title); lbl.position.set(n.x, 2.45, n.z); scene.add(lbl);
  const mk = makeMarker('quest'); mk.position.set(n.x, 3.25, n.z); scene.add(mk); mk.visible = false;
  const o = { ...n, p, lbl, mk, mkKind: 'quest', baseRy: Math.atan2(-n.x * 0, 1) };
  p.rotation.y = Math.atan2((SPAWN[n.role] ? SPAWN[n.role][0] : n.x) - n.x, (SPAWN[n.role] ? SPAWN[n.role][1] : n.z + 1) - n.z);
  o.baseRy = p.rotation.y;
  npcObjs.push(o);
}
const npcById = id => npcObjs.find(n => n.id === id);
function npcState(n) {
  if (!S) return null;
  if (n.kind === 'mentor') return n.role === S.role ? (S.prologueDone ? 'done' : 'quest') : null;
  if (!S.prologueDone) return null;
  if (n.kind === 'loc') return S.tesserae.includes(n.loc) ? 'done' : 'quest';
  if (n.kind === 'forge') return 'forge';
  if (n.kind === 'guard') return S.tesserae.length >= needN() ? (gateOpen ? null : 'quest') : 'locked';
  if (n.kind === 'finale') return S.tesserae.length >= needN() ? (S.finished ? 'done' : 'quest') : 'locked';
  return null;
}
function refreshMarkers() {
  for (const n of npcObjs) {
    const k = npcState(n);
    if (!k) { n.mk.visible = false; continue; }
    if (k !== n.mkKind) { scene.remove(n.mk); n.mk = makeMarker(k); n.mk.position.set(n.x, 3.25, n.z); scene.add(n.mk); n.mkKind = k; }
    n.mk.visible = true;
  }
}

/* ===================== player & controls ===================== */
const P = { x: 2, z: 30, yaw: 0, pitch: 0, bob: 0, speed: 0 };
const keys = {};
let inWorld = false, locked = false, dragLook = false, panelOpen = false, screenOpen = false, mapOpen = false, codexOpen = false;
let sens = parseFloat(lsGet('rootsOfRome.sens') || '1');
const canMove = () => inWorld && !panelOpen && !screenOpen && !mapOpen && !codexOpen && !srv.paused;
let gateOpen = false;
const canvas = glOK ? renderer.domElement : null;
const supportsLock = !!(canvas && canvas.requestPointerLock);
function grabMouse() {
  if (!supportsLock || !canMove()) return;
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { dragLook = true; $('#play').classList.add('hidden'); }); } catch (e) { dragLook = true; }
}
function releaseMouse() { if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  updatePlayOverlay();
});
document.addEventListener('pointerlockerror', () => { dragLook = true; updatePlayOverlay(); });
function updatePlayOverlay() {
  const show = inWorld && !locked && !dragLook && canMove() && !isTouch;
  $('#play').classList.toggle('hidden', !show);
  $('#cross').classList.toggle('hidden', !(inWorld && (locked || dragLook || isTouch) && canMove()));
}
document.addEventListener('mousemove', e => {
  if (!canMove()) return;
  if (locked || (dragLook && (e.buttons & 1))) {
    P.yaw -= e.movementX * 0.0022 * sens; P.pitch -= e.movementY * 0.0022 * sens;
    P.pitch = Math.max(-1.2, Math.min(1.2, P.pitch));
  }
});
const keyName = e => ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ShiftLeft: 'shift', ShiftRight: 'shift' }[e.code] || e.key.toLowerCase());
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') { if (e.key === 'Enter') onEnterInInput(e); return; }
  const k = keyName(e);
  if (panelOpen) return panelKey(e, k);
  if (screenOpen) return screenKey(e, k);
  if (codexOpen && (k === 'escape' || k === 'c')) return closeCodex();
  if (mapOpen && (k === 'escape' || k === 'm')) return toggleMap(false);
  if (!inWorld) return;
  if (k === 'm') return toggleMap(true);
  if (k === 'c') return openCodex();
  if (k === 'e' || k === 'enter') { if (target) talkTo(target); return; }
  if (k === 'r' && !keys.r) { keys.r = true; return; }
  keys[k] = true;
  if (['up', 'down', 'left', 'right', ' '].includes(k)) e.preventDefault();
});
document.addEventListener('keyup', e => { keys[keyName(e)] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
if (canvas) canvas.addEventListener('mousedown', e => {
  if (!canMove()) return;
  if (locked) { if (target) talkTo(target); return; }
  if (!dragLook) grabMouse();
});
$('#play').addEventListener('click', () => grabMouse());

/* touch controls */
const isTouch = matchMedia('(pointer: coarse)').matches;
const touchMove = { x: 0, y: 0 };
if (isTouch) {
  $('#touch').classList.remove('hidden');
  const stick = $('#stick'), knob = $('#knob'); let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0;
  stick.addEventListener('touchstart', e => { const t = e.changedTouches[0]; sid = t.identifier; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === sid) { let dx = (t.clientX - sx) / 50, dy = (t.clientY - sy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } touchMove.x = dx; touchMove.y = -dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; }
      else if (t.identifier === lid && canMove()) { P.yaw -= (t.clientX - lx) * 0.005; P.pitch = Math.max(-1.2, Math.min(1.2, P.pitch - (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: true });
  document.addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; touchMove.x = touchMove.y = 0; knob.style.transform = ''; } if (t.identifier === lid) lid = null; } });
  canvas && canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (t.clientX > window.innerWidth * 0.4) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
  $('#talkbtn').addEventListener('click', () => { if (target) talkTo(target); });
}

function blocked(x, z) { const b = world.bounds; return x < b.x1 || x > b.x2 || z < b.z1 || z > b.z2 || world.isWater(x, z); }
function movePlayer(dt) {
  if (keys.left) P.yaw += 1.9 * dt; if (keys.right) P.yaw -= 1.9 * dt;
  const f = ((keys.w || keys.up) ? 1 : 0) - ((keys.s || keys.down) ? 1 : 0) + touchMove.y;
  const s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + touchMove.x;
  const run = keys.shift ? 1.8 : 1;
  let dx = -Math.sin(P.yaw) * f + Math.cos(P.yaw) * s, dz = -Math.cos(P.yaw) * f - Math.sin(P.yaw) * s;
  const m = Math.hypot(dx, dz); if (m > 1) { dx /= m; dz /= m; }
  const sp = 5.2 * run;
  let nx = P.x + dx * sp * dt, nz = P.z + dz * sp * dt;
  if (blocked(nx, P.z)) nx = P.x;
  if (blocked(nx, nz)) nz = P.z;
  for (let i = 0; i < 2; i++) [nx, nz] = collide(world, nx, nz, 0.45);
  for (const n of npcObjs) { const ddx = nx - n.x, ddz = nz - n.z, d = Math.hypot(ddx, ddz); if (d < 0.75 && d > 1e-4) { nx = n.x + ddx / d * 0.75; nz = n.z + ddz / d * 0.75; } }
  if (blocked(nx, nz)) { nx = P.x; nz = P.z; }
  const moved = Math.hypot(nx - P.x, nz - P.z);
  P.speed = moved / Math.max(dt, 1e-4);
  P.x = nx; P.z = nz;
  if (moved > 0.001) P.bob += dt * (run > 1 ? 13 : 9); else P.bob *= 0.9;
  if (keys.r) { keys.r = false; respawn(); }
}
function respawn() { const sp = S && SPAWN[S.role] ? SPAWN[S.role] : [2, 25]; P.x = sp[0]; P.z = sp[1]; toast('Back to your starting point.'); }
function faceToward(x, z) { P.yaw = Math.atan2(-(x - P.x), -(z - P.z)); P.pitch = -0.05; }

/* ===================== others: classmates ===================== */
const others = new Map();
function updateOthers(list) {
  const seen = new Set();
  for (const o of list.slice(0, 45)) {
    seen.add(o.id);
    let a = others.get(o.id);
    if (!a) {
      const p = makePerson(ROLE_STYLE[o.role] || {}); p.position.set(o.x, 0, o.z); scene.add(p);
      const lbl = makeLabel(o.name, ROLES[o.role] ? ROLES[o.role].title : '', { bg: 'rgba(29,95,112,.85)', size: 0.0048 }); scene.add(lbl);
      a = { p, lbl, tx: o.x, tz: o.z, ry: o.ry, last: 0 }; others.set(o.id, a);
    }
    a.tx = o.x; a.tz = o.z; a.ry = o.ry; a.last = performance.now();
  }
  for (const [id, a] of others) if (!seen.has(id) && performance.now() - a.last > 6000) { scene.remove(a.p); scene.remove(a.lbl); others.delete(id); }
}
function animateOthers(dt) {
  for (const a of others.values()) {
    const ox = a.p.position.x, oz = a.p.position.z;
    const k = Math.min(1, dt * 5);
    a.p.position.x += (a.tx - ox) * k; a.p.position.z += (a.tz - oz) * k;
    const sp = Math.hypot(a.p.position.x - ox, a.p.position.z - oz) / Math.max(dt, 1e-4);
    if (sp > 0.3) a.p.rotation.y = Math.atan2(a.p.position.x - ox, a.p.position.z - oz);
    else a.p.rotation.y += ((a.ry + Math.PI) - a.p.rotation.y) * 0; // keep facing
    animatePerson(a.p, sp, dt);
    a.lbl.position.set(a.p.position.x, 2.3, a.p.position.z);
  }
}

/* ===================== HUD ===================== */
function renderHUD() {
  const el = $('#hudstats');
  if (!S || !S.revealed) { el.innerHTML = ''; return; }
  const R = ROLES[S.role];
  el.innerHTML = `<span class="chip">${R.icon} ${esc(S.name)} · ${R.title}</span>
    <span class="chip" title="Denarii (coins)">🪙 ${S.denarii}</span><span class="chip" title="Fama (fame)">⭐ ${S.fama}</span>
    <span class="chip" title="Tesserae collected">🧩 ${S.tesserae.length}/${needN()}</span>
    <button class="chip btnchip" data-act="codex" title="Codex (C)">📜 Codex ${rootCount()}/26</button>
    <button class="chip btnchip" data-act="map" title="Map (M)">🗺️ Map</button>
    ${S.phase === 'results' ? '<button class="chip btnchip" data-act="showresults">🏅 My results</button>' : ''}
    <button class="chip btnchip" data-act="settings" title="Settings and help">⚙️</button>`;
}
function renderMeter() {
  const m = $('#meter');
  if (!S || S.practice || !online || !inWorld) { m.classList.add('hidden'); return; }
  m.classList.remove('hidden');
  m.querySelector('.bar span').style.width = Math.min(100, srv.water || 0) + '%';
  $('#meterlbl').textContent = (srv.water || 0) + '% full';
}
function renderNews() {
  const b = $('#newsbox');
  if (!inWorld || !online || S.practice || !srv.feed || !srv.feed.length) { b.classList.add('hidden'); return; }
  b.classList.remove('hidden');
  b.innerHTML = `<b>📣 Rome News</b>${srv.feed.slice(-3).reverse().map(f => `<div>${esc(f.msg)}</div>`).join('')}`;
}
let lastArea = null, areaTimer = null;
function currentArea() {
  let best = null, bd = 1e9;
  for (const [k, pl] of Object.entries(world.places)) { const d = Math.hypot(P.x - pl.x, P.z - pl.z); if (d < pl.r && d < bd) { bd = d; best = k; } }
  return best;
}
function updateArea() {
  const a = currentArea();
  if (a !== lastArea) {
    lastArea = a;
    if (a) { const pl = world.places[a]; const el = $('#area'); el.textContent = `${pl.icon} ${pl.name}`; el.classList.add('show'); clearTimeout(areaTimer); areaTimer = setTimeout(() => el.classList.remove('show'), 2600); S.areaName = pl.name; }
  }
}
function objective() {
  if (!S) return null;
  const R = ROLES[S.role];
  if (!S.prologueDone) { const m = npcObjs.find(n => n.kind === 'mentor' && n.role === S.role); return { text: `Talk to <b>${m.name}</b> to begin your story.`, t: m }; }
  if (S.phase === 'results') return { text: 'You finished! Explore Rome and visit your classmates.', t: null };
  if (S.finished) return { text: 'Rome is saved! Take the <b>Final Exam</b>.', t: null, btn: 'quiz' };
  const need = needN();
  if (S.tesserae.length < need) {
    let best = null, bd = 1e9;
    for (const n of npcObjs) if (n.kind === 'loc' && !S.tesserae.includes(n.loc)) { const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; best = n; } }
    return { text: `Help people around Rome. Find the gold <b>!</b> markers. Tesserae: <b>${S.tesserae.length}/${need}</b><br><small>Nearest: ${best ? esc(best.name) + ' at ' + esc(LOCS[best.loc].name) : ''}</small>`, t: best };
  }
  if (!gateOpen) return { text: `You have ${S.tesserae.length} tesserae! Go east through the city gate and show them to <b>Titus</b> at the hill road.`, t: npcById('guard') };
  return { text: 'Follow the aqueduct east into the hills and find <b>Livia</b>, the water inspector.', t: npcById('finale') };
}
let objCache = '';
function renderObjective() {
  const box = $('#obj');
  if (!inWorld || !S) { box.classList.add('hidden'); return; }
  const o = objective(); if (!o) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  const html = o.text + (o.btn ? ` <button class="btn small" data-act="quiz">Start →</button>` : '');
  if (html !== objCache) { $('#otext').innerHTML = html; objCache = html; }
  const arr = $('#oarrow');
  if (o.t) {
    const d = Math.hypot(o.t.x - P.x, o.t.z - P.z), ty = Math.atan2(-(o.t.x - P.x), -(o.t.z - P.z));
    let rel = ty - P.yaw; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    arr.style.transform = `rotate(${-rel}rad)`; arr.classList.remove('hidden');
    $('#odist').textContent = d < 4 ? 'here' : Math.round(d) + ' m';
  } else { arr.classList.add('hidden'); $('#odist').textContent = ''; }
}

/* ===================== maps ===================== */
let mapImg = null; const MB = { x1: -160, x2: 345, z1: -125, z2: 162 }, MS = 2;
function buildMapImage() {
  const c = document.createElement('canvas'); c.width = (MB.x2 - MB.x1) * MS; c.height = (MB.z2 - MB.z1) * MS;
  const g = c.getContext('2d'), X = x => (x - MB.x1) * MS, Z = z => (z - MB.z1) * MS;
  g.fillStyle = '#b8c07e'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#dcc79f'; g.fillRect(X(-125), Z(-122), 275 * MS, 238 * MS);
  g.fillStyle = '#7fb6c6'; g.fillRect(X(-160), Z(-125), 34 * MS, c.height); g.fillRect(X(-160), Z(116), 300 * MS, 60 * MS); g.fillRect(X(336), Z(-125), 20 * MS, c.height);
  g.fillStyle = '#c9b07a'; const pr = world.pier; g.fillRect(X(pr.x1), Z(pr.z1), (pr.x2 - pr.x1) * MS, (pr.z2 - pr.z1) * MS);
  g.lineCap = 'round';
  for (const r of world.roads) { g.strokeStyle = r.dirt ? '#cdb184' : '#efe4cc'; g.lineWidth = r.w * MS; g.beginPath(); g.moveTo(X(r.x1), Z(r.z1)); g.lineTo(X(r.x2), Z(r.z2)); g.stroke(); }
  g.fillStyle = '#efe4cc'; g.fillRect(X(-37), Z(-20), 78 * MS, 40 * MS);
  g.fillStyle = '#e8d3a2'; g.fillRect(X(-46), Z(68), 132 * MS, 30 * MS);
  g.fillStyle = '#7ab04a'; g.fillRect(X(261), Z(7), 42 * MS, 26 * MS);
  for (const f of world.foot) {
    g.fillStyle = f.color || '#a7875f'; g.strokeStyle = f.color || '#a7875f';
    if (f.t === 'b') { g.save(); g.translate(X(f.x), Z(f.z)); g.rotate(-f.ry); g.fillRect(-f.w / 2 * MS, -f.d / 2 * MS, f.w * MS, f.d * MS); g.restore(); }
    else if (f.t === 'c') { g.beginPath(); g.arc(X(f.x), Z(f.z), f.r * MS, 0, 7); g.fill(); }
    else if (f.t === 'e') { g.beginPath(); g.ellipse(X(f.x), Z(f.z), f.rx * MS, f.rz * MS, 0, 0, 7); g.fill(); g.fillStyle = '#d9c08f'; g.beginPath(); g.ellipse(X(f.x), Z(f.z), (f.rx - 9) * MS, (f.rz - 9) * MS, 0, 0, 7); g.fill(); }
    else if (f.t === 'arc') { g.lineWidth = 8 * MS; g.beginPath(); g.arc(X(f.x), Z(f.z), f.r * MS, Math.PI, 2 * Math.PI); g.stroke(); }
  }
  g.strokeStyle = '#a77546'; g.lineWidth = 3 * MS; g.setLineDash([2 * MS, 2 * MS]); g.beginPath(); g.moveTo(X(134), Z(-30)); g.lineTo(X(336), Z(-30)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#7a5a3a'; g.lineWidth = 1.2 * MS; g.beginPath(); g.moveTo(X(210), Z(-125)); g.lineTo(X(210), Z(-4)); g.moveTo(X(210), Z(4)); g.lineTo(X(210), Z(162)); g.stroke();
  mapImg = c;
}
function mapIcons() {
  const list = [];
  for (const n of npcObjs) {
    const k = npcState(n); if (!k) continue;
    const icon = n.kind === 'loc' ? LOCS[n.loc].icon : n.kind === 'forge' ? '⚒️' : n.kind === 'guard' ? '🛡️' : n.kind === 'finale' ? '⛰️' : '❗';
    list.push({ x: n.x, z: n.z, icon, k, label: n.kind === 'loc' ? LOCS[n.loc].name : n.kind === 'mentor' ? n.name : n.title });
  }
  return list;
}
function drawMarker(g, x, y, icon, k, scale = 1) {
  const col = { quest: '#f2b632', done: '#3f9a4b', forge: '#d96a2b', locked: '#8a8a8a' }[k] || '#4b8fb5';
  g.fillStyle = col; g.beginPath(); g.arc(x, y, 11 * scale, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  g.font = `${13 * scale}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k === 'done' ? '✓' : icon, x, y + 1);
}
function drawArrow(g, x, y, yaw, size, col = '#b3261e') {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), ang = Math.atan2(fz, fx);
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(size, 0); g.lineTo(-size * 0.7, size * 0.65); g.lineTo(-size * 0.35, 0); g.lineTo(-size * 0.7, -size * 0.65); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function drawMini() {
  const c = $('#mini'); if (!inWorld || !mapImg) { c.classList.add('hidden'); return; }
  c.classList.remove('hidden');
  const g = c.getContext('2d'), W = c.width, span = 130, k = W / span;
  g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.clip();
  g.fillStyle = '#b8c07e'; g.fillRect(0, 0, W, W);
  g.drawImage(mapImg, (P.x - span / 2 - MB.x1) * MS, (P.z - span / 2 - MB.z1) * MS, span * MS, span * MS, 0, 0, W, W);
  for (const a of others.values()) { const x = W / 2 + (a.p.position.x - P.x) * k, y = W / 2 + (a.p.position.z - P.z) * k; g.fillStyle = '#1d6c80'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
  for (const m of mapIcons()) {
    let x = (m.x - P.x) * k, y = (m.z - P.z) * k; const d = Math.hypot(x, y), R = W / 2 - 14;
    if (d > R) { if (m.k !== 'quest') continue; x = x / d * R; y = y / d * R; }
    drawMarker(g, W / 2 + x, W / 2 + y, m.icon, m.k, 0.85);
  }
  drawArrow(g, W / 2, W / 2, P.yaw, 10);
  g.restore();
  g.strokeStyle = '#3a2519'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.stroke();
  g.fillStyle = '#3a2519'; g.font = 'bold 13px Georgia'; g.textAlign = 'center'; g.fillText('N', W / 2, 14);
}
function toggleMap(open) {
  mapOpen = open; $('#mapov').classList.toggle('hidden', !open);
  if (open) { releaseMouse(); drawBigMap(); }
  updatePlayOverlay();
}
function drawBigMap() {
  const c = $('#bigmap'), g = c.getContext('2d');
  c.width = mapImg.width; c.height = mapImg.height;
  g.drawImage(mapImg, 0, 0);
  const X = x => (x - MB.x1) * MS, Z = z => (z - MB.z1) * MS;
  g.font = 'italic bold 22px Georgia'; g.textAlign = 'center'; g.fillStyle = '#2f5f6f';
  g.fillText('Tiber River', X(-143), Z(-90)); g.fillText('The Sea', X(-60), Z(140)); g.fillText('Anio River', X(326), Z(120));
  g.fillStyle = '#5a3a22'; g.font = 'bold 18px Georgia';
  for (const [k, pl] of Object.entries(world.places)) if (!['forge', 'checkpoint'].includes(k) && !LOCS[k] && k !== 'finale') g.fillText(pl.name, X(pl.x), Z(pl.z) + 4);
  for (const m of mapIcons()) { drawMarker(g, X(m.x), Z(m.z), m.icon, m.k, 1.6); g.font = 'bold 17px Georgia'; g.fillStyle = '#2f2118'; g.strokeStyle = '#fff6df'; g.lineWidth = 4; g.strokeText(m.label, X(m.x), Z(m.z) + 34); g.fillText(m.label, X(m.x), Z(m.z) + 34); }
  for (const a of others.values()) { g.fillStyle = '#1d6c80'; g.beginPath(); g.arc(X(a.p.position.x), Z(a.p.position.z), 6, 0, 7); g.fill(); }
  drawArrow(g, X(P.x), Z(P.z), P.yaw, 16);
  $('#maplegend').innerHTML = `🔴 You · <span style="color:#1d6c80">●</span> Classmates · <span style="color:#c08a1e">●</span> People who need help · <span style="color:#3f9a4b">●</span> Done`;
}

/* ===================== talking ===================== */
let target = null;
function findTarget() {
  if (!canMove()) { target = null; return; }
  let best = null, bd = 3.8;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  for (const n of npcObjs) {
    const dx = n.x - P.x, dz = n.z - P.z, d = Math.hypot(dx, dz);
    if (d < bd && (d < 1.6 || (dx * fx + dz * fz) / d > 0.35)) { bd = d; best = n; }
  }
  target = best;
}
function renderPrompt() {
  const el = $('#prompt');
  if (!target || !canMove()) { el.classList.add('hidden'); $('#talkbtn').classList.add('hidden'); return; }
  el.innerHTML = `<kbd>E</kbd> Talk to <b>${esc(target.name)}</b>`; el.classList.remove('hidden');
  if (isTouch) $('#talkbtn').classList.remove('hidden');
}
function talkTo(n) {
  if (!S) return;
  const mentor = npcObjs.find(m => m.kind === 'mentor' && m.role === S.role);
  if (n.kind === 'mentor') {
    if (n.role !== S.role) return speech(n.name, n.other);
    if (!S.prologueDone) return openScene('prologue');
    return speech(n.name, 'Go on, my friend. Rome needs you! Look for the gold markers on your map.');
  }
  if (!S.prologueDone) return speech(n.name, `Hello! You should talk to ${mentor.name} first. Look for the gold ! nearby.`);
  if (n.kind === 'loc') {
    if (S.tesserae.includes(n.loc)) return speech(n.name, `Thank you again for your help, ${S.name}! Try somewhere new.`);
    return openScene('loc', n.loc);
  }
  if (n.kind === 'forge') return startForge();
  if (n.kind === 'guard') {
    if (S.tesserae.length >= needN()) {
      if (!gateOpen) { gateOpen = true; S.gateOpen = true; store(); world.setFenceOpen(true); refreshMarkers(); }
      return speech(n.name, `${S.tesserae.length} tesserae! You have earned Rome's trust. The road to the hills is open. Follow the aqueduct east!`);
    }
    return speech(n.name, `Halt! Only citizens with ${needN()} tesserae may take the hill road. You have ${S.tesserae.length}. Help more people in the city first.`);
  }
  if (n.kind === 'finale') {
    if (S.finished) return speech(n.name, 'The water is flowing again, thanks to you!');
    return openScene('finale');
  }
}

/* ===================== story panel ===================== */
const sceneKey = () => S.phase === 'loc' ? S.loc : S.phase;
function curScene() { if (S.phase === 'prologue') return ROLES[S.role].prologue; if (S.phase === 'finale') return FINALE; return LOCS[S.loc]; }
const isBonus = () => S.phase === 'loc' && ROLES[S.role].bonus === S.loc;
function speakerFor() {
  if (S.phase === 'prologue') return npcObjs.find(n => n.kind === 'mentor' && n.role === S.role);
  if (S.phase === 'finale') return npcById('finale');
  if (S.phase === 'forge') return npcById('forge');
  return npcObjs.find(n => n.loc === S.loc);
}
function openScene(kind, loc) {
  S.phase = kind; S.loc = loc || null;
  S.prog = S.prog || {};
  S.step = S.prog[sceneKey()] || 0; S.answered = null; S.order = null; S.hintShown = false;
  store(); emit({ t: 'go', phase: S.phase, loc: S.loc });
  showPanel();
}
function showPanel() {
  panelOpen = true; releaseMouse(); keysOff();
  const n = speakerFor(); if (n) faceToward(n.x, n.z);
  $('#panel').classList.remove('hidden'); renderPanel(); updatePlayOverlay();
}
function keysOff() { for (const k in keys) keys[k] = false; touchMove.x = touchMove.y = 0; }
function closePanel(silent) {
  if (!panelOpen) return;
  if (['prologue', 'loc', 'finale'].includes(S.phase)) {
    if (S.answered) nextStep(true);
    S.prog[sceneKey()] = S.step;
    if (S.phase === 'finale' && S.finished) { panelOpen = false; $('#panel').classList.add('hidden'); return showEnding(); }
  }
  panelOpen = false; $('#panel').classList.add('hidden');
  if (!['quiz', 'results', 'ending'].includes(S.phase)) S.phase = 'map';
  store(); emit({ t: 'go', phase: S.phase }); refreshMarkers(); renderHUD(); updatePlayOverlay();
  if (!silent && supportsLock && !isTouch) grabMouse();
}
function renderPanel() {
  if (S.phase === 'forge') return renderForge();
  const sc = curScene(), n = sc.ch.length, sp = speakerFor();
  $('#phead').innerHTML = `<span class="pic">${sc.icon}</span><div><b>${esc(sp ? sp.name : sc.name)}</b><small>${esc(sp ? sp.title : '')} · ${esc(sc.name)}</small></div>
    <div class="dots">${sc.ch.map((_, i) => `<i class="${i < S.step ? 'on' : i === S.step ? 'cur' : ''}"></i>`).join('')}</div>
    <button class="btn ghost small" data-act="close">${S.step >= n ? 'Close' : 'Walk away'} <kbd>Esc</kbd></button>`;
  let h = '';
  if (S.step >= n) h = completeHTML(sc);
  else {
    const ch = sc.ch[S.step];
    if (S.step === 0) h += `<p class="intro">${esc(sc.intro)}</p>`;
    if (isBonus()) h += `<p class="bonus">⭐ Your role earns <b>double Fama</b> here!</p>`;
    if (!S.order) { S.order = shuffle([0, 1, 2, 3]); store(); }
    h += `<div class="say">${hl(ch.say)}</div><div class="q">${esc(ch.q)}</div>`;
    const L = 'ABCD';
    if (!S.answered) {
      h += `<div class="choices">${S.order.map((ai, k) => `<button class="choice" data-act="choose" data-a="${ai}"><span class="lt">${L[k]}</span><span>${esc(ch.a[ai])}</span></button>`).join('')}</div>
        <div class="tools"><button class="btn ghost small" data-act="hint" ${S.hintShown || S.denarii < 3 ? 'disabled' : ''}>💡 Hint (3 denarii)</button>
        <button class="btn ghost small" data-act="codex">📜 Codex</button><span class="small">Press A, B, C or D</span></div>
        ${S.hintShown ? `<p class="hintbox">💡 Other words with the same root: <b>${hintWords(ch).join(', ')}</b>. What do they have in common?</p>` : ''}`;
    } else {
      const ok = S.answered.ok, RT = ROOTS[ch.r];
      h += `<div class="choices">${S.order.map((ai, k) => `<button class="choice ${ai === 0 ? 'right' : ''} ${ai === S.answered.pick && !ok ? 'wrong' : ''}" disabled><span class="lt">${L[k]}</span><span>${esc(ch.a[ai])}</span></button>`).join('')}</div>
        <div class="fb ${ok ? 'good' : 'bad'}"><p class="verdict">${ok ? '✔ Correct!' : '✘ Not quite.'}<span class="reward">${ok ? `+${S.answered.fama} Fama · +5 denarii` : '−2 denarii'}</span></p>
        <p>${hl(ok ? ch.ok : ch.no)}</p><p class="ex">${ch.ex}</p>
        <span class="breakdown">Root: <b>${RT.root}</b> = “${RT.meaning}” · also in: ${RT.words.join(', ')}</span></div>
        <button class="btn big" data-act="next">Continue <kbd>Enter</kbd></button>`;
    }
  }
  $('#pbody').innerHTML = h; $('#pbody').scrollTop = 0;
}
function hintWords(ch) { const w = ch.w.toLowerCase(); return ROOTS[ch.r].words.filter(x => !w.includes(x) && !x.includes(w)).slice(0, 2); }
function completeHTML(sc) {
  if (S.phase === 'prologue') return `<h3>Your journey begins!</h3>
    <p>Rome's water has stopped, and someone is behind it. Walk around the city and help the people who have a <b style="color:#c08a1e">gold !</b> over their heads. Each one gives you a <b>tessera</b> (a small clay token) and a <b>clue</b>.</p>
    <p>Collect <b>${needN()} tesserae</b>, then take the hill road east to find out who stopped the water. Your map (press <kbd>M</kbd>) shows where everyone is.</p>
    <button class="btn big" data-act="close">Start exploring →</button>`;
  if (S.phase === 'finale') return `<h3>💧 The water is flowing!</h3><p>The illegal pipe is gone and the blockage is cleared. Fresh water rushes down the aqueduct toward Rome.</p>
    <div class="fact">🏛️ <b>Did you know?</b> ${sc.fact}</div><button class="btn big" data-act="close">See how your story ends →</button>`;
  return `<div class="token">🧩</div><h3 class="center">You earned a tessera from ${sc.name}!</h3>
    <div class="clue">🔍 <b>Clue:</b> ${esc(sc.clue)}</div><div class="fact">🏛️ <b>Did you know?</b> ${sc.fact}</div>
    <button class="btn big" data-act="close">Back to exploring →</button>`;
}
function choose(ai) {
  if (S.answered) return;
  const ch = curScene().ch[S.step], ok = ai === 0;
  let fama = 0; S.attempts++;
  if (ok) { fama = isBonus() ? 20 : 10; if (S.hintShown) fama = Math.ceil(fama / 2); S.fama += fama; S.denarii += 5; S.correct++; S.rightR[ch.r] = (S.rightR[ch.r] || 0) + 1; }
  else { S.denarii = Math.max(0, S.denarii - 2); S.missed[ch.r] = (S.missed[ch.r] || 0) + 1; }
  const isNew = !S.roots[ch.r]; S.roots[ch.r] = true;
  S.answered = { pick: ai, ok, fama };
  store(); emit({ t: 'ans', r: ch.r, ok, w: ch.w }); renderPanel(); renderHUD();
  if (isNew) setTimeout(() => toast(`📜 New root in your Codex: ${ROOTS[ch.r].root} = “${ROOTS[ch.r].meaning}”`), 300);
}
function nextStep(quiet) {
  const sc = curScene();
  S.step++; S.answered = null; S.order = null; S.hintShown = false;
  if (S.step >= sc.ch.length) {
    if (S.phase === 'prologue') S.prologueDone = true;
    if (S.phase === 'loc' && !S.tesserae.includes(S.loc)) { S.tesserae.push(S.loc); S.clues.push(sc.clue); emit({ t: 'done', loc: S.loc }); }
    if (S.phase === 'finale' && !S.finished) { S.finished = true; emit({ t: 'finale' }); world.setWater(srv.water || 0, true); }
  }
  S.prog[sceneKey()] = S.step;
  store(); emit({ t: 'go', phase: S.phase, loc: S.loc });
  if (!quiet) { renderPanel(); renderHUD(); refreshMarkers(); }
}
function useHint() { if (S.hintShown || S.denarii < 3) return; S.denarii -= 3; S.hints++; S.hintShown = true; store(); renderPanel(); renderHUD(); }
function panelKey(e, k) {
  if (k === 'escape') { e.preventDefault(); return closePanel(); }
  if (S.phase === 'forge') {
    if (k === 'backspace') { e.preventDefault(); return forgeUndo(); }
    if (k === 'enter') { const b = document.querySelector('#pbody [data-act=fforge]:not([disabled]), #pbody [data-act=fnext], #pbody [data-act=close]'); if (b) b.click(); }
    return;
  }
  const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
  if (k in map && !S.answered && S.order) { const btn = document.querySelectorAll('#pbody [data-act=choose]')[map[k]]; if (btn) btn.click(); return; }
  if ((k === 'enter' || k === ' ') && (S.answered || S.step >= curScene().ch.length)) { e.preventDefault(); const b = document.querySelector('#pbody [data-act=next], #pbody [data-act=close]'); if (b) b.click(); }
}

/* ===================== word forge ===================== */
const partKind = p => PREFIXES.includes(p) ? 'prefix' : SUFFIXES.includes(p) ? 'suffix' : 'root';
const allRootParts = () => [...new Set(FORGE.flatMap(f => f.p.filter(p => partKind(p) === 'root')))];
function makeTiles(f) { const t = f.p.slice(); t.push(pick(PREFIXES.filter(x => !t.includes(x))), pick(allRootParts().filter(x => !t.includes(x))), pick(SUFFIXES.filter(x => !t.includes(x)))); return shuffle(t); }
function startForge() {
  const fresh = FORGE.map((_, i) => i).filter(i => !S.forgeWords.includes(i));
  const words = shuffle(fresh.length >= 5 ? fresh : FORGE.map((_, i) => i)).slice(0, 5);
  S.forge = { words, i: 0, built: [], tiles: makeTiles(FORGE[words[0]]), result: null, score: 0 };
  S.phase = 'forge'; store(); emit({ t: 'go', phase: 'forge' }); showPanel();
}
function renderForge() {
  const F = S.forge;
  $('#phead').innerHTML = `<span class="pic">⚒️</span><div><b>Faber</b><small>Smith · The Word Forge</small></div>
    <div class="dots">${F.words.map((_, i) => `<i class="${i < F.i ? 'on' : i === F.i ? 'cur' : ''}"></i>`).join('')}</div>
    <button class="btn ghost small" data-act="close">Leave <kbd>Esc</kbd></button>`;
  let h = '';
  if (F.i >= F.words.length) {
    h = `<h3>The forge cools down.</h3><p>You forged <b>${F.score} of ${F.words.length}</b> words and earned <b>${F.score * 3} denarii</b> and <b>${F.score * 4} Fama</b>.</p>
      <div class="row"><button class="btn big" data-act="close">Back to exploring →</button><button class="btn big ghost" data-act="forgeagain">Forge 5 more</button></div>`;
  } else {
    const f = FORGE[F.words[F.i]];
    h = `<p class="intro">“Words are built like walls,” says Faber, “one piece at a time.” Click the pieces in order to build a word with this meaning.</p>
      <div class="legend"><span class="piece prefix">prefix</span><span class="piece root">root</span><span class="piece suffix">suffix</span></div>
      <div class="def">Meaning: <b>${esc(f.d)}</b></div>
      <div class="anvil">${F.built.length ? F.built.map(k => `<span class="piece ${partKind(F.tiles[k])}">${esc(F.tiles[k])}</span>`).join('') : '<span class="ph">Your word appears here…</span>'}</div>`;
    if (!F.result) {
      h += `<div class="tiles">${F.tiles.map((t, k) => `<button class="tile ${partKind(t)}" data-act="tile" data-t="${k}" ${F.built.includes(k) ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>
        <div class="row"><button class="btn ghost" data-act="fundo">↶ Undo</button><button class="btn" data-act="fforge" ${F.built.length ? '' : 'disabled'}>🔨 Forge it!</button></div>`;
    } else {
      const ok = F.result === 'ok';
      h += `<div class="fb ${ok ? 'good' : 'bad'}"><p class="verdict">${ok ? '✔ Perfectly forged!' : '✘ That word cracked.'}<span class="reward">${ok ? '+4 Fama · +3 denarii' : ''}</span></p>
        <p>The word is <b style="font-size:22px">${f.p.join('')}</b>: ${f.g.map(esc).join(' + ')}</p></div>
        <button class="btn big" data-act="fnext">${F.i + 1 < F.words.length ? 'Next word' : 'Finish'} <kbd>Enter</kbd></button>`;
    }
  }
  $('#pbody').innerHTML = h;
}
function forgeIt() {
  const F = S.forge, f = FORGE[F.words[F.i]], ok = F.built.map(k => F.tiles[k]).join('') === f.p.join('');
  F.result = ok ? 'ok' : 'no'; S.forgeTries++;
  if (ok) { F.score++; S.forgeRight++; S.fama += 4; S.denarii += 3; if (!S.forgeWords.includes(F.words[F.i])) S.forgeWords.push(F.words[F.i]); }
  store(); emit({ t: 'forge', ok, w: f.p.join('') }); renderForge(); renderHUD();
}
function forgeNext() { const F = S.forge; F.i++; F.built = []; F.result = null; if (F.i < F.words.length) F.tiles = makeTiles(FORGE[F.words[F.i]]); store(); renderForge(); }
function forgeUndo() { if (S.forge && !S.forge.result) { S.forge.built.pop(); store(); renderForge(); } }

/* ===================== full screens ===================== */
function showScreen(html, cls = '') { screenOpen = true; releaseMouse(); keysOff(); const s = $('#screen'); s.className = cls; $('#sbody').innerHTML = html; s.classList.remove('hidden'); updatePlayOverlay(); }
function hideScreen() { screenOpen = false; $('#screen').classList.add('hidden'); updatePlayOverlay(); }
function screenKey(e, k) {
  if (S && S.phase === 'quiz') {
    const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
    if (k in map && S.quiz && S.quiz.pick === null) return quizPick(map[k]);
    if ((k === 'enter' || k === ' ') && S.quiz && S.quiz.pick !== null) { e.preventDefault(); return quizNext(); }
  }
}
function onEnterInInput(e) { if (e.target.id === 'jname' || e.target.id === 'jcode') { online ? doJoin() : doPractice(); } }

function viewJoin(msg) {
  inWorld = false;
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  showScreen(`<div class="card pad joincard">
    <h1 class="title">Roots of Rome</h1><p class="sub">A Latin root word adventure in 3D</p>
    ${msg ? `<p class="notice">${esc(msg)}</p>` : ''}
    ${!glOK ? `<p class="notice">This computer can't show 3D graphics. Use <a href="classic.html${code ? '?code=' + code : ''}">Classic mode</a> instead. Your progress works in both.</p>` : ''}
    ${online ? `<label>Class code<input id="jcode" maxlength="6" autocomplete="off" placeholder="ABCD" value="${esc(code)}" style="text-transform:uppercase;letter-spacing:.2em"></label>
      <label>Your name<input id="jname" maxlength="24" autocomplete="off" placeholder="First name + last initial"></label>
      <button class="btn big" data-act="join" ${glOK ? '' : 'disabled'}>Enter Rome →</button>
      <p class="small">No code? <a href="#" data-act="practice">Practice on your own</a> (your teacher won't see this score).</p>`
    : `<p class="small">No class server was found, so this is <b>practice mode</b>. Your results stay on this computer.</p>
      <label>Your name<input id="jname" maxlength="24" autocomplete="off" placeholder="Your name"></label>
      <button class="btn big" data-act="practice" ${glOK ? '' : 'disabled'}>Start →</button>`}
    <p class="small">Slow computer? Try <a href="classic.html${code ? '?code=' + code : ''}">Classic mode</a> (2D).</p></div>`, 'join');
  setTimeout(() => { const f = $('#jcode') && !code ? $('#jcode') : $('#jname'); if (f) f.focus(); }, 50);
}
function newState(name, role, extra) {
  return Object.assign({ v: 1, name, role, practice: true, code: null, id: null, period: 'Practice', phase: 'role', loc: null, step: 0, answered: null, order: null, hintShown: false, revealed: false,
    denarii: 20, fama: 0, correct: 0, attempts: 0, hints: 0, tesserae: [], clues: [], roots: {}, missed: {}, rightR: {}, forge: null, forgeWords: [], forgeRight: 0, forgeTries: 0,
    quiz: null, finished: false, seenMs: 0, started: Date.now(), prologueDone: false, prog: {}, pos: null }, extra || {});
}
function fixState() {
  S.rightR = S.rightR || {}; S.prog = S.prog || {}; S.missed = S.missed || {}; S.roots = S.roots || {};
  if (S.prologueDone === undefined) S.prologueDone = !['role', 'prologue'].includes(S.phase) || (S.attempts || 0) >= 2;
}
async function doJoin() {
  const code = ($('#jcode').value || '').trim().toUpperCase(), name = ($('#jname').value || '').trim();
  if (!code || !name) return toast('Type your class code and your name.');
  try {
    const j = await api('/api/join', { code, name });
    if (j.state && j.state.role) { S = j.state; Object.assign(S, { id: j.id, code: j.code, period: j.period, practice: false }); }
    else S = newState(j.name, j.role, { practice: false, code: j.code, id: j.id, period: j.period });
    fixState(); srv.need = j.need || 5; store(); route(); sync();
  } catch (e) { toast(e.message || 'Could not join. Check the code.'); }
}
function doPractice() { const n = $('#jname'); S = newState((n && n.value.trim()) || 'Traveler', pick(Object.keys(ROLES))); store(); route(); }

function viewRole() {
  const R = ROLES[S.role];
  showScreen(`<div class="card pad center rolecard">
    <p class="eyebrow">${S.revealed ? 'Your role' : 'Fortuna is choosing your role…'}</p>
    <div class="role-icon" id="ricon">${R.icon}</div><h2 id="rtitle">${R.title}</h2><p class="cls" id="rcls">Social class: ${R.cls}</p>
    <div id="rbody" class="${S.revealed ? '' : 'hidden'}">
      <p style="text-align:left">${esc(R.intro)}</p><p class="goal"><b>Your goal:</b> ${esc(R.goal)}</p>
      <p class="small">⭐ Role bonus: double Fama at <b>${LOCS[R.bonus].name}</b>.${!S.practice ? ` · Class: <b>${esc(S.period)}</b>` : ''}</p>
      <div class="controls"><b>How to play</b><br>
        <kbd>W A S D</kbd> or arrow keys to walk · <b>mouse</b> to look · <kbd>Shift</kbd> to run<br>
        <kbd>E</kbd> or click to talk · <kbd>M</kbd> map · <kbd>C</kbd> Codex · <kbd>Esc</kbd> frees your mouse</div>
      <button class="btn big" data-act="begin">Enter Rome →</button></div></div>`, 'role');
  if (!S.revealed) {
    const ks = Object.keys(ROLES); let i = 0, n = 0; clearInterval(spinTimer);
    spinTimer = setInterval(() => {
      const k = ks[i++ % ks.length]; $('#ricon').textContent = ROLES[k].icon; $('#rtitle').textContent = ROLES[k].title; $('#rcls').textContent = 'Social class: ' + ROLES[k].cls;
      if (++n > 18) { clearInterval(spinTimer); S.revealed = true; store(); viewRole(); renderHUD(); }
    }, 95);
  }
}
function enterWorld(fresh) {
  hideScreen(); inWorld = true;
  if (fresh || !S.pos) { const sp = SPAWN[S.role]; P.x = sp[0]; P.z = sp[1]; const m = npcObjs.find(n => n.kind === 'mentor' && n.role === S.role); faceToward(m.x, m.z); }
  else { P.x = S.pos.x; P.z = S.pos.z; P.yaw = S.pos.yaw || 0; P.pitch = 0; }
  if (!['loc', 'prologue', 'finale', 'forge', 'quiz', 'results', 'ending'].includes(S.phase)) S.phase = 'map';
  store(); emit({ t: 'go', phase: S.phase });
  gateOpen = S.tesserae.length >= needN() && (S.gateOpen || S.finished); world.setFenceOpen(gateOpen);
  world.setWater(srv.water || 0, S.finished);
  refreshMarkers(); renderHUD(); renderMeter(); renderNews(); $('#hud').classList.remove('hidden');
  fpsCheck = { t: 0, frames: 0, done: quality === 'low' || !!lsGet(QKEY + '.chosen') };
  if (['prologue', 'loc', 'finale'].includes(S.phase)) showPanel();
  else if (S.phase === 'forge' && S.forge) showPanel();
  else if (S.phase === 'ending') showEnding();
  else if (S.phase === 'quiz') { viewQuiz(); }
  else if (S.phase === 'results') viewResults();
  updatePlayOverlay();
  if (fresh) setTimeout(() => speech(npcObjs.find(n => n.kind === 'mentor' && n.role === S.role).name, `${S.name}! Over here! Come talk to me (walk close and press E).`, 7000), 600);
}

function acc() { return S.attempts ? S.correct / S.attempts : 0; }
function rank() { const a = acc(); return RANKS.find(r => a >= r.min); }
function showEnding() {
  S.phase = 'ending'; store(); emit({ t: 'go', phase: 'ending' });
  const R = ROLES[S.role], rk = rank();
  showScreen(`<div class="card pad"><p class="eyebrow">The end of your story</p><h2>${R.icon} ${R.title}: Rome is saved!</h2>
    <p>${esc(R.ending)}</p><p class="rank">${rk.title}</p><p>${esc(rk.msg)}</p>
    <p class="small">Story answers: ${S.correct} of ${S.attempts} correct (${Math.round(acc() * 100)}%)</p>
    <h3>One last challenge</h3><p>Every Roman official had to pass an exam. Show what you've learned in a <b>10-question Final Exam</b>.</p>
    <button class="btn big" data-act="quiz">Take the Final Exam →</button></div>`);
}
function makeQuiz() {
  const keys2 = Object.keys(ROOTS), seen = shuffle(keys2.filter(k => S.roots[k])), unseen = shuffle(keys2.filter(k => !S.roots[k]));
  return shuffle(seen.concat(unseen).slice(0, 10)).map((k, i) => {
    const R = ROOTS[k], oth = shuffle(keys2.filter(x => x !== k)).slice(0, 3), type = i % 3; let q, opts;
    if (type === 0) { q = `What does the Latin root <b>${R.root}</b> mean?`; opts = [R.meaning].concat(oth.map(o => ROOTS[o].meaning)); }
    else if (type === 1) { q = `Which word comes from a root that means “${R.meaning}”?`; opts = [pick(R.words.filter(w => !QUIZ_SKIP.includes(w)))].concat(oth.map(o => pick(ROOTS[o].words.filter(w => !QUIZ_SKIP.includes(w))))); }
    else { q = `Which Latin root means “${R.meaning}”?`; opts = [R.root].concat(oth.map(o => ROOTS[o].root)); }
    const order = shuffle([0, 1, 2, 3]); return { k, q, opts: order.map(o => opts[o]), ans: order.indexOf(0) };
  });
}
function startQuiz() { if (!S.quiz || S.quiz.done) S.quiz = { qs: makeQuiz(), i: 0, score: 0, pick: null, done: false }; S.phase = 'quiz'; store(); emit({ t: 'go', phase: 'quiz' }); viewQuiz(); }
function viewQuiz() {
  const Q = S.quiz; if (!Q) return startQuiz();
  const it = Q.qs[Q.i], R = ROOTS[it.k], L = 'ABCD';
  let h = `<div class="card pad"><div class="qhead"><h2>📝 Final Exam</h2><span class="chip light">Question ${Q.i + 1} of ${Q.qs.length} · Score ${Q.score}</span></div>
    <div class="prog"><span style="width:${(Q.i / Q.qs.length) * 100}%"></span></div><div class="q big">${it.q}</div>`;
  if (Q.pick === null) h += `<div class="choices">${it.opts.map((o, k) => `<button class="choice" data-act="qpick" data-q="${k}"><span class="lt">${L[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
  else {
    const ok = Q.pick === it.ans;
    h += `<div class="choices">${it.opts.map((o, k) => `<button class="choice ${k === it.ans ? 'right' : ''} ${k === Q.pick && !ok ? 'wrong' : ''}" disabled><span class="lt">${L[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="fb ${ok ? 'good' : 'bad'}"><p class="verdict">${ok ? '✔ Correct!' : '✘ Not quite.'}</p><p><b>${R.root}</b> means “${R.meaning}” · ${R.words.join(', ')}</p></div>
      <button class="btn big" data-act="qnext">${Q.i + 1 < Q.qs.length ? 'Next question' : 'See my results'} <kbd>Enter</kbd></button>`;
  }
  showScreen(h + '</div>');
}
function quizPick(k) { const Q = S.quiz; if (Q.pick !== null) return; Q.pick = k; const it = Q.qs[Q.i]; if (k === it.ans) { Q.score++; S.rightR[it.k] = (S.rightR[it.k] || 0) + 1; } else S.missed[it.k] = (S.missed[it.k] || 0) + 1; S.roots[it.k] = true; store(); viewQuiz(); }
function quizNext() { const Q = S.quiz; Q.i++; Q.pick = null; if (Q.i >= Q.qs.length) { Q.done = true; emit({ t: 'quiz', score: Q.score, total: Q.qs.length }); return finishGame(); } store(); viewQuiz(); }
function finishGame() { S.phase = 'results'; if (!S.endedAt) S.endedAt = Date.now(); store(); emit({ t: 'go', phase: 'results' }); renderHUD(); viewResults(); }
const missedList = () => Object.entries(S.missed).sort((a, b) => b[1] - a[1]).map(([k]) => `${ROOTS[k].root} (${ROOTS[k].meaning})`);
function resultsText() {
  const R = ROLES[S.role], Q = S.quiz;
  return ['Roots of Rome — Results', `Name: ${S.name}`, `Class period: ${S.period}`, `Role: ${R.title} (${R.cls})`, `Rank: ${rank().title}`,
    `Story answers: ${S.correct}/${S.attempts} correct (${Math.round(acc() * 100)}%)`, `Final Exam: ${Q && Q.done ? Q.score + '/' + Q.qs.length : 'not taken'}`,
    `Fama: ${S.fama} | Denarii: ${S.denarii} | Tesserae: ${S.tesserae.length} | Word Forge words: ${S.forgeRight}`, `Roots discovered: ${rootCount()}/26`,
    `Roots to review: ${missedList().join(', ') || 'none!'}`, `Date: ${new Date().toLocaleString()}`].join('\n');
}
function viewResults() {
  const R = ROLES[S.role], Q = S.quiz, miss = missedList();
  showScreen(`<div class="card pad"><p class="eyebrow">Official record · ${esc(S.practice ? 'Practice' : S.period)}</p>
    <h2>${R.icon} ${esc(S.name)}, ${R.title}</h2><p class="rank">${rank().title}</p>
    <div class="statgrid">
      <div class="stat"><b>${S.correct}/${S.attempts}</b><span>story answers correct</span></div><div class="stat"><b>${Q && Q.done ? Q.score + '/' + Q.qs.length : '—'}</b><span>Final Exam</span></div>
      <div class="stat"><b>${rootCount()}/26</b><span>roots discovered</span></div><div class="stat"><b>${S.tesserae.length}</b><span>tesserae</span></div>
      <div class="stat"><b>${S.fama}</b><span>Fama</span></div><div class="stat"><b>${S.forgeRight}</b><span>words forged</span></div></div>
    <h3>Roots to review</h3><p>${miss.length ? esc(miss.join(', ')) : 'None! You got every root right. Optime! (Excellent!)'}</p>
    <p class="small">${S.practice ? 'Practice mode: these results were not sent to a teacher.' : '✔ Your results were sent to your teacher automatically.'}</p>
    <div class="row left"><button class="btn" data-act="copy">📋 Copy my results</button><button class="btn ghost" data-act="codex">📜 Review my Codex</button>
      <button class="btn ghost" data-act="explore">🚶 Keep exploring Rome</button>${S.practice ? '<button class="btn ghost" data-act="restart">↻ Play again</button>' : ''}</div></div>`);
}

/* ===================== codex & settings ===================== */
function openCodex() {
  if (!S) return; codexOpen = true; releaseMouse(); keysOff();
  $('#codex').innerHTML = `<div class="card pad" data-stop="1"><div class="qhead"><h2>📜 Your Codex of Roots</h2><button class="btn ghost small" data-act="closecodex">✕ Close <kbd>C</kbd></button></div>
    <p class="small">You have discovered <b>${rootCount()} of 26</b> roots. Answer challenges to discover more.</p>
    <div class="codexgrid">${Object.keys(ROOTS).sort().map(k => { const R = ROOTS[k]; return S.roots[k] ? `<div class="cx"><b>${R.root}</b> <span class="m">= ${R.meaning}</span><div class="w">${R.words.join(', ')}</div>${S.missed[k] ? '<div class="w review">review this one</div>' : ''}</div>` : '<div class="cx lock">🔒</div>'; }).join('')}</div></div>`;
  $('#codex').classList.remove('hidden'); updatePlayOverlay();
}
function closeCodex() { codexOpen = false; $('#codex').classList.add('hidden'); updatePlayOverlay(); if (panelOpen || screenOpen) return; }
function openSettings() {
  codexOpen = true; releaseMouse();
  $('#codex').innerHTML = `<div class="card pad" data-stop="1" style="max-width:560px"><div class="qhead"><h2>⚙️ Settings & help</h2><button class="btn ghost small" data-act="closecodex">✕ Close</button></div>
    <label>Graphics</label><div class="row left"><button class="btn ${quality === 'high' ? '' : 'ghost'}" data-act="q-high">Pretty</button><button class="btn ${quality === 'medium' ? '' : 'ghost'}" data-act="q-medium">Balanced</button><button class="btn ${quality === 'low' ? '' : 'ghost'}" data-act="q-low">Fast</button></div>
    <p class="small">Pretty looks the most real but needs a strong computer. The game switches down by itself if it gets slow.</p>
    <label>Mouse speed</label><input type="range" min="0.3" max="2.5" step="0.1" value="${sens}" id="sens">
    <h3>Controls</h3><p><kbd>W A S D</kbd> / arrows: walk · mouse: look · <kbd>Shift</kbd>: run · <kbd>E</kbd> or click: talk · <kbd>M</kbd>: map · <kbd>C</kbd>: Codex · <kbd>R</kbd>: back to start · <kbd>Esc</kbd>: free the mouse</p>
    <p class="small">Stuck or lost? Press <kbd>R</kbd> to go back to your starting point.</p>
    <p class="small">Computer running slowly? Switch to <b>Fast</b>, or play <a href="classic.html">Classic mode</a> (2D). Your progress carries over.</p></div>`;
  $('#codex').classList.remove('hidden');
  $('#sens').oninput = e => { sens = +e.target.value; lsSet('rootsOfRome.sens', sens); };
}
function setQuality(q) {
  quality = q; lsSet(QKEY, q);
  renderer.setPixelRatio(pixelRatio(q)); renderer.setSize(window.innerWidth, window.innerHeight);
  world.setQuality(q); buildComposer();
  scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
}

/* ===================== clicks ===================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'closecodex') { if (e.target.closest('[data-stop]') && !e.target.closest('button[data-act="closecodex"]')) return; return closeCodex(); }
  if (el.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'join': return doJoin();
    case 'practice': return doPractice();
    case 'begin': return enterWorld(true);
    case 'choose': return choose(+el.dataset.a);
    case 'hint': return useHint();
    case 'next': return nextStep();
    case 'close': return closePanel();
    case 'tile': { const k = +el.dataset.t; if (!S.forge.built.includes(k)) { S.forge.built.push(k); store(); renderForge(); } return; }
    case 'fundo': return forgeUndo();
    case 'fforge': return forgeIt();
    case 'fnext': return forgeNext();
    case 'forgeagain': return startForge();
    case 'quiz': closePanel(true); return startQuiz();
    case 'qpick': return quizPick(+el.dataset.q);
    case 'qnext': return quizNext();
    case 'codex': return openCodex();
    case 'map': return toggleMap(!mapOpen);
    case 'closemap': return toggleMap(false);
    case 'settings': return openSettings();
    case 'q-high': lsSet(QKEY + '.chosen', '1'); setQuality('high'); return openSettings();
    case 'q-medium': lsSet(QKEY + '.chosen', '1'); setQuality('medium'); return openSettings();
    case 'q-low': lsSet(QKEY + '.chosen', '1'); setQuality('low'); return openSettings();
    case 'showresults': return viewResults();
    case 'explore': hideScreen(); if (supportsLock && !isTouch) grabMouse(); return;
    case 'copy': { const t = resultsText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Results copied! Paste them into Google Classroom or an email.'), () => { $('#copybox') ? null : el.insertAdjacentHTML('afterend', `<textarea id="copybox" rows="8" style="width:100%;margin-top:10px">${esc(t)}</textarea>`); }); return; }
    case 'restart': if (el.dataset.sure) { lsSet(KEY, ''); location.reload(); } else { el.dataset.sure = '1'; el.textContent = 'Click again to start over'; } return;
  }
});

/* ===================== routing ===================== */
function route() {
  renderHUD();
  if (!S) return viewJoin();
  if (S.phase === 'role' && !S.prologueDone) return viewRole();
  enterWorld(false);
}

/* ===================== main loop ===================== */
function savePos() { if (!S || !inWorld) return; S.pos = { x: +P.x.toFixed(1), z: +P.z.toFixed(1), yaw: +P.yaw.toFixed(2) }; store(); }
window.addEventListener('pagehide', savePos);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePos(); });
let last = performance.now(), tAcc = 0, miniT = 0, objT = 0, posSave = 0, fpsCheck = { t: 0, frames: 0, done: true };
const clock0 = performance.now();
let loopPaused = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (!glOK || loopPaused) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = (now - clock0) / 1000;
  if (inWorld) {
    if (canMove()) movePlayer(dt); else P.speed = 0;
    const bob = Math.sin(P.bob) * 0.05;
    camera.position.set(P.x, 1.65 + bob, P.z); camera.rotation.set(P.pitch, P.yaw, 0);
    findTarget();
    for (const n of npcObjs) {
      const d = Math.hypot(P.x - n.x, P.z - n.z);
      if (d < 7) { const want = Math.atan2(P.x - n.x, P.z - n.z); let dr = want - n.p.rotation.y; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI; n.p.rotation.y += dr * Math.min(1, dt * 4); }
      n.mk.position.y = 3.25 + Math.sin(t * 2.5 + n.x) * 0.12;
      n.lbl.visible = d < 45; animatePerson(n.p, 0, dt);
    }
    animateOthers(dt);
    if ((miniT += dt) > 0.1) { miniT = 0; drawMini(); renderPrompt(); updateArea(); }
    if ((objT += dt) > 0.25) { objT = 0; renderObjective(); }
    if (now - posSave > 2000 && S) { posSave = now; savePos(); }
    if (!fpsCheck.done && canMove()) {
      fpsCheck.t += dt; fpsCheck.frames++;
      if (fpsCheck.t > 6) {
        const fps = fpsCheck.frames / fpsCheck.t;
        if (fps < 30 && quality === 'high') { setQuality('medium'); toast('Switched to Balanced graphics so the game runs smoothly.'); fpsCheck = { t: 0, frames: 0, done: false }; }
        else if (fps < 22 && quality === 'medium') { setQuality('low'); toast('Switched to Fast graphics so the game runs smoothly.'); fpsCheck.done = true; }
        else fpsCheck.done = true;
      }
    }
  } else {
    const a = t * 0.04; camera.position.set(10 + Math.cos(a) * 75, 26, -5 + Math.sin(a) * 75); camera.lookAt(20, 8, 0);
  }
  world.update(dt, t, camera.position);
  if (composer) composer.render(dt); else renderer.render(scene, camera);
}

/* ===================== start ===================== */
(async function start() {
  if (glOK) { buildMapImage(); requestAnimationFrame(frame); }
  $('#loading').classList.add('hidden');
  S = loadStore(); if (S && !S.role) S = null; if (S) fixState();
  online = await ping();
  posTimer = setInterval(syncPos, 700);
  const newCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (S && !S.practice) {
    if (!online || (newCode && newCode !== S.code)) { S = null; return route(); }
    try {
      const j = await api('/api/join', { code: S.code, name: S.name, id: S.id, state: S });
      if (j.state && j.state.role && (j.state.attempts || 0) > (S.attempts || 0)) { S = Object.assign(j.state, { id: j.id, code: j.code, practice: false }); fixState(); }
      S.period = j.period; srv.need = j.need || 5; store(); route(); sync();
    } catch (e) { S = null; viewJoin(e.status === 404 ? 'That class has ended. Ask your teacher for a new code.' : 'Could not reconnect. Try joining again.'); }
    return;
  }
  route();
})();

// for automated testing
window.__RR = { get S() { return S; }, pause: v => { loopPaused = v; }, renderOnce: () => { camera.position.set(P.x, 1.65, P.z); camera.rotation.set(P.pitch, P.yaw, 0); world.update(0.016, performance.now() / 1000, camera.position); refreshMarkers(); drawMini(); renderObjective(); if (composer) composer.render(0.016); else renderer.render(scene, camera); }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }), P, talkTo: id => talkTo(npcById(id)), npcById, closePanel, faceToward, teleport: (x, z) => { P.x = x; P.z = z; }, get target() { return target; }, others, get online() { return online; } };
