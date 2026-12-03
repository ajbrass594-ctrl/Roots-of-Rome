// Roots of Rome — the 3D city, built to look as close to real life as a browser allows.
// Units are meters. x = east, z = south, y = up.
import * as THREE from 'three';
import { Sky } from '../vendor/addons/objects/Sky.js';
import { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { makeMaterials } from './textures.js';

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let RNG = mulberry32(1234);
const rand = (a = 0, b = 1) => a + (b - a) * RNG();
const pickR = arr => arr[Math.floor(RNG() * arr.length)];
const _m = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const n3 = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - x * 0.7) + 0.5 * Math.sin(x * 3.9 + z * 4.1 + y * 2.7);

// box-projected UVs in meters, so every texture tiles at real-world size
function projUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function blob(r, detail, rough, seed, squash = 1) { // organic lumpy shape (bushes, tree crowns, hair)
  let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * n3(x / r * 2 + seed, y / r * 2 - seed, z / r * 2 + seed * 0.5);
    p.setXYZ(i, x * k, y * k * squash, z * k);
  }
  g.computeVertexNormals(); projUV(g); return g;
}
const mergeAny = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

/* ---------------- people (shared by NPCs, crowds, classmates and statues) ---------------- */
const PEOPLE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
function mergeColored(parts) {
  const geos = [], c = new THREE.Color();
  for (const [geo0, color, mat] of parts) {
    const geo = geo0.index ? geo0.toNonIndexed() : geo0.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    geo.applyMatrix4(mat);
    c.set(color);
    const n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(geo);
  }
  const g = mergeGeometries(geos); g.computeBoundingSphere(); return g;
}
const limbCache = {};
function legGeo(skin) {
  const k = 'L' + skin;
  return limbCache[k] || (limbCache[k] = mergeColored([
    [lathe([[0, 0.02], [0.05, 0.02], [0.062, 0.1], [0.072, 0.3], [0.06, 0.5], [0.068, 0.62], [0.07, 0.72], [0, 0.74]], 10), skin, _m(0, -0.74, 0)],
    [new RoundedBoxGeometry(0.1, 0.05, 0.25, 2, 0.02), '#5a3a20', _m(0, -0.73, 0.045)],
    [new THREE.TorusGeometry(0.062, 0.008, 4, 10), '#5a3a20', _m(0, -0.62, 0, Math.PI / 2)]
  ]));
}
function armGeo(skin, sleeve) {
  const k = 'A' + skin + sleeve;
  return limbCache[k] || (limbCache[k] = mergeColored([
    [lathe([[0, -0.24], [0.07, -0.24], [0.085, -0.12], [0.08, 0.02], [0, 0.03]], 10), sleeve, _m(0, 0, 0)],
    [lathe([[0, -0.66], [0.04, -0.64], [0.048, -0.5], [0.058, -0.32], [0.056, -0.2], [0, -0.19]], 10), skin, _m(0, 0, 0)],
    [new THREE.SphereGeometry(0.052, 10, 8), skin, _m(0, -0.7, 0.01, 0, 0, 0, 0.8, 1.25, 0.6)]
  ]));
}
export const SKINS = ['#e3b896', '#d3a07a', '#bf8a62', '#a06c48', '#7d5034', '#c89470'];
export const HAIRS = ['#2a1c12', '#3d2a1a', '#1d1410', '#5a3b22', '#77736c', '#8a5a2a'];
function bodyParts(st, skin, tunic) {
  const parts = [];
  if (st.dress) parts.push([lathe([[0.4, 0.06], [0.36, 0.3], [0.3, 0.7], [0.25, 1.0], [0.27, 1.22], [0.29, 1.38], [0.24, 1.5], [0.12, 1.57], [0.06, 1.59]], 20), tunic, _m(0, 0, 0, 0, 0, 0, 1, 1, 0.78)]);
  else parts.push([lathe([[0.34, 0.66], [0.3, 0.8], [0.25, 1.0], [0.26, 1.2], [0.29, 1.36], [0.25, 1.5], [0.12, 1.57], [0.06, 1.59]], 20), tunic, _m(0, 0, 0, 0, 0, 0, 1, 1, 0.78)]);
  parts.push([new THREE.TorusGeometry(0.255, 0.022, 6, 22), st.belt || '#5a3a22', _m(0, 1.06, 0, Math.PI / 2, 0, 0, 1, 0.78, 1)]);
  if (st.toga) {
    parts.push([lathe([[0.4, 0.12], [0.36, 0.4], [0.3, 0.75], [0.27, 0.95], [0.23, 1.02]], 20), st.toga, _m(0, 0, 0, 0, 0, 0, 1, 1, 0.8)]);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 0.95, 0.2), new THREE.Vector3(0.05, 1.25, 0.24), new THREE.Vector3(-0.2, 1.52, 0.1), new THREE.Vector3(-0.24, 1.55, -0.12), new THREE.Vector3(-0.05, 1.3, -0.24), new THREE.Vector3(0.22, 1.0, -0.2)]);
    parts.push([new THREE.TubeGeometry(curve, 24, 0.1, 8, false), st.toga, _m(0, 0, 0)]);
    if (st.stripe) parts.push([new THREE.TubeGeometry(curve, 24, 0.104, 8, false), st.stripe, _m(0, 0.04, 0.01, 0, 0, 0, 1, 0.25, 1)]);
  }
  if (st.armor) {
    parts.push([lathe([[0.3, 0.98], [0.29, 1.15], [0.31, 1.35], [0.27, 1.5], [0.12, 1.56]], 18), '#9a958a', _m(0, 0, 0, 0, 0, 0, 1, 1, 0.8)]);
    for (let i = 0; i < 4; i++) parts.push([new THREE.TorusGeometry(0.3 - i * 0.005, 0.012, 4, 20), '#7a756a', _m(0, 1.02 + i * 0.1, 0, Math.PI / 2, 0, 0, 1, 0.8, 1)]);
    for (let i = -3; i <= 3; i++) parts.push([new THREE.BoxGeometry(0.06, 0.32, 0.02), '#6a4a2a', _m(i * 0.075, 0.86, 0.22)]);
  }
  if (st.apron) parts.push([new RoundedBoxGeometry(0.42, 0.66, 0.03, 2, 0.01), st.apron, _m(0, 1.0, 0.205)]);
  return parts;
}
function headParts(st, skin) {
  const parts = [], hair = st.hair || pickR(HAIRS);
  parts.push([new THREE.CylinderGeometry(0.058, 0.068, 0.14, 10), skin, _m(0, 1.6, 0)]);
  parts.push([new THREE.SphereGeometry(0.122, 16, 12), skin, _m(0, 1.755, 0.005, 0, 0, 0, 0.95, 1.18, 1.05)]);
  parts.push([new THREE.SphereGeometry(0.08, 14, 10), skin, _m(0, 1.69, 0.04, 0, 0, 0, 1, 0.75, 1)]);
  parts.push([new THREE.ConeGeometry(0.022, 0.065, 8), skin, _m(0, 1.745, 0.128, -1.35, 0, 0)]);
  for (const s of [-1, 1]) {
    parts.push([new THREE.SphereGeometry(0.03, 8, 6), skin, _m(s * 0.118, 1.75, -0.005, 0, 0, 0, 0.45, 1, 0.8)]);
    parts.push([new THREE.SphereGeometry(0.014, 8, 6), '#1c120c', _m(s * 0.043, 1.775, 0.108)]);
    parts.push([new THREE.BoxGeometry(0.04, 0.01, 0.012), hair, _m(s * 0.044, 1.805, 0.112, 0, 0, s * -0.12)]);
  }
  if (st.helmet) {
    parts.push([new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#a7adb2', _m(0, 1.775, -0.005)]);
    parts.push([new THREE.TorusGeometry(0.15, 0.012, 4, 20), '#8a6a3a', _m(0, 1.78, -0.005, Math.PI / 2)]);
    parts.push([new THREE.BoxGeometry(0.2, 0.05, 0.02), '#a7adb2', _m(0, 1.73, -0.15)]);
    for (const s of [-1, 1]) parts.push([new THREE.BoxGeometry(0.02, 0.1, 0.07), '#a7adb2', _m(s * 0.13, 1.71, 0.03)]);
    parts.push([blob(0.1, 2, 0.15, 3.3, 0.6), '#b3261e', _m(0, 1.96, -0.01, 0, 0, 0, 0.35, 1, 1.4)]);
  } else if (st.hood) {
    parts.push([new THREE.SphereGeometry(0.152, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), st.hood, _m(0, 1.77, -0.02)]);
  } else {
    parts.push([blob(0.14, 2, 0.07, (hair.charCodeAt(2) || 7) * 0.13, 0.8), hair, _m(0, 1.815, -0.03, 0, 0, 0, 1.0, 0.95, 1.05)]);
    if (st.long) parts.push([blob(0.12, 2, 0.1, 4.2, 1.6), hair, _m(0, 1.66, -0.1, 0, 0, 0, 1, 1, 0.55)]);
    if (st.beard) parts.push([blob(0.07, 2, 0.12, 1.1), hair, _m(0, 1.67, 0.08, 0, 0, 0, 1.1, 0.9, 0.7)]);
  }
  if (st.wreath) parts.push([new THREE.TorusGeometry(0.135, 0.022, 6, 18), '#5f7a2e', _m(0, 1.84, -0.01, Math.PI / 2)]);
  return parts;
}
export function makePerson(st = {}) {
  const skin = st.skin || pickR(SKINS), tunic = st.tunic || '#8a6a4a';
  const g = new THREE.Group();
  const torso = new THREE.Mesh(mergeColored(bodyParts(st, skin, tunic).concat(headParts(st, skin))), PEOPLE_MAT); torso.castShadow = true;
  const mk = (geo, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const m = new THREE.Mesh(geo, PEOPLE_MAT); m.castShadow = true; piv.add(m); g.add(piv); return piv; };
  const legL = mk(legGeo(skin), -0.1, 0.76), legR = mk(legGeo(skin), 0.1, 0.76);
  const sleeve = st.armor ? '#9a958a' : (st.toga && !st.dress ? st.toga : tunic);
  const armL = mk(armGeo(skin, sleeve), -0.3, 1.47), armR = mk(armGeo(skin, sleeve), 0.3, 1.47);
  armL.rotation.z = 0.1; armR.rotation.z = -0.1;
  g.add(torso);
  g.userData = { legL, legR, armL, armR, ph: Math.random() * 6, sw: 0 };
  if (st.scale) g.scale.setScalar(st.scale);
  return g;
}
export function statueGeometry(st = {}) { // one solid piece, for marble and bronze statues
  const w = '#ffffff';
  const parts = bodyParts(st, w, w).concat(headParts(Object.assign({ hair: w }, st), w));
  parts.push([legGeo(w), w, _m(-0.1, 0.76, 0)], [legGeo(w), w, _m(0.1, 0.76, 0.05, -0.15)]);
  parts.push([armGeo(w, w), w, _m(-0.3, 1.47, 0, 0, 0, 0.12)], [armGeo(w, w), w, _m(0.3, 1.47, 0, -2.3, 0, -0.2)]);
  const g = mergeColored(parts); g.deleteAttribute('color'); return g;
}
export function animatePerson(p, speed, dt) {
  const u = p.userData;
  u.sw += (Math.min(1, speed / 3) - u.sw) * Math.min(1, dt * 6);
  u.ph += dt * (4 + speed * 1.6);
  const a = Math.sin(u.ph) * 0.55 * u.sw;
  u.legL.rotation.x = a; u.legR.rotation.x = -a; u.armL.rotation.x = -a * 0.8; u.armR.rotation.x = a * 0.8;
}
export function makeLabel(text, sub, opts = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const f1 = 'bold 40px Georgia, serif', f2 = 'italic 28px Georgia, serif';
  g.font = f1; let w = g.measureText(text).width; g.font = f2; if (sub) w = Math.max(w, g.measureText(sub).width);
  c.width = Math.ceil(w + 44); c.height = sub ? 104 : 64;
  g.fillStyle = opts.bg || 'rgba(32,20,12,0.72)';
  const r = 18; g.beginPath(); g.moveTo(r, 0); g.arcTo(c.width, 0, c.width, c.height, r); g.arcTo(c.width, c.height, 0, c.height, r); g.arcTo(0, c.height, 0, 0, r); g.arcTo(0, 0, c.width, 0, r); g.fill();
  g.textAlign = 'center'; g.fillStyle = opts.color || '#fff4dc'; g.font = f1; g.fillText(text, c.width / 2, 46);
  if (sub) { g.fillStyle = '#e9c97a'; g.font = f2; g.fillText(sub, c.width / 2, 86); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  const k = opts.size || 0.0045; s.scale.set(c.width * k, c.height * k, 1); s.renderOrder = 5;
  return s;
}
const markerTex = {};
export function makeMarker(kind) {
  if (!markerTex[kind]) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const col = { quest: '#f2b632', done: '#3f9a4b', forge: '#d96a2b', locked: '#8a8a8a', talk: '#4b8fb5' }[kind];
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(66, 68, 52, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#fff6df'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 72px Georgia, serif';
    g.fillText({ quest: '!', done: '✓', forge: '⚒', locked: '🔒', talk: '…' }[kind], 64, 68);
    markerTex[kind] = new THREE.CanvasTexture(c); markerTex[kind].colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex[kind], transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.scale.set(0.6, 0.6, 1); s.renderOrder = 6;
  return s;
}

/* ================================ the city ================================ */
export function buildWorld(scene, opt = {}) {
  RNG = mulberry32(1234);
  const renderer = opt.renderer, Q = opt.quality || 'high';
  const colliders = [], foot = [], roads = [], places = {}, updaters = [];
  const { M, T } = makeMaterials(renderer, Q === 'low' ? 256 : 512);
  for (const k of ['dirt', 'paving', 'slabs', 'sand', 'crops']) { M[k].polygonOffset = true; M[k].polygonOffsetFactor = -1; M[k].polygonOffsetUnits = -2; }

  // ---------- geometry helpers ----------
  const geoCache = {};
  function bx(w, h, d, bev = 0.05) {
    const k = `${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)},${bev}`;
    if (geoCache[k]) return geoCache[k];
    const b = Math.min(bev, w / 2.2, h / 2.2, d / 2.2);
    return (geoCache[k] = projUV(b > 0.005 ? new RoundedBoxGeometry(w, h, d, 2, b) : new THREE.BoxGeometry(w, h, d)));
  }
  function mesh(geo, m, x, y, z, ry = 0, cast = true) {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o;
  }
  function addBox(x, z, w, d, ry = 0, color = '#a7875f', draw = true) {
    colliders.push({ t: 'b', x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
    if (draw && color) foot.push({ t: 'b', x, z, w, d, ry, color });
  }
  function addCircle(x, z, r, color) { colliders.push({ t: 'c', x, z, r }); if (color) foot.push({ t: 'c', x, z, r, color }); }
  function box(w, h, d, m, x, y, z, ry = 0, col = true, color, bev = 0.05) {
    const o = mesh(bx(w, h, d, bev), m, x, y + h / 2, z, ry); if (col) addBox(x, z, w, d, ry, color); return o;
  }
  function flat(w, d, m, x, z, y = 0.02, ry = 0) {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); projUV(g);
    return mesh(g, m, x, y, z, ry, false);
  }
  function archGeo(w, h, n, { aw, spring, y0 = 0, depth = 1.2, ground = y0 === 0 }) {
    const step = w / n, r = aw / 2;
    let s;
    if (ground) {
      s = new THREE.Shape(); s.moveTo(0, 0);
      for (let i = 0; i < n; i++) { const cx = (i + 0.5) * step; s.lineTo(cx - r, 0); s.lineTo(cx - r, spring); s.absarc(cx, spring, r, Math.PI, 0, true); s.lineTo(cx + r, 0); }
      s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.lineTo(0, 0);
    } else {
      s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.lineTo(0, 0);
      for (let i = 0; i < n; i++) { const cx = (i + 0.5) * step, p = new THREE.Path(); p.moveTo(cx - r, y0); p.lineTo(cx + r, y0); p.lineTo(cx + r, spring); p.absarc(cx, spring, r, 0, Math.PI, false); p.lineTo(cx - r, y0); s.holes.push(p); }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 14 });
    g.translate(-w / 2, 0, -depth / 2); return projUV(g);
  }
  function prismGeo(w, h, d) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return projUV(g); }
  const CORNICE = [[0, 0], [0.04, 0.02], [0.06, 0.1], [0.12, 0.14], [0.16, 0.22], [0.24, 0.27], [0.28, 0.33], [0.36, 0.36], [0.36, 0.46], [0, 0.46]];
  const moldCache = {};
  function moldGeo(len, sc) {
    const k = len.toFixed(2) + '|' + sc; if (moldCache[k]) return moldCache[k];
    const s = new THREE.Shape(CORNICE.map(p => new THREE.Vector2(p[0] * sc, p[1] * sc)));
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return (moldCache[k] = projUV(g));
  }
  function cornice(x, z, w, d, y, sc = 1, m = M.trav, ry = 0, sides = 'nsew') {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; const o = 0.36 * sc;
    const add = (len, px, pz, r) => { const mm = new THREE.Mesh(moldGeo(len, sc), m); mm.position.set(px, 0, pz); mm.rotation.y = r; mm.castShadow = true; mm.receiveShadow = true; grp.add(mm); };
    if (sides.includes('s')) add(w + 2 * o, 0, d / 2, -Math.PI / 2);
    if (sides.includes('n')) add(w + 2 * o, 0, -d / 2, Math.PI / 2);
    if (sides.includes('e')) add(d, w / 2, 0, 0);
    if (sides.includes('w')) add(d, -w / 2, 0, Math.PI);
    scene.add(grp); return grp;
  }
  function roof(x, z, len, span, rise, y, ry = 0, m = M.roof, ends = M.trav) { // tiled gable roof, ridge along local x
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
    const half = span / 2 + 0.5, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    for (const s of [-1, 1]) { const sl = new THREE.Mesh(bx(len + 1, 0.16, slope, 0.03), m); sl.position.set(0, rise / 2, s * half / 2); sl.rotation.x = s * ang; sl.castShadow = sl.receiveShadow = true; grp.add(sl); }
    const ge = new THREE.Mesh(prismGeo(span, rise, len), ends); ge.rotation.y = Math.PI / 2; ge.castShadow = ge.receiveShadow = true; grp.add(ge);
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, len + 1, 8), m); ridge.rotation.z = Math.PI / 2; ridge.position.y = rise + 0.06; grp.add(ridge);
    scene.add(grp); return grp;
  }
  function pediment(x, z, w, h, y, ry = 0, m = M.marble) { // faces local +z
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
    const tri = new THREE.Mesh(prismGeo(w, h, 0.9), m); tri.castShadow = true; grp.add(tri);
    const L = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(bx(L + 0.4, 0.35, 1.3, 0.06), m); r.position.set(s * w / 4, h / 2 + 0.12, 0.15); r.rotation.z = -s * a; r.castShadow = true; grp.add(r); }
    const base = new THREE.Mesh(bx(w + 0.6, 0.35, 1.3, 0.06), m); base.position.set(0, 0.17, 0.15); grp.add(base);
    scene.add(grp); return grp;
  }
  const cols = { marble: [], granite: [] };
  function column(x, z, h, r, y0 = 0, collide = true, kind = 'marble') { cols[kind].push({ x, z, h, r, y0 }); if (collide && y0 < 0.5) addCircle(x, z, r * 1.3); }
  const trees = { cypress: [], pine: [], olive: [], bush: [] };
  function tree(kind, x, z, s = 1) { trees[kind].push({ x, z, s: s * rand(0.85, 1.15), r: rand(0, 6.28) }); if (kind !== 'bush') addCircle(x, z, kind === 'pine' ? 0.45 * s : 0.6 * s); }
  const statues = [];
  function statue(x, z, ry, s = 1.15, y0 = 0, pedestal = true) {
    if (pedestal) { box(1.3, 2, 1.3, M.marble, x, y0, z, ry, y0 < 0.5, '#d7cbb2', 0.06); cornice(x, z, 1.3, 1.3, y0 + 1.8, 0.4, M.marble, ry); }
    statues.push({ x, z, ry, s, y: y0 + (pedestal ? 2.15 : 0) });
  }
  function place(key, x, z, r, name, icon) { places[key] = { x, z, r, name, icon }; }
  function road(x1, z1, x2, z2, w, m = M.paving) {
    const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
    const g = new THREE.PlaneGeometry(w, L); g.rotateX(-Math.PI / 2); projUV(g);
    mesh(g, m, (x1 + x2) / 2, 0.05, (z1 + z2) / 2, Math.atan2(dx, dz), false);
    roads.push({ x1, z1, x2, z2, w, dirt: m !== M.paving });
  }
  const amphoraGeo = projUV(lathe([[0, 0], [0.05, 0.02], [0.12, 0.12], [0.24, 0.38], [0.27, 0.58], [0.2, 0.82], [0.09, 0.95], [0.08, 1.05], [0.11, 1.08], [0, 1.09]], 16));
  const amphorae = [];
  const amphora = (x, z, s = 1) => { amphorae.push(_m(x, 0, z, rand(-0.05, 0.05), rand(0, 6), 0, s, s, s)); addCircle(x, z, 0.3 * s); };
  const crate = (x, z, s = 0.8) => box(s, s, s, M.wood, x, 0, z, rand(0, 1), true, '#8a6a4a', 0.03);
  const stall = (x, z, ry, cloth) => {
    box(3, 0.9, 1.4, M.wood, x, 0, z, ry, true, '#8a6a4a', 0.03);
    const aw = mesh(bx(3.4, 0.05, 2.1, 0.01), cloth, x, 2.3, z, ry); aw.rotation.x = 0.16;
    for (const sx of [-1.5, 1.5]) for (const sz of [-0.6, 0.6]) { const px = x + Math.cos(ry) * sx + Math.sin(ry) * sz, pz = z - Math.sin(ry) * sx + Math.cos(ry) * sz; mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), M.trunk, px, 1.15, pz); }
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.13, 10, 8), pickR([M.red, M.ochre, M.leaf, M.clay]), x + rand(-1.2, 1.2) * Math.cos(ry), 0.98, z - rand(-1.2, 1.2) * Math.sin(ry), 0, false);
    for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 12), M.wood, x + (i - 1) * 0.8 * Math.cos(ry), 1.05, z - (i - 1) * 0.8 * Math.sin(ry));
  };
  const person = (st, x, z, ry) => { const p = makePerson(st); p.position.set(x, 0, z); p.rotation.y = ry; scene.add(p); return p; };

  // ---------- sky, sun, light from the sky, haze ----------
  const sky = new Sky(); sky.scale.setScalar(3000); scene.add(sky);
  const su = sky.material.uniforms;
  su.turbidity.value = 2.0; su.rayleigh.value = 3.0; su.mieCoefficient.value = 0.0035; su.mieDirectionalG.value = 0.86;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 42), THREE.MathUtils.degToRad(140));
  su.sunPosition.value.copy(sunDir);
  {
    const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), sk2 = new Sky(); sk2.scale.setScalar(50);
    for (const k of Object.keys(su)) if (sk2.material.uniforms[k]) sk2.material.uniforms[k].value = su[k].value;
    envScene.add(sk2);
    const g2 = new THREE.Mesh(new THREE.CircleGeometry(60, 16), new THREE.MeshBasicMaterial({ color: '#8a7a5a' })); g2.rotation.x = -Math.PI / 2; g2.position.y = -1; envScene.add(g2);
    scene.environment = pm.fromScene(envScene, 0.02).texture; pm.dispose();
  }
  scene.fog = new THREE.Fog('#b9c8d4', 160, Q === 'low' ? 520 : 1100);
  scene.add(new THREE.HemisphereLight('#cfe0f0', '#8f7650', 0.2));
  const sun = new THREE.DirectionalLight('#ffeccc', 3.0);
  const sunOffset = sunDir.clone().multiplyScalar(160);
  sun.castShadow = Q !== 'low';
  const shadowSize = Q === 'high' ? 4096 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 400 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);

  // ---------- terrain: flat city, rolling hills beyond ----------
  const hillsAt = (x, z) => 10 + 30 * (0.5 + 0.5 * Math.sin(x * 0.009 + 1.3) * Math.cos(z * 0.011 - 0.4)) + 12 * Math.sin(x * 0.027 + z * 0.019) + 6 * Math.sin(x * 0.061 - z * 0.047);
  {
    const SZ = 2600, N = Q === 'low' ? 110 : 180;
    const g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 100, z = p.getZ(i);
      let h;
      if (z > 116 && x < 142) h = -3 - Math.min(20, (z - 116) * 0.05);
      else if ((x < -126 && x > -180) || (x > 336 && x < 366)) h = -3;
      else { const near = Math.max(x - 366, -180 - x, -132 - z, z - 168, 0); h = hillsAt(x, z) * THREE.MathUtils.smoothstep(near, 0, 90); }
      p.setY(i, h);
      const t = THREE.MathUtils.clamp(h / 45, 0, 1);
      col[i * 3] = 0.92 - t * 0.14; col[i * 3 + 1] = 0.95 - t * 0.06; col[i * 3 + 2] = 0.85 - t * 0.17;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); projUV(g);
    const terrMat = M.grass.clone(); terrMat.vertexColors = true;
    mesh(g, terrMat, 100, 0, 0, 0, false);
  }
  flat(275, 240, M.dirt, 12.5, -2.5, 0.02);
  for (let i = 0; i < 16; i++) { // villas on the far hills
    const a = rand(0, Math.PI * 2), d = rand(380, 700), x = 100 + Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 112 && x < 142) continue;
    const hh = hillsAt(x, z), w = rand(8, 14), dd = rand(6, 10), ry = rand(0, 3);
    box(w, 4, dd, M.plasterWhite, x, hh - 1, z, ry, false, null, 0.05); roof(x, z, w, dd, 1.6, hh + 3, ry);
  }

  // ---------- water ----------
  const water = (w, d, x, z) => { const o = flat(w, d, M.water, x, z, 0.05); o.receiveShadow = true; return o; };
  water(59, 700, -155.5, -100); water(1742, 1600, -729, 916); water(30, 700, 351, -100);
  box(1.6, 0.9, 330, M.tufa, -126.4, -0.4, -40, 0, false, null, 0.06);
  const PIER = { x1: -97, x2: -87, z1: 110, z2: 150 };
  function isWater(x, z) {
    if (x > PIER.x1 && x < PIER.x2 && z > PIER.z1 - 2 && z < PIER.z2) return false;
    return x < -126 || (z > 116 && x < 140) || x > 336;
  }
  const bounds = { x1: -158, x2: 345, z1: -125, z2: 162 };

  // ---------- roads (basalt paving) ----------
  road(-105, 0, 150, 0, 8);
  road(0, -100, 0, -18, 7);
  road(34, 18, 34, 55, 6); road(34, 55, -33, 55, 6); road(-33, 55, -38, 70, 5);
  road(-35, -50, 75, -50, 6);
  road(100, 0, 100, -36, 6);
  road(-100, 0, -100, 108, 7); road(-100, 104, -40, 104, 7);
  road(-40, 20, -50, 37, 5);
  road(150, 0, 300, 0, 6, M.dirt); road(300, 0, 300, -22, 5, M.dirt);
  flat(78, 40, M.slabs, 2, 0, 0.065);

  // ================= THE FORUM =================
  place('forum', 2, 0, 26, 'The Forum', '🏛️');
  box(5, 2.8, 12, M.marble, -14, 0, 0, 0, true, '#c9b994', 0.06); cornice(-14, 0, 5, 12, 2.5, 0.6, M.marble);
  for (let i = 0; i < 9; i++) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), M.marble, -11.7, 3.25, -5 + i * 1.25);
  box(0.15, 0.12, 12, M.marble, -11.7, 3.7, 0, 0, false, null, 0.02);
  const prowShape = new THREE.Shape(); prowShape.moveTo(0, 0); prowShape.quadraticCurveTo(0.9, 0.1, 1.6, 0.55); prowShape.lineTo(1.2, 0.75); prowShape.quadraticCurveTo(0.5, 0.6, 0, 0.9); prowShape.lineTo(0, 0);
  const prowG = new THREE.ExtrudeGeometry(prowShape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }); prowG.translate(0, 0, -0.25);
  for (const z of [-4.5, -1.5, 1.5, 4.5]) mesh(prowG, M.bronze, -11.5, 1.0, z);
  // Basilica Julia (south): two-storey arcade
  mesh(archGeo(58, 9, 12, { aw: 3, spring: 5.6, depth: 1.4 }), M.marble, 0, 0, 17.3);
  mesh(archGeo(58, 7, 12, { aw: 2.6, spring: 4.4, y0: 1.1, depth: 1.2 }), M.marble, 0, 9.6, 17.4);
  for (let i = 0; i <= 12; i++) { column(-29 + i * 58 / 12, 16.4, 8.2, 0.34, 0, false); column(-29 + i * 58 / 12, 16.5, 6.4, 0.28, 9.7, false); }
  cornice(0, 17.3, 58, 1.4, 8.8, 0.9, M.marble, 0, 's'); cornice(0, 17.3, 58, 1.4, 16.4, 0.9, M.marble, 0, 's');
  box(58, 16.6, 10, M.dark, 0, 0.01, 23.2, 0, false, null, 0); box(58, 0.4, 11.5, M.marble, 0, 16.6, 22.7, 0, false, null, 0.05);
  addBox(0, 22, 58, 11, 0, '#d4c6a6');
  roof(0, 23, 58, 11.5, 3, 17, 0);
  // Basilica Aemilia (north-east)
  for (let i = 0; i < 7; i++) column(6 + i * 4.6, -18, 8, 0.45);
  box(32, 1.3, 2.2, M.marble, 19.8, 8, -18, 0, false); cornice(19.8, -18, 32, 2.2, 9.2, 0.8, M.marble, 0, 's');
  box(32, 11, 10, M.trav, 20, 0, -25, 0, true, '#b59c78'); cornice(20, -25, 32, 10, 10.6, 0.9, M.trav);
  roof(20, -25, 32, 10.5, 2.6, 11, 0);
  // Arch of Titus
  mesh(archGeo(13.5, 15, 1, { aw: 5.4, spring: 8.3, depth: 4.7 }), M.marble, 40, 0, 0, Math.PI / 2);
  cornice(40, 0, 4.7, 13.5, 10.6, 0.9, M.marble); cornice(40, 0, 4.7, 13.5, 14.6, 0.7, M.marble);
  for (const zz of [-5.3, -3.1, 3.1, 5.3]) for (const xx of [37.4, 42.6]) column(xx, zz, 10.4, 0.32, 0.4, false);
  box(5.2, 3.2, 5.2, M.marble, 40, 15, 0, 0, false, null, 0.04);
  addBox(40, -4.7, 4.7, 4.05, 0, '#d7cbb2'); addBox(40, 4.7, 4.7, 4.05, 0, '#d7cbb2');
  statue(-6, -14, 0.3); statue(14, 13, Math.PI + 0.2); statue(28, -10, -0.8);
  const fountains = [];
  const fountain = (x, z, r) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.22, 10, 40), M.marble); rim.rotation.x = Math.PI / 2; rim.position.set(x, 0.62, z); rim.castShadow = true; scene.add(rim);
    mesh(projUV(new THREE.CylinderGeometry(r + 0.1, r + 0.2, 0.6, 40)), M.marble, x, 0.3, z, 0, false);
    mesh(projUV(lathe([[0.45, 0], [0.35, 0.3], [0.25, 1.1], [0.6, 1.3], [0.7, 1.4], [0.1, 1.5], [0.08, 1.9], [0, 1.95]], 20)), M.marble, x, 0.3, z);
    const w = new THREE.Mesh(new THREE.CircleGeometry(r - 0.05, 36), M.water); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.56, z); w.visible = false; scene.add(w);
    addCircle(x, z, r + 0.35, '#cfc2a4'); fountains.push(w);
  };
  fountain(12, -8, 2.6);
  // Temple of Vesta (round)
  place('vesta', -28, -10, 9, 'Temple of Vesta', '🔥');
  mesh(projUV(new THREE.CylinderGeometry(4.6, 4.8, 1.4, 48)), M.marble, -28, 0.7, -10); addCircle(-28, -10, 4.9, '#d7cbb2');
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; column(-28 + Math.cos(a) * 3.9, -10 + Math.sin(a) * 3.9, 6.8, 0.27, 1.4, false); }
  mesh(projUV(new THREE.CylinderGeometry(2.8, 2.8, 6.8, 40)), M.marble, -28, 4.8, -10);
  mesh(projUV(new THREE.CylinderGeometry(4.5, 4.5, 1, 48)), M.marble, -28, 8.7, -10);
  mesh(projUV(new THREE.ConeGeometry(4.9, 2.6, 48)), M.bronze, -28, 10.5, -10);
  // Curia
  place('curia', -18, -27, 16, 'The Senate House', '⚖️');
  box(18, 20, 22, M.brick, -18, 0, -29, 0, true, '#9b5a3a'); cornice(-18, -29, 18, 22, 19.6, 1.1, M.trav);
  pediment(-18, -18.3, 18.6, 4.2, 20.1, 0, M.trav);
  box(4, 7, 0.3, M.bronze, -18, 0.6, -17.85, 0, false, null, 0.02);
  for (const x of [-23, -18, -13]) box(2.2, 3.6, 0.2, M.dark, x, 12, -17.9, 0, false, null, 0);
  for (let i = 0; i < 4; i++) box(10 - i * 0.6, 0.18, 1.2, M.marble, -18, i * 0.18, -15.4 - i * 0.6, 0, false, null, 0.02);
  // Temple of Saturn (grey granite columns)
  place('temple', -44, 6, 15, 'Temple of Saturn', '🏺');
  box(26, 4, 18, M.trav, -46, 0, 6, 0, true, '#c3b08a'); cornice(-46, 6, 26, 18, 3.6, 0.8, M.trav);
  for (let i = 0; i < 8; i++) box(0.5, 4 - i * 0.5, 14, M.trav, -32.75 + i * 0.5, 0, 6, 0, false, null, 0.02);
  addBox(-31, 6, 4, 14, 0, '#c3b08a');
  for (let i = 0; i < 6; i++) column(-35.5, -0.5 + i * 2.6, 11, 0.62, 4, false, 'granite');
  for (const z of [-0.5, 12.5]) column(-38.4, z, 11, 0.62, 4, false, 'granite');
  box(16, 11, 14, M.trav, -50, 4, 6, 0, false);
  box(25.5, 1.9, 17.6, M.marble, -46, 15, 6, 0, false, null, 0.04); cornice(-46, 6, 25.5, 17.6, 16.6, 0.9, M.marble);
  pediment(-33.4, 6, 17.6, 3.8, 17.1, Math.PI / 2, M.marble);
  roof(-46.5, 6, 25, 17.6, 3.8, 17.1, 0, M.roof, M.marble);
  // Tabularium
  place('tabularium', -78, 2, 14, 'The Tabularium', '🗄️');
  box(14, 10, 44, M.tufa, -78, 0, 2, 0, true, '#c3b08a');
  mesh(archGeo(44, 8, 11, { aw: 2.6, spring: 5.2, y0: 1.2, depth: 1.2 }), M.trav, -70.6, 10, 2, Math.PI / 2);
  for (let i = 0; i <= 11; i++) column(-69.8, -20 + i * 4, 6.4, 0.24, 10.4, false);
  box(12, 7.5, 43, M.dark, -77.5, 10, 2, 0, false, null, 0); cornice(-78, 2, 14, 44, 17.8, 1, M.trav);
  roof(-78, 2, 44, 14.5, 2.4, 18.3, Math.PI / 2);

  // ================= LIBRARY & TRAJAN'S COLUMN =================
  place('library', -28, -68, 18, 'The Library', '📜');
  flat(48, 30, M.slabs, -28, -70, 0.065);
  box(6, 6, 6, M.marble, -28, 0, -72, 0, true, '#d7cbb2', 0.08); cornice(-28, -72, 6, 6, 5.5, 0.7, M.marble);
  { const sh = new THREE.CylinderGeometry(1.85, 1.95, 26, 48); const uv = sh.attributes.uv, p = sh.attributes.position;
    for (let i = 0; i < uv.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); uv.setXY(i, (a / (Math.PI * 2) + 0.5) * 3, p.getY(i) + 13); }
    mesh(sh, M.spiral, -28, 19, -72); }
  mesh(projUV(lathe([[1.95, 0], [2.4, 0.3], [2.4, 0.8], [2.1, 1.0], [0, 1.0]], 32)), M.marble, -28, 32, -72);
  { const t = new THREE.Mesh(statueGeometry({ toga: '#fff', tunic: '#fff' }), M.bronze); t.scale.setScalar(1.7); t.position.set(-28, 33, -72); t.rotation.y = 0.4; t.castShadow = true; scene.add(t); }
  for (const x of [-45, -11]) {
    box(14, 13, 24, M.trav, x, 0, -72, 0, true, '#c3b08a'); cornice(x, -72, 14, 24, 12.6, 0.9, M.marble);
    roof(x, -72, 24, 14.5, 2.6, 13.1, Math.PI / 2, M.roof, M.marble);
    const fx = x < -28 ? x + 7.8 : x - 7.8;
    for (let i = 0; i < 6; i++) column(fx, -82 + i * 4, 10, 0.4);
    box(1.6, 1.2, 22, M.marble, fx, 10, -72, 0, false, null, 0.04);
  }
  statue(-37, -60, 0.2); statue(-19, -60, -0.2);

  // ================= TRAJAN'S MARKET =================
  place('market', 35, -60, 20, "Trajan's Market", '🛒');
  for (const td of [{ R: 24, h: 7, y: 0, aw: 2.6, sp: 4.6 }, { R: 27.5, h: 6, y: 7, aw: 2.2, sp: 3.6, y0: 0.9 }, { R: 31, h: 5, y: 13, aw: 1.8, sp: 2.8, y0: 0.9 }]) {
    const N = 14, dth = Math.PI / N, chord = 2 * td.R * Math.sin(dth / 2);
    const inst = new THREE.InstancedMesh(archGeo(chord + 0.05, td.h, 1, { aw: td.aw, spring: td.sp, y0: td.y0 || 0, depth: 3 }), M.brick, N); inst.castShadow = inst.receiveShadow = true;
    const cap = new THREE.InstancedMesh(bx(chord + 0.5, 0.45, 4, 0.05), M.trav, N); cap.castShadow = cap.receiveShadow = true;
    for (let i = 0; i < N; i++) {
      const th = Math.PI + (i + 0.5) * dth, px = 35 + td.R * Math.cos(th), pz = -68 + td.R * Math.sin(th), ry = Math.atan2(35 - px, -68 - pz);
      inst.setMatrixAt(i, _m(px, td.y, pz, 0, ry, 0)); cap.setMatrixAt(i, _m(px, td.y + td.h + 0.22, pz, 0, ry, 0));
      if (td.y === 0) colliders.push({ t: 'b', x: px, z: pz, hw: chord / 2 + 0.1, hd: 1.6, c: Math.cos(ry), s: Math.sin(ry) });
    }
    scene.add(inst); scene.add(cap);
  }
  foot.push({ t: 'arc', x: 35, z: -68, r: 26, color: '#9b5a3a' });
  stall(26, -50, 0.2, M.red); stall(35, -50, 0, M.ochre); stall(44, -50, -0.2, M.blue);
  amphora(30, -46); amphora(30.7, -46.4); amphora(40, -46.5); amphora(40.6, -46.9, 0.9);

  // ================= THE SUBURA =================
  place('subura', 62, -18, 16, 'The Subura', '🏘️');
  const winDark = [], winFrame = [], shutters = [], balconies = [];
  function insula(x, z, w, d, h, plasterM) {
    box(w, 4, d, M.brick, x, 0, z, 0, true, '#b87a50', 0.04);
    box(w, h - 4, d, plasterM, x, 4, z, 0, false, null, 0.04);
    cornice(x, z, w, d, 3.8, 0.45, M.trav); cornice(x, z, w, d, h - 0.3, 0.6, M.trav);
    roof(x, z, Math.max(w, d), Math.min(w, d) + 0.4, 2.2, h + 0.1, w > d ? 0 : Math.PI / 2);
    for (const [fx, fz, ry, len] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) {
      const nx = Math.sin(ry), nz = Math.cos(ry), tx = Math.cos(ry), tz = -Math.sin(ry), nwin = Math.max(1, Math.floor(len / 2.8));
      for (let fl = 0; fl * 3.1 + 5.2 < h - 1.5; fl++) for (let k = 0; k < nwin; k++) {
        const off = (k - (nwin - 1) / 2) * (len / nwin), y = 5.2 + fl * 3.1, px = x + fx + tx * off, pz = z + fz + tz * off;
        winDark.push(_m(px + nx * 0.02, y + 0.65, pz + nz * 0.02, 0, ry)); winFrame.push(_m(px + nx * 0.05, y + 0.65, pz + nz * 0.05, 0, ry));
        if (RNG() < 0.75) { shutters.push(_m(px + nx * 0.25 + tx * 0.75, y + 0.65, pz + nz * 0.25 + tz * 0.75, 0, ry + 1.2)); shutters.push(_m(px + nx * 0.25 - tx * 0.75, y + 0.65, pz + nz * 0.25 - tz * 0.75, 0, ry - 1.2)); }
        if (fl === 0 && RNG() < 0.35) balconies.push(_m(px + nx * 0.6, y - 0.3, pz + nz * 0.6, 0, ry));
      }
      const nshop = Math.max(1, Math.floor(len / 4));
      for (let k = 0; k < nshop; k++) { const off = (k - (nshop - 1) / 2) * (len / nshop), px = x + fx + tx * off, pz = z + fz + tz * off; box(2.6, 2.8, 0.1, M.dark, px + nx * 0.03, 0, pz + nz * 0.03, ry, false, null, 0); box(3.1, 0.4, 0.3, M.trav, px + nx * 0.12, 2.8, pz + nz * 0.12, ry, false, null, 0.03); }
    }
  }
  insula(50, -18, 12, 14, 15, M.plaster); insula(66, -20, 14, 12, 19, M.plasterRed); insula(82, -16, 10, 12, 13, M.plaster);
  {
    const inst = (geo, m, list, shadow = true) => { const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach((mm, i) => o.setMatrixAt(i, mm)); o.castShadow = shadow; o.receiveShadow = true; scene.add(o); };
    inst(bx(1.0, 1.3, 0.06, 0), M.dark, winDark, false);
    inst(mergeGeometries([bx(1.3, 0.14, 0.12, 0.02).clone().translate(0, 0.72, 0), bx(1.3, 0.14, 0.12, 0.02).clone().translate(0, -0.72, 0), bx(0.14, 1.3, 0.12, 0.02).clone().translate(0.6, 0, 0), bx(0.14, 1.3, 0.12, 0.02).clone().translate(-0.6, 0, 0)]), M.trav, winFrame);
    inst(bx(0.55, 1.3, 0.05, 0.01), M.wood, shutters);
    inst(mergeGeometries([bx(2.2, 0.12, 1.0, 0.02), bx(2.2, 0.8, 0.06, 0.01).clone().translate(0, 0.45, 0.47), bx(0.06, 0.8, 1, 0.01).clone().translate(1.07, 0.45, 0), bx(0.06, 0.8, 1, 0.01).clone().translate(-1.07, 0.45, 0)]), M.wood, balconies);
  }
  mesh(projUV(new THREE.SphereGeometry(1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.brick, 45, 0, -8.6); addCircle(45, -8.6, 1.7, '#9b5a3a');
  const ovenFire = mesh(new THREE.CircleGeometry(0.5, 20), M.fire, 45, 0.5, -7.03, 0, false);
  box(3, 1, 1.2, M.wood, 49.5, 0, -8.4, 0, true, null, 0.03);
  { const breadM = new THREE.MeshStandardMaterial({ color: '#b57a3c', roughness: 0.9 }); for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.16, 12, 8), breadM, 48.5 + i * 0.4, 1.08, -8.4, 0, false).scale.set(1, 0.6, 1); }

  // ================= WORD FORGE =================
  place('forge', 62, -42, 10, 'The Word Forge', '⚒️');
  box(12, 5, 1, M.brick, 62, 0, -47, 0, true, '#8a5a3a'); box(1, 5, 8, M.brick, 56.5, 0, -43, 0, true); box(1, 5, 8, M.brick, 67.5, 0, -43, 0, true);
  mesh(bx(13, 0.25, 9.5, 0.03), M.roof, 62, 5.4, -42.6).rotation.x = -0.12;
  for (const xx of [56.5, 67.5]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 5.2, 8), M.trunk, xx, 2.6, -38.6);
  box(3, 2.6, 2.4, M.brick, 62, 0, -45, 0, false);
  mesh(new THREE.PlaneGeometry(1.4, 1.1), M.fire, 62, 1.1, -43.78, 0, false);
  const forgeLight = new THREE.PointLight('#ff8a2a', 25, 14, 2); forgeLight.position.set(62, 1.6, -42.5); scene.add(forgeLight);
  mesh(lathe([[0, 0], [0.3, 0], [0.22, 0.4], [0.2, 0.55], [0.45, 0.6], [0.5, 0.75], [0, 0.75]], 4), M.lead, 59, 0, -41.5, 0.8); addCircle(59, -41.5, 0.5);

  // ================= BATHS OF TRAJAN =================
  place('baths', 100, -45, 24, 'Baths of Trajan', '♨️');
  box(52, 16, 36, M.brick, 100, 0, -55, 0, true, '#9b5a3a'); cornice(100, -55, 52, 36, 15.5, 1.2, M.trav);
  mesh(projUV(new THREE.SphereGeometry(11, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2)), M.plasterWhite, 100, 16, -55);
  mesh(projUV(new THREE.CylinderGeometry(11.3, 11.3, 1.2, 40)), M.trav, 100, 16.6, -55);
  for (const x of [82, 118]) { mesh(projUV(new THREE.SphereGeometry(6, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.plasterWhite, x, 16, -55); mesh(projUV(new THREE.CylinderGeometry(6.2, 6.2, 0.8, 30)), M.trav, x, 16.4, -55); }
  box(52, 14, 0.1, M.dark, 100, 0.4, -36.94, 0, false, null, 0);
  mesh(archGeo(52, 15, 7, { aw: 4.4, spring: 9, y0: 2, depth: 1 }), M.trav, 100, 0, -36.4);
  for (let i = 0; i <= 7; i++) column(74 + i * 52 / 7, -35.6, 12.5, 0.5, 0, i > 0 && i < 7);
  const pool = { x: 116, z: -27 };
  for (const [dx, dz, w, d] of [[0, -3.6, 18.6, 0.6], [0, 3.6, 18.6, 0.6], [-9.3, 0, 0.6, 7.8], [9.3, 0, 0.6, 7.8]]) box(w, 0.7, d, M.marble, pool.x + dx, 0, pool.z + dz, 0, false, null, 0.08);
  addBox(pool.x, pool.z, 19, 8, 0, '#cfc2a4');
  flat(18, 7, M.marble, pool.x, pool.z, 0.07);
  const poolWater = flat(18, 7, M.water, pool.x, pool.z, 0.55); poolWater.visible = false;
  statue(pool.x, pool.z, Math.PI, 1.1, 0.07, false);

  // ================= COLOSSEUM =================
  place('colosseum', 100, 32, 36, 'The Colosseum', '🏟️');
  {
    const A = 34, B = 28, N = 52, pts = [];
    for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2; pts.push([A * Math.cos(t), B * Math.sin(t), t]); }
    const avg = pts.reduce((s, p, i) => { const q = pts[(i + 1) % N]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0) / N;
    const tiers = [archGeo(avg, 8, 1, { aw: avg * 0.6, spring: 5.6, depth: 1.4 }), archGeo(avg, 7.5, 1, { aw: avg * 0.56, spring: 5.2, y0: 1.0, depth: 1.4 }),
      archGeo(avg, 7.5, 1, { aw: avg * 0.56, spring: 5.2, y0: 1.0, depth: 1.4 }), archGeo(avg, 5, 1, { aw: avg * 0.26, spring: 3.3, y0: 2.3, depth: 1.4 })];
    const ys = [0, 8, 15.5, 23];
    tiers.forEach((g, ti) => {
      const inst = new THREE.InstancedMesh(g, M.trav, N); inst.castShadow = inst.receiveShadow = true;
      for (let i = 0; i < N; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % N], tm = (p0[2] + (i === N - 1 ? Math.PI * 2 : p1[2])) / 2;
        const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const ry = Math.atan2(Math.cos(tm) / A, Math.sin(tm) / B);
        inst.setMatrixAt(i, _m(100 + mx, ys[ti], 32 + mz, 0, ry, 0, len / avg + 0.01, 1, 1));
        if (ti < 3) { const nx = Math.cos(p0[2]) / A, nz = Math.sin(p0[2]) / B, nn = Math.hypot(nx, nz); column(100 + p0[0] + nx / nn * 0.75, 32 + p0[1] + nz / nn * 0.75, ti === 0 ? 7.6 : 7.0, 0.32, ys[ti] + (ti === 0 ? 0 : 0.4), false); }
        if (ti === 1 && Q === 'high') statues.push({ x: 100 + mx * 0.985, z: 32 + mz * 0.985, ry, s: 1.05, y: ys[ti] + 1.0 });
      }
      scene.add(inst);
    });
    for (const y of [8, 15.5, 23, 28]) { const r = new THREE.Mesh(projUV(new THREE.CylinderGeometry(1, 1, 0.6, 96, 1, true)), M.trav); r.scale.set(A + 1.0, 1, B + 1.0); r.position.set(100, y, 32); r.castShadow = true; scene.add(r); }
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 22, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 1, side: THREE.DoubleSide })); inner.scale.set(A - 2.6, 1, B - 2.6); inner.position.set(100, 11, 32); scene.add(inner);
    const cavG = new THREE.CylinderGeometry(1, 0.42, 1, 96, 1, true); { const uv = cavG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 190, uv.getY(i) * 26); }
    const seatM = M.slabs.clone(); seatM.side = THREE.DoubleSide; seatM.polygonOffset = false;
    const cav = new THREE.Mesh(cavG, seatM);
    cav.scale.set(A - 1.4, 23, B - 1.4); cav.position.set(100, 15.6, 32); cav.receiveShadow = true; scene.add(cav);
    const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 64), M.sand); arena.rotation.x = -Math.PI / 2; arena.scale.set((A - 1.4) * 0.42, (B - 1.4) * 0.42, 1); arena.position.set(100, 4.1, 32); arena.receiveShadow = true; scene.add(arena);
    colliders.push({ t: 'e', x: 100, z: 32, rx: A + 1.1, rz: B + 1.1 }); foot.push({ t: 'e', x: 100, z: 32, rx: A, rz: B, color: '#cdb994' });
    const masts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 6), M.trunk, 40);
    for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; masts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(100 + (A + 0.3) * Math.cos(t), 31, 32 + (B + 0.3) * Math.sin(t))); }
    scene.add(masts);
  }

  // ================= CIRCUS MAXIMUS =================
  place('circus', 20, 83, 40, 'The Circus Maximus', '🏁');
  flat(132, 30, M.sand, 20, 83, 0.06);
  box(84, 1.4, 4, M.marble, 22, 0, 83, 0, true, '#d7cbb2', 0.08); cornice(22, 83, 84, 4, 1.2, 0.5, M.marble);
  mesh(new THREE.CylinderGeometry(0.45, 1.0, 18, 4), M.granite, 22, 10.4, 83, Math.PI / 4);
  mesh(new THREE.ConeGeometry(0.62, 1.4, 4), M.gilded, 22, 20.1, 83, Math.PI / 4);
  for (const x of [-21, 65]) for (const dz of [-1, 0, 1]) mesh(new THREE.ConeGeometry(0.5, 4, 16), M.gilded, x, 2, 83 + dz * 1.1);
  statue(4, 83, 0, 1.0, 1.4, false); statue(40, 83, Math.PI, 1.0, 1.4, false);
  mesh(archGeo(115, 9, 23, { aw: 2.8, spring: 5, depth: 1.2 }), M.trav, 27.5, 0, 59.4); cornice(27.5, 59.4, 115, 1.2, 8.7, 0.8, M.trav, 0, 'n');
  {
    const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i < 10; i++) { s.lineTo(i * 0.7, 9 - i * 0.85); s.lineTo((i + 1) * 0.7, 9 - i * 0.85); } s.lineTo(7, 0); s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 115, bevelEnabled: false }); g.translate(0, 0, -57.5); projUV(g);
    mesh(g, M.marble, 27.5, 0, 60.1, -Math.PI / 2);
    const south = mesh(g, M.marble, 20, 0, 106, Math.PI / 2); south.scale.z = 130 / 115;
    addBox(27.5, 63.6, 115, 7.2, 0, '#bba98a'); addBox(20, 102.5, 130, 7.2, 0, '#bba98a');
  }
  box(4, 6, 30, M.trav, -47, 0, 83, 0, true, '#bba98a');
  mesh(archGeo(30, 6, 8, { aw: 2.4, spring: 3.6, depth: 0.6 }), M.trav, -44.9, 0, 83, Math.PI / 2);
  function makeHorse(x, z) {
    const h = new THREE.Group(); h.position.set(x, 0, z);
    const coat = new THREE.MeshStandardMaterial({ color: pickR(['#5a3a24', '#3a2618', '#7a5236']), roughness: 0.55 });
    const add = (g, px, py, pz, rz, m = coat) => { const o = new THREE.Mesh(g, m); o.position.set(px, py, pz); o.rotation.z = rz; h.add(o); };
    add(new THREE.CapsuleGeometry(0.32, 1.0, 6, 14), 0, 1.3, 0, Math.PI / 2);
    add(new THREE.CapsuleGeometry(0.17, 0.55, 4, 12), 0.75, 1.7, 0, -0.65);
    add(new THREE.CapsuleGeometry(0.12, 0.38, 4, 12), 1.05, 1.92, 0, -1.9);
    for (const [lx, lz] of [[-0.5, -0.17], [-0.5, 0.17], [0.5, -0.17], [0.5, 0.17]]) add(new THREE.CapsuleGeometry(0.06, 0.95, 4, 8), lx, 0.55, lz, 0);
    add(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), -0.95, 1.15, 0, -0.4, new THREE.MeshStandardMaterial({ color: '#1e140c' }));
    return h;
  }
  const chariot = new THREE.Group(); chariot.position.set(-28, 0, 79);
  { const b = new THREE.Mesh(projUV(lathe([[0.5, 0], [0.55, 0.6], [0.45, 1.0], [0, 1.0]], 16)), M.red); b.scale.set(1, 1, 0.9); b.position.set(0, 0.45, 0); chariot.add(b);
    for (const s of [-0.75, 0.75]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 24), M.wood); w.position.set(-0.1, 0.5, s); chariot.add(w); for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), M.wood); sp.position.set(-0.1, 0.5, s); sp.rotation.z = k * Math.PI / 4; chariot.add(sp); } }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 8), M.wood); pole.rotation.z = Math.PI / 2; pole.position.set(1.8, 0.8, 0); chariot.add(pole);
    for (const s of [-0.5, 0.5]) chariot.add(makeHorse(3.2, s));
    chariot.traverse(o => { o.castShadow = true; }); scene.add(chariot); addBox(-26.5, 79, 6.5, 2.2, 0, null, false); }

  // ================= PALATINE HOUSE =================
  place('villa', -50, 45, 18, 'House on the Palatine', '🏡');
  box(22, 1.4, 14, M.plasterRed, -50, 0, 47, 0, true, '#c9a77c', 0.04);
  box(22, 5.6, 14, M.plasterWhite, -50, 1.4, 47, 0, false, null, 0.04); cornice(-50, 47, 22, 14, 6.7, 0.6, M.trav);
  roof(-50, 47, 22, 14.4, 3.2, 7.1, 0);
  for (const x of [-53, -47]) column(x, 39.3, 6, 0.32);
  pediment(-50, 39.6, 7.6, 1.6, 6.2, 0, M.plasterWhite); box(7.8, 0.4, 1.4, M.trav, -50, 6, 39.6, 0, false, null, 0.04);
  box(2.2, 3.4, 0.2, M.wood, -50, 0, 39.9, 0, false, null, 0.02);
  for (const [x, z, w, d] of [[-63, 47, 0.8, 26], [-37, 47, 0.8, 26], [-50, 60, 27, 0.8], [-58.5, 34, 10, 0.8], [-41.5, 34, 10, 0.8]]) { box(w, 2.2, d, M.plasterWhite, x, 0, z, 0, true, '#c9a77c', 0.06); box(w + 0.2, 0.2, d + 0.2, M.roof, x, 2.2, z, 0, false, null, 0.02); }
  flat(25, 24, M.grass, -50, 47, 0.045);
  fountain(-50, 30, 1.4);
  for (const [x, z] of [[-60, 37], [-60, 57], [-40, 57], [-40, 37], [-66, 30], [-34, 30]]) tree('cypress', x, z, 1);
  for (let i = 0; i < 10; i++) tree('bush', -61 + i * 2.4, 58.5, 0.9);
  statue(-56, 52, 0.6, 1.05); statue(-44, 52, -0.6, 1.05);

  // ================= WAREHOUSE BY THE TIBER =================
  place('warehouse', -108, -20, 16, 'Warehouse by the Tiber', '📦');
  box(14, 9, 30, M.brick, -110, 0, -20, 0, true, '#9b5a3a'); cornice(-110, -20, 14, 30, 8.7, 0.6, M.trav);
  mesh(archGeo(30, 6, 6, { aw: 2.6, spring: 4, depth: 0.6 }), M.trav, -102.8, 0, -20, Math.PI / 2);
  box(0.1, 5, 29, M.dark, -103.1, 0, -20, 0, false, null, 0);
  roof(-110, -20, 30, 14.5, 3, 9.1, Math.PI / 2);
  for (let i = 0; i < 8; i++) amphora(-99, -30 + i * 0.9);
  for (let i = 0; i < 4; i++) crate(-98, -10 + i * 1.2);
  const ship = (x, z, s, ry, big = true) => {
    const g = new THREE.Group();
    const hull = new THREE.Shape(); hull.moveTo(-6, 1.7); hull.bezierCurveTo(-5.8, 0.2, -3, -0.3, -1, -0.3); hull.lineTo(3, -0.3); hull.bezierCurveTo(5.5, -0.1, 6.8, 1.2, 7.4, 2.8); hull.lineTo(6.6, 2.0); hull.lineTo(-6, 1.7);
    const hg = new THREE.ExtrudeGeometry(hull, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelSegments: 3, curveSegments: 16 }); hg.translate(0, 0, -1.7); projUV(hg);
    g.add(new THREE.Mesh(hg, M.wood));
    const deck = new THREE.Mesh(bx(11.5, 0.15, 3.6, 0.02), M.wood); deck.position.y = 1.6; g.add(deck);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 10, 10), M.trunk); mast.position.set(0, 6.5, 0); g.add(mast);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.4, 8), M.trunk); yard.rotation.x = Math.PI / 2; yard.position.set(0, 10.8, 0); g.add(yard);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.4, 10, 8), M.sail); sail.rotation.y = Math.PI / 2; sail.position.set(0.4, 8, 0);
    const sp = sail.geometry.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getY(i) + 2.7) / 5.4 * Math.PI) * 0.7 * (1 - Math.pow(sp.getX(i) / 3.4, 2) * 0.3)); sail.geometry.computeVertexNormals(); g.add(sail);
    for (const s2 of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 11, 4), M.trunk); rope.position.set(s2 * 3, 6.2, 0); rope.rotation.z = s2 * 0.55; g.add(rope); }
    if (big) for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(amphoraGeo, M.clay); a.position.set(-3 + i * 1.2, 1.7, rand(-0.8, 0.8)); g.add(a); }
    g.position.set(x, -0.2, z); g.rotation.y = ry; g.scale.setScalar(s); g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); scene.add(g);
    updaters.push((dt, t) => { g.rotation.z = Math.sin(t * 0.7 + x) * 0.02; g.position.y = -0.2 + Math.sin(t * 0.9 + z) * 0.07; });
  };
  ship(-134, -16, 0.6, 0, false);

  // ================= HARBOR =================
  place('harbor', -90, 106, 26, 'Harbor at Ostia', '⚓');
  { const pier = new THREE.Mesh(bx(PIER.x2 - PIER.x1, 0.5, PIER.z2 - PIER.z1 + 4, 0.04), M.wood); pier.position.set((PIER.x1 + PIER.x2) / 2, 0.35, (PIER.z1 + PIER.z2) / 2 - 2); pier.receiveShadow = pier.castShadow = true; scene.add(pier); }
  for (let z = 112; z < 150; z += 4) for (const x of [PIER.x1 + 0.3, PIER.x2 - 0.3]) mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 8), M.trunk, x, -0.4, z);
  box(64, 0.8, 10, M.tufa, -78, -0.4, 111, 0, false, null, 0.06);
  for (let x = -106; x < -48; x += 6) mesh(lathe([[0, 0], [0.22, 0], [0.18, 0.3], [0.26, 0.5], [0, 0.55]], 12), M.tufa, x, 0.4, 115.4);
  for (const [x, w] of [[-118, 18], [-62, 22]]) { box(w, 8, 12, M.brick, x, 0, 92, 0, true, '#9b5a3a'); cornice(x, 92, w, 12, 7.7, 0.5, M.trav); roof(x, 92, w, 12.5, 2.6, 8.1, 0); mesh(archGeo(w, 5, Math.floor(w / 4), { aw: 2.2, spring: 3.4, depth: 0.5 }), M.trav, x, 0, 98.3); box(w - 0.4, 4.4, 0.1, M.dark, x, 0, 97.95, 0, false, null, 0); }
  ship(-106, 128, 1, Math.PI / 2); ship(-77, 134, 1.05, -Math.PI / 2); ship(-60, 162, 0.9, 0.3); ship(-140, 155, 0.85, 2.6); ship(10, 190, 0.9, -0.4);
  box(10, 2, 10, M.tufa, -30, -1, 150, 0, false, null, 0.1); box(7, 12, 7, M.trav, -30, 1, 150, 0, false, null, 0.1); cornice(-30, 150, 7, 7, 12.6, 0.6, M.trav);
  box(5, 8, 5, M.trav, -30, 13, 150, 0, false, null, 0.08); mesh(projUV(new THREE.CylinderGeometry(1.6, 1.9, 4, 20)), M.trav, -30, 23, 150);
  mesh(new THREE.SphereGeometry(1.1, 14, 10), M.fire, -30, 25.8, 150, 0, false);
  for (let i = 0; i < 10; i++) amphora(-70 + (i % 5) * 0.62, 108 + Math.floor(i / 5) * 0.62);
  for (let i = 0; i < 5; i++) crate(-84 + i * 1.1, 109);

  // ================= CITY WALL & GATE =================
  place('gate', 148, 0, 12, 'The City Gate', '🚪');
  box(3.2, 9, 108, M.tufa, 150, 0, -64, 0, true, '#bba98a'); box(3.2, 9, 108, M.tufa, 150, 0, 64, 0, true, '#bba98a');
  for (const z of [-8, 8]) { box(8, 14, 8, M.tufa, 150, 0, z, 0, true, '#bba98a'); cornice(150, z, 8, 8, 13.6, 0.6, M.trav); for (const y of [6, 10]) box(8.1, 1.4, 1.2, M.dark, 150, y, z, 0, false, null, 0); }
  mesh(archGeo(8, 12, 1, { aw: 5, spring: 6.4, depth: 4 }), M.trav, 150, 0, 0, Math.PI / 2);
  { const merl = new THREE.InstancedMesh(bx(1.4, 1.1, 3.2, 0.05), M.tufa, 90); let k = 0;
    for (const [z0, z1] of [[-118, -12], [12, 118]]) for (let z = z0; z < z1 && k < 70; z += 3.2) merl.setMatrixAt(k++, _m(150, 9.55, z));
    for (const z of [-8, 8]) for (const [dx, dz] of [[-3.3, -3.3], [-3.3, 0], [-3.3, 3.3], [3.3, -3.3], [3.3, 0], [3.3, 3.3], [0, -3.3], [0, 3.3]]) if (k < 90) merl.setMatrixAt(k++, _m(150 + dx, 14.6, z + dz, 0, 0, 0, 1, 1, 0.4));
    merl.count = k; merl.castShadow = merl.receiveShadow = true; scene.add(merl); }

  // ================= AQUEDUCT =================
  place('aqueduct', 178, -30, 18, 'The Aqueduct', '🌉');
  {
    const lower = archGeo(40, 11, 5, { aw: 6, spring: 8, depth: 2.6 }), upper = archGeo(40, 6, 10, { aw: 2.6, spring: 3.9, y0: 0.6, depth: 2.4 });
    for (let x0 = 142; x0 < 335; x0 += 40) {
      const cx = x0 + 20;
      mesh(lower, M.tufa, cx, 0, -30); mesh(upper, M.tufa, cx, 11, -30);
      box(40, 0.5, 3.2, M.trav, cx, 10.8, -30, 0, false, null, 0.05);
      box(40, 1.8, 3, M.tufa, cx, 17, -30, 0, false, null, 0.05); box(40.2, 0.35, 3.4, M.trav, cx, 18.8, -30, 0, false, null, 0.04);
      for (let k = 0; k <= 5; k++) addBox(x0 + k * 8, -30, 2.2, 2.8, 0, '#cdb994', true);
    }
    box(8, 20, 8, M.tufa, 138, 0, -30, 0, true, '#cdb994'); cornice(138, -30, 8, 8, 19.5, 0.8, M.trav);
  }
  const spout = mesh(new THREE.CylinderGeometry(0.35, 0.5, 17, 12, 1, true), M.water, 133.6, 8.5, -30, 0, false); spout.visible = false;
  box(6, 0.8, 6, M.trav, 131, 0, -30, 0, true, '#cdb994', 0.08);
  const tankWater = flat(5.4, 5.4, M.water, 131, -30, 0.75); tankWater.visible = false;

  // ================= FENCE to the hill country =================
  place('checkpoint', 208, 0, 12, 'Hill Road Checkpoint', '🛡️');
  const fenceCol = { t: 'b', x: 210, z: 18.5, hw: 0.6, hd: 143.5, c: 1, s: 0, fence: true }; colliders.push(fenceCol);
  { const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.15, 2.2, 7), M.trunk, 100); let k = 0;
    for (let z = -125; z <= 162 && k < 100; z += 3) { if (Math.abs(z) < 4) continue; posts.setMatrixAt(k++, _m(210, 1.1, z, rand(-0.04, 0.04), 0, rand(-0.04, 0.04))); }
    posts.count = k; posts.castShadow = true; scene.add(posts);
    for (const y of [0.8, 1.7]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 121, 6), M.trunk, 210, y, -64.5).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.06, 0.06, 158, 6), M.trunk, 210, y, 83).rotation.x = Math.PI / 2; } }
  const gateL = new THREE.Group(), gateR = new THREE.Group();
  for (const [g, s] of [[gateL, -1], [gateR, 1]]) { g.position.set(210, 0, s * 4); const p = new THREE.Mesh(bx(0.2, 2, 4, 0.02), M.wood); p.position.set(0, 1.1, -s * 2); p.castShadow = true; g.add(p); scene.add(g); }
  box(4, 3, 4, M.plasterWhite, 216, 0, 10, 0, true, '#8a6a4a'); roof(216, 10, 4, 4.4, 1.4, 3.05, 0);
  function setFenceOpen(open) { fenceCol.off = open; gateL.rotation.y = open ? -1.4 : 0; gateR.rotation.y = open ? 1.4 : 0; }

  // ================= AQUEDUCT SOURCE (finale) =================
  place('finale', 292, -14, 30, 'The Aqueduct Source', '⛰️');
  flat(42, 26, M.crops, 282, 20, 0.055);
  { const n = Q === 'low' ? 200 : 700, ci = new THREE.InstancedMesh(blob(0.35, 1, 0.3, 2.2, 1.6), M.leaf, n);
    for (let i = 0; i < n; i++) ci.setMatrixAt(i, _m(262 + (i % 35) * 1.15 + rand(-0.15, 0.15), 0.3, 8.5 + Math.floor(i / 35) * 1.2 + rand(-0.1, 0.1), 0, rand(0, 6), 0, rand(0.8, 1.2), rand(0.8, 1.4), rand(0.8, 1.2)));
    ci.castShadow = ci.receiveShadow = true; scene.add(ci); }
  box(10, 5, 8, M.plasterWhite, 255, 0, 28, 0, true, '#c9a77c'); roof(255, 28, 10, 8.4, 2.3, 5.05, 0);
  for (const [x, z, w, d] of [[282, 6.5, 42, 0.15], [261, 20, 0.15, 27], [303, 20, 0.15, 27]]) box(w, 0.12, d, M.wood, x, 0.9, z, 0, true, '#8a6a4a', 0.01);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(290.5, 17.2, -28.2), new THREE.Vector3(290.5, 2, -28.2), new THREE.Vector3(290.5, 0.35, -26.5), new THREE.Vector3(290.5, 0.35, 5.5)]), 64, 0.2, 12, false), M.lead, 0, 0, 0);
  box(10, 3, 10, M.trav, 336, 0, -30, 0, true, '#cdb994', 0.1);
  for (let i = 0; i < 10; i++) { const r = mesh(blob(rand(0.4, 0.8), 1, 0.25, i * 1.3), M.stone, 329 + rand(-1.5, 1.5), 0.35, -30 + rand(-2, 2)); r.rotation.set(rand(0, 3), rand(0, 3), 0); }
  for (let i = 0; i < 3; i++) mesh(bx(3, 0.12, 0.35, 0.02), M.wood, 329 + rand(-1, 1), 0.7 + i * 0.2, -30 + rand(-1.5, 1.5)).rotation.y = rand(0, 3);
  addCircle(329, -30, 2.4, '#9b927f');

  // ---------- decor ----------
  for (const [x, z] of [[24, 6], [24.7, 6.5], [-6, -10], [55, 4.6], [-95, 4.6]]) amphora(x, z);
  for (const [x, z] of [[26, 8], [-96, 6], [140, 6]]) crate(x, z);
  stall(-4, 9, Math.PI, M.blue); stall(70, 6, Math.PI, M.red);

  // ================= trees, bushes, grass =================
  for (const [x, z] of [[-30, -20], [-33, 22], [40, 24], [-8, -45], [8, -45], [-36, -56], [-14, -56], [120, -10], [130, 10], [75, 8], [-60, -10], [-60, 18], [-90, 20], [-90, 50], [-90, 80], [175, 15], [190, -12], [-23, 32], [-28, 40]]) tree('cypress', x, z, 1);
  for (const [x, z] of [[-70, 70], [-80, 40], [52, 46], [-20, 40], [160, 40], [180, 60], [230, 40], [240, -60], [260, 60], [320, 40], [230, -20], [270, -50], [320, 70], [195, 80], [-120, 60], [-75, -50], [-110, 20], [-15, -95], [70, -95], [130, -95], [160, -70], [250, 100], [300, 120], [180, 130], [-60, 80]]) tree('pine', x, z, 1.2);
  for (const [x, z] of [[245, 10], [250, 40], [310, 5], [314, 32], [270, 45], [222, -40], [235, 70]]) tree('olive', x, z, 1);
  for (let i = 0; i < 26; i++) tree('bush', rand(155, 330), rand(-110, 150), rand(0.8, 1.4));
  for (const [x, z] of [[-38, -14], [-38, 14], [44, -14], [44, 14], [-6, -30], [6, -30], [-8, 30]]) tree('bush', x, z, 1);
  {
    const cyG = projUV(lathe([[0, 0], [0.7, 0.4], [0.95, 1.8], [0.9, 3.6], [0.7, 5.4], [0.45, 6.8], [0.2, 7.8], [0, 8.4]], 14));
    { const p = cyG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * n3(x * 2, y * 0.9, z * 2); p.setX(i, x * k); p.setZ(i, z * k); } cyG.computeVertexNormals(); }
    const tc = trees.cypress, cy = new THREE.InstancedMesh(cyG, M.leafDark, tc.length), cyT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), M.trunk, tc.length);
    tc.forEach((t, i) => { cy.setMatrixAt(i, _m(t.x, 0.6, t.z, 0, t.r, 0, t.s, t.s * rand(0.9, 1.2), t.s)); cyT.setMatrixAt(i, _m(t.x, 0.5, t.z)); });
    const crownG = mergeGeometries(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2, r = i === 0 ? 0 : 2.4; return blob(2.2, 2, 0.22, i * 1.7, 0.45).translate(Math.cos(a) * r, rand(-0.3, 0.4), Math.sin(a) * r); }));
    const trunkG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 3, 0.1), new THREE.Vector3(1.0, 6, -0.2), new THREE.Vector3(1.2, 8, 0)]), 16, 0.28, 8, false);
    const tp = trees.pine, pc = new THREE.InstancedMesh(crownG, M.leaf, tp.length), pt = new THREE.InstancedMesh(trunkG, M.trunk, tp.length);
    tp.forEach((t, i) => { pc.setMatrixAt(i, _m(t.x + Math.cos(t.r) * 1.2 * t.s, 8.6 * t.s, t.z - Math.sin(t.r) * 1.2 * t.s, 0, t.r, 0, t.s, t.s, t.s)); pt.setMatrixAt(i, _m(t.x, 0, t.z, 0, t.r, 0, t.s, t.s, t.s)); });
    const oliveMat = M.leaf.clone(); oliveMat.color = new THREE.Color('#b8c4a0');
    const oc = mergeGeometries([0, 1, 2, 3].map(i => blob(1.3, 2, 0.3, i * 2.1, 0.7).translate(Math.cos(i * 1.6) * 1.1, i * 0.25, Math.sin(i * 1.6) * 1.1)));
    const to = trees.olive, oi = new THREE.InstancedMesh(oc, oliveMat, to.length), ot = new THREE.InstancedMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 1, 0.2), new THREE.Vector3(-0.2, 2, 0), new THREE.Vector3(0.1, 2.8, 0.1)]), 10, 0.22, 7), M.trunk, to.length);
    to.forEach((t, i) => { oi.setMatrixAt(i, _m(t.x, 3.2 * t.s, t.z, 0, t.r, 0, t.s, t.s, t.s)); ot.setMatrixAt(i, _m(t.x, 0, t.z, 0, t.r, 0, t.s, t.s, t.s)); });
    const bu = trees.bush, bi = new THREE.InstancedMesh(blob(0.8, 2, 0.28, 5.5, 0.75), M.leaf, bu.length);
    bu.forEach((t, i) => bi.setMatrixAt(i, _m(t.x, 0.45 * t.s, t.z, 0, t.r, 0, t.s, t.s, t.s)));
    for (const o of [cy, cyT, pc, pt, oi, ot, bi]) { o.castShadow = o.receiveShadow = true; scene.add(o); }
    tc.forEach(t => foot.push({ t: 'c', x: t.x, z: t.z, r: 1.2, color: '#4d6a34' }));
    tp.forEach(t => foot.push({ t: 'c', x: t.x, z: t.z, r: 4, color: '#6d8a45' }));
    to.forEach(t => foot.push({ t: 'c', x: t.x, z: t.z, r: 2.4, color: '#9aa880' }));
  }
  if (Q !== 'low') {
    const blade = (a, h, lean) => { const g = new THREE.PlaneGeometry(0.08, h, 1, 2); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) * (1 - t)); p.setZ(i, lean * t * t); } g.rotateY(a); return g; };
    const tuft = mergeGeometries(Array.from({ length: 6 }, (_, i) => blade(i * 1.05, rand(0.35, 0.65), rand(0.05, 0.2)).translate(rand(-0.15, 0.15), 0, rand(-0.15, 0.15))));
    { const p = tuft.attributes.position, col = new Float32Array(p.count * 3), c1 = new THREE.Color('#3f5a1e'), c2 = new THREE.Color('#a8b05a'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { c.copy(c1).lerp(c2, Math.min(1, p.getY(i) / 0.55)); col.set([c.r, c.g, c.b], i * 3); } tuft.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 });
    const gu = { time: { value: 0 } };
    grassMat.onBeforeCompile = sh => { sh.uniforms.time = gu.time; sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float sway = sin(time * 1.6 + wp.x * 0.25 + wp.z * 0.18) * 0.32 * position.y * position.y; transformed.x += sway; transformed.z += sway * 0.6;`); };
    const ok = (x, z) => { if (isWater(x, z)) return false; for (const r of roads) { const dx = r.x2 - r.x1, dz = r.z2 - r.z1, L2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (z - r.z1) * dz) / L2)); if (Math.hypot(x - r.x1 - t * dx, z - r.z1 - t * dz) < r.w / 2 + 0.4) return false; } if (x > 260 && x < 304 && z > 6 && z < 34) return false; return true; };
    const spots = [], target = Q === 'high' ? 20000 : 8000;
    for (let tries = 0; spots.length < target && tries < target * 3; tries++) {
      const r = RNG(); let x, z;
      if (r < 0.62) { x = rand(152, 345); z = rand(-125, 162); }
      else if (r < 0.72) { x = rand(-62, -38); z = rand(35, 59); if (x > -61.5 && x < -38.5 && z > 39.5 && z < 54.5) continue; }
      else if (r < 0.86) { x = rand(-125, 150); z = rand(-125, -100); }
      else { x = rand(-40, 140); z = rand(108, 116); }
      if (ok(x, z)) spots.push(_m(x, 0, z, 0, rand(0, 6.28), 0, rand(0.7, 1.4), rand(0.7, 1.5), rand(0.7, 1.4)));
    }
    // grass is split into 50 m patches; only patches near the player are drawn
    const cells = new Map(), v = new THREE.Vector3();
    for (const m of spots) { v.setFromMatrixPosition(m); const k = Math.floor(v.x / 50) + ',' + Math.floor(v.z / 50); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(m); }
    const patches = [];
    for (const [k, list] of cells) { const gi = new THREE.InstancedMesh(tuft, grassMat, list.length); list.forEach((m, i) => gi.setMatrixAt(i, m)); gi.receiveShadow = true; gi.computeBoundingSphere(); const [cx, cz] = k.split(',').map(Number); patches.push({ gi, x: cx * 50 + 25, z: cz * 50 + 25 }); scene.add(gi); }
    updaters.push((dt, t, cam) => { gu.time.value = t; if (cam) for (const pt of patches) pt.gi.visible = Math.hypot(pt.x - cam.x, pt.z - cam.z) < 115; });
  }

  // ---------- columns, statues and amphorae (drawn together) ----------
  {
    const shaft = new THREE.CylinderGeometry(1, 1, 1, 48, 4, true);
    { const p = shaft.attributes.position, uv = shaft.attributes.uv;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = p.getY(i) + 0.5, a = Math.atan2(z, x);
        const k = (1 - 0.12 * t) * (1 + 0.02 * Math.sin(Math.PI * t)) * (1 - 0.05 * Math.pow(Math.abs(Math.sin(a * 10)), 0.55));
        p.setX(i, x * k); p.setZ(i, z * k); uv.setXY(i, (a / (Math.PI * 2) + 0.5) * 2, t * 3); }
      shaft.computeVertexNormals(); }
    const capital = mergeAny([projUV(lathe([[0.86, 0], [0.95, 0.04], [0.95, 0.09], [0.88, 0.12], [0.92, 0.3], [1.1, 0.55], [1.32, 0.72], [0, 0.72]], 32)), bx(2.9, 0.22, 2.9, 0.03).clone().translate(0, 0.83, 0)]);
    { const p = capital.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.12 && y < 0.72) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.08 * Math.max(0, Math.sin(a * 8)) * Math.sin((y - 0.12) / 0.6 * Math.PI); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } capital.computeVertexNormals(); }
    const base = mergeAny([bx(2.6, 0.3, 2.6, 0.03).clone().translate(0, 0.15, 0), projUV(lathe([[1.25, 0.3], [1.3, 0.42], [1.2, 0.52], [1.05, 0.56], [1.0, 0.66], [1.12, 0.74], [1.04, 0.84], [0, 0.84]], 32))]);
    for (const kind of ['marble', 'granite']) {
      const list = cols[kind]; if (!list.length) continue; const n = list.length;
      const sI = new THREE.InstancedMesh(shaft, M[kind], n), cI = new THREE.InstancedMesh(capital, M.marble, n), bI = new THREE.InstancedMesh(base, M.marble, n);
      list.forEach((c, i) => {
        const capH = 0.94 * c.r, baseH = 0.84 * c.r, sh = c.h - capH - baseH;
        bI.setMatrixAt(i, _m(c.x, c.y0, c.z, 0, 0, 0, c.r, c.r, c.r));
        sI.setMatrixAt(i, _m(c.x, c.y0 + baseH + sh / 2, c.z, 0, 0, 0, c.r, sh, c.r));
        cI.setMatrixAt(i, _m(c.x, c.y0 + baseH + sh, c.z, 0, 0, 0, c.r, c.r, c.r));
      });
      for (const o of [sI, cI, bI]) { o.castShadow = o.receiveShadow = true; scene.add(o); }
    }
    const si = new THREE.InstancedMesh(statueGeometry({ toga: '#fff', tunic: '#fff' }), M.marble, statues.length);
    statues.forEach((s, i) => si.setMatrixAt(i, _m(s.x, s.y, s.z, 0, s.ry, 0, s.s, s.s, s.s))); si.castShadow = si.receiveShadow = true; scene.add(si);
    const ai = new THREE.InstancedMesh(amphoraGeo, M.clay, amphorae.length); amphorae.forEach((m, i) => ai.setMatrixAt(i, m)); ai.castShadow = ai.receiveShadow = true; scene.add(ai);
  }

  // ---------- birds ----------
  const birds = [];
  if (Q !== 'low') {
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -0.55, 0.12, 0, 0, 0, -0.2, 0, 0, 0.25, 0.55, 0.12, 0, 0, 0, -0.2], 3)); bg.computeVertexNormals();
    const bm = new THREE.MeshBasicMaterial({ color: '#2a2520', side: THREE.DoubleSide });
    for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(bg, bm); scene.add(b); birds.push({ b, c: [rand(-60, 160), rand(-80, 80)], r: rand(25, 60), h: rand(28, 45), s: rand(0.15, 0.3) * (RNG() < 0.5 ? -1 : 1), p: rand(0, 6) }); }
  }

  // ---------- crowds ----------
  const ZONES = [[-8, -11, 34, 11], [45, -3, 140, 3], [-100, -3, -38, 3], [20, -55, 50, -44], [-115, 103, -45, 108], [32, 20, 36, 54], [-36, -58, -20, -53], [-60, 100, -40, 108], [-30, 72, 70, 76]];
  const tunicCols = ['#8a6a4a', '#7a4a3a', '#6b5a7a', '#9a7a4a', '#5a6a4a', '#a08060', '#7a5040', '#b0a080', '#6a4a5a', '#8a7060', '#4f6a7a', '#c8bca0'];
  const crowd = [];
  const crowdN = Q === 'low' ? 10 : Q === 'medium' ? 20 : 30;
  for (let i = 0; i < crowdN; i++) {
    const zn = ZONES[i % ZONES.length], female = RNG() < 0.4;
    const st = female ? { dress: true, tunic: pickR(['#9a5a6a', '#6a7aa0', '#b08a5a', '#7a8a6a', '#a07a9a', '#d8c8a8']), long: true } : { tunic: pickR(tunicCols), toga: RNG() < 0.25 ? '#ece4d2' : null, beard: RNG() < 0.35 };
    const p = makePerson(st); p.position.set(rand(zn[0], zn[2]), 0, rand(zn[1], zn[3])); scene.add(p);
    crowd.push({ p, zn, tx: p.position.x, tz: p.position.z, sp: rand(0.9, 1.5), wait: rand(0, 4) });
  }
  updaters.push((dt, t, cam) => {
    for (const c of crowd) {
      if (c.off) continue;
      const far = cam && (Math.abs(c.p.position.x - cam.x) > 110 || Math.abs(c.p.position.z - cam.z) > 110);
      c.p.visible = !far;
      if (c.wait > 0) { c.wait -= dt; if (!far) animatePerson(c.p, 0, dt); continue; }
      const dx = c.tx - c.p.position.x, dz = c.tz - c.p.position.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { c.tx = rand(c.zn[0], c.zn[2]); c.tz = rand(c.zn[1], c.zn[3]); c.wait = rand(1, 6); continue; }
      c.p.position.x += dx / d * c.sp * dt; c.p.position.z += dz / d * c.sp * dt;
      c.p.rotation.y = Math.atan2(dx, dz);
      if (!far) animatePerson(c.p, c.sp, dt);
    }
    for (const b of birds) { b.p += dt * b.s; b.b.position.set(b.c[0] + Math.cos(b.p) * b.r, b.h + Math.sin(b.p * 3) * 1.5, b.c[1] + Math.sin(b.p) * b.r); b.b.rotation.y = -b.p + (b.s > 0 ? 0 : Math.PI); b.b.scale.y = 1 + Math.sin(t * 9 + b.r) * 0.8; }
  });
  person({ helmet: true, armor: true, tunic: '#9e2a20' }, 143.5, -3, -Math.PI / 2); person({ helmet: true, armor: true, tunic: '#9e2a20' }, 143.5, 3, -Math.PI / 2);
  person({ tunic: '#6a5a3a', hood: '#7a6a4a', beard: true }, 283, 12, 0.6);
  person({ tunic: '#2f7a3b' }, -27, 81.2, 1.2);

  // ---------- water level tied to the Class Aqueduct ----------
  function setWater(pct, finished) {
    fountains[0].visible = pct >= 25 || finished;
    poolWater.visible = pct >= 50 || finished;
    if (fountains[1]) fountains[1].visible = pct >= 75 || finished;
    spout.visible = tankWater.visible = pct >= 75 || finished;
  }
  function update(dt, t, cam) {
    M.water.normalMap.offset.set((t * 0.012) % 1, (t * 0.008) % 1);
    ovenFire.material.emissiveIntensity = 2.6 + Math.sin(t * 9) * 0.4 + Math.sin(t * 23) * 0.25;
    forgeLight.intensity = 22 + Math.sin(t * 11) * 4 + Math.sin(t * 27) * 3;
    if (cam) { sun.position.set(cam.x + sunOffset.x, sunOffset.y, cam.z + sunOffset.z); sun.target.position.set(cam.x, 0, cam.z); sun.target.updateMatrixWorld(); }
    for (const u of updaters) u(dt, t, cam);
  }
  function setQuality(q) {
    sun.castShadow = q !== 'low';
    const sz = q === 'high' ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.fog.far = q === 'low' ? 520 : 1100;
    crowd.forEach((c, i) => { if (q === 'low' && i >= 10) { c.p.visible = false; c.off = true; } });
  }
  return { colliders, foot, roads, places, isWater, bounds, update, setFenceOpen, setWater, setQuality, sun, pier: PIER };
}

/* ---------------- collisions ---------------- */
export function collide(world, x, z, r) {
  for (const c of world.colliders) {
    if (c.off) continue;
    if (c.t === 'c') {
      const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > c.r + r || Math.abs(dz) > c.r + r) continue;
      const d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m) { if (d < 1e-4) { x += m; } else { x = c.x + dx / d * m; z = c.z + dz / d * m; } }
    } else if (c.t === 'b') {
      const dx = x - c.x, dz = z - c.z;
      if (Math.abs(dx) > c.hw + c.hd + r + 1 && Math.abs(dz) > c.hw + c.hd + r + 1) continue;
      let lx = c.c * dx - c.s * dz, lz = c.s * dx + c.c * dz;
      const qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hd, Math.min(c.hd, lz));
      const ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
      if (d < r) {
        if (d > 1e-5) { lx = qx + ex / d * r; lz = qz + ez / d * r; }
        else { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) lx = Math.sign(lx || 1) * (c.hw + r); else lz = Math.sign(lz || 1) * (c.hd + r); }
        x = c.x + c.c * lx + c.s * lz; z = c.z - c.s * lx + c.c * lz;
      }
    } else if (c.t === 'e') {
      const dx = x - c.x, dz = z - c.z, u = dx / (c.rx + r), v = dz / (c.rz + r), q = u * u + v * v;
      if (q < 1) { const k = 1 / Math.sqrt(q || 1e-6); x = c.x + dx * k; z = c.z + dz * k; }
    }
  }
  return [x, z];
}
