// Roots of Rome — realistic materials made on the graphics card (no image files needed).
// Each material gets a color map, a normal map (surface relief) and a roughness map.
import * as THREE from 'three';

const LIB = /* glsl */`
varying vec2 vUv;
uniform float W;        // tile size in meters
uniform float SZ;       // texture size in pixels
uniform int MODE;       // 0 color, 1 normal, 2 roughness
float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453123); }
float pn(vec2 p, vec2 per){
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  float a = dot(h2(mod(i, per)), f), b = dot(h2(mod(i + vec2(1, 0), per)), f - vec2(1, 0));
  float c = dot(h2(mod(i + vec2(0, 1), per)), f - vec2(0, 1)), d = dot(h2(mod(i + vec2(1, 1), per)), f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 uv, vec2 base, int oct){ float s = 0.0, a = 0.5; vec2 f = base; for (int i = 0; i < 8; i++){ if (i >= oct) break; s += a * pn(uv * f, f); f *= 2.0; a *= 0.5; } return s; }
float ridge(vec2 uv, vec2 base, int oct){ float s = 0.0, a = 0.5; vec2 f = base; for (int i = 0; i < 6; i++){ if (i >= oct) break; s += a * (1.0 - abs(pn(uv * f, f) * 1.6)); f *= 2.0; a *= 0.5; } return s; }
vec3 vor(vec2 uv, float n){
  vec2 p = uv * n, i = floor(p), f = fract(p); float f1 = 9.0, f2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y), c = mod(i + g, n), o = 0.5 + 0.42 * h2(c), r = g + o - f; float d = dot(r, r);
    if (d < f1){ f2 = f1; f1 = d; id = h1(c * 1.37 + 0.11); } else if (d < f2) f2 = d;
  }
  return vec3(sqrt(f1), sqrt(f2), id);
}
vec3 L(vec3 c){ return pow(c / 255.0, vec3(2.2)); }
`;
const MAIN = /* glsl */`
void main(){
  vec2 uv = vUv;
  float h = H(uv);
  if (MODE == 0){ gl_FragColor = vec4(max(C(uv, h), 0.0), 1.0); }
  else if (MODE == 1){
    float d = 1.0 / SZ;
    float hx = (H(uv + vec2(d, 0.0)) - H(uv - vec2(d, 0.0))) / (2.0 * d * W);
    float hy = (H(uv + vec2(0.0, d)) - H(uv - vec2(0.0, d))) / (2.0 * d * W);
    vec3 n = normalize(vec3(-hx, -hy, 1.0));
    gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
  } else { float r = clamp(R(uv, h), 0.04, 1.0); gl_FragColor = vec4(r, r, r, 1.0); }
}`;

// ---------- the materials (heights are in meters) ----------
const GEN = {
  // squared stone blocks (travertine, tufa)
  ashlar: `uniform vec3 cA, cB; uniform float ROWS, BLK, PITS, ROUGH;
    vec4 blk(vec2 uv){ float r = floor(uv.y * ROWS); float bx = uv.x * BLK + mod(r, 2.0) * 0.5; float b = mod(floor(bx), BLK);
      vec2 f = vec2(fract(bx), fract(uv.y * ROWS)); vec2 sz = vec2(W / BLK, W / ROWS); vec2 e = min(f, 1.0 - f) * sz; return vec4(min(e.x, e.y), h1(vec2(b, r) + 3.1), f); }
    float pits(vec2 uv){ vec3 v = vor(uv, 90.0); return (1.0 - smoothstep(0.08, 0.2, v.x)) * step(0.5, v.z); }
    float H(vec2 uv){ vec4 b = blk(uv); float face = smoothstep(0.003, 0.022, b.x);
      float h = 0.014 * face + face * (0.0025 * fbm(uv, vec2(12.0), 5) + 0.0012 * pn(uv * vec2(6.0, 70.0), vec2(6.0, 70.0)));
      h -= 0.005 * pits(uv) * PITS * face; return h; }
    vec3 C(vec2 uv, float h){ vec4 b = blk(uv); float face = smoothstep(0.003, 0.022, b.x);
      float t = 0.5 + fbm(uv, vec2(3.0), 5); vec3 c = mix(L(cA), L(cB), clamp(t * 0.8 + (b.y - 0.5) * 0.5, 0.0, 1.0));
      c *= 0.9 + 0.12 * pn(uv * vec2(5.0, 64.0), vec2(5.0, 64.0)) + 0.06 * fbm(uv, vec2(40.0), 3);
      c *= mix(1.0, 0.55, pits(uv) * PITS); c *= mix(0.62, 1.0, face);
      float dirt = smoothstep(0.1, 0.5, fbm(uv + 0.3, vec2(2.0), 4)); c *= 1.0 - 0.18 * dirt; return c; }
    float R(vec2 uv, float h){ return ROUGH + 0.08 * fbm(uv, vec2(20.0), 3); }`,
  // polished marble with soft veins
  marble: `uniform vec3 cA, cB;
    float H(vec2 uv){ return 0.0006 * fbm(uv, vec2(8.0), 5); }
    vec3 C(vec2 uv, float h){ float t = fbm(uv, vec2(2.0), 6); float v = abs(sin((uv.x * 2.0 + uv.y * 4.0 + t * 3.0) * 3.14159 * 2.0));
      float vein = 1.0 - smoothstep(0.0, 0.07, v); vec3 c = mix(L(cA), L(cB), 0.25 + 0.35 * (fbm(uv, vec2(4.0), 4) + 0.5));
      return mix(c, L(vec3(150.0, 145.0, 140.0)), vein * 0.35); }
    float R(vec2 uv, float h){ return 0.28 + 0.12 * (fbm(uv, vec2(6.0), 3) + 0.5); }`,
  // speckled granite (column shafts)
  granite: `uniform vec3 cA, cB;
    float H(vec2 uv){ return 0.0004 * fbm(uv, vec2(20.0), 4); }
    vec3 C(vec2 uv, float h){ vec3 v = vor(uv, 120.0); vec3 c = mix(L(cA), L(cB), 0.5 + 0.5 * fbm(uv, vec2(6.0), 4));
      c = mix(c, L(vec3(40.0, 38.0, 40.0)), step(0.82, v.z) * 0.8); c = mix(c, L(vec3(235.0, 225.0, 215.0)), step(0.93, v.z) * 0.5); return c; }
    float R(vec2 uv, float h){ return 0.35 + 0.1 * fbm(uv, vec2(10.0), 3); }`,
  // Roman brick (thin bricks, thick mortar)
  brick: `uniform vec3 cA, cB; uniform float COURSES, PER;
    vec4 bk(vec2 uv){ float r = floor(uv.y * COURSES); float bx = uv.x * PER + mod(r, 2.0) * 0.5; float b = mod(floor(bx), PER);
      vec2 f = vec2(fract(bx), fract(uv.y * COURSES)); float ch = W / COURSES, cw = W / PER;
      float nz = 0.0025 * pn(uv * vec2(40.0, 160.0), vec2(40.0, 160.0));
      float mortarY = f.y * ch - 0.012 + nz; float endX = min(f.x, 1.0 - f.x) * cw - 0.006 + nz;
      return vec4(min(mortarY, endX), h1(vec2(b, r) + 7.7), f); }
    float H(vec2 uv){ vec4 b = bk(uv); float brick = smoothstep(-0.001, 0.004, b.x);
      return brick * (0.01 + 0.0015 * fbm(uv, vec2(24.0), 4)) + (1.0 - brick) * 0.002 * fbm(uv, vec2(60.0), 3); }
    vec3 C(vec2 uv, float h){ vec4 b = bk(uv); float brick = smoothstep(-0.001, 0.004, b.x);
      vec3 bc = mix(L(cA), L(cB), b.y); bc = mix(bc, L(vec3(200.0, 150.0, 90.0)), step(0.86, b.y) * 0.6);
      bc *= 0.85 + 0.25 * (fbm(uv, vec2(30.0), 4) + 0.5);
      vec3 mc = L(vec3(196.0, 186.0, 166.0)) * (0.85 + 0.2 * fbm(uv, vec2(50.0), 3));
      vec3 c = mix(mc, bc, brick); c *= 1.0 - 0.15 * smoothstep(0.1, 0.5, fbm(uv + 0.7, vec2(2.0), 4)); return c; }
    float R(vec2 uv, float h){ return 0.88; }`,
  // stucco / plaster walls
  plaster: `uniform vec3 cA, cB;
    float crack(vec2 uv){ return smoothstep(0.93, 0.985, ridge(uv, vec2(3.0), 4)); }
    float H(vec2 uv){ return 0.0015 * fbm(uv, vec2(10.0), 5) - 0.002 * crack(uv); }
    vec3 C(vec2 uv, float h){ vec3 c = mix(L(cA), L(cB), 0.5 + fbm(uv, vec2(2.0), 5)); c *= 0.92 + 0.12 * fbm(uv, vec2(18.0), 3);
      c *= 1.0 - 0.35 * crack(uv); c *= 1.0 - 0.2 * smoothstep(0.15, 0.5, fbm(uv + 0.2, vec2(3.0), 4)); return c; }
    float R(vec2 uv, float h){ return 0.9; }`,
  // basalt road stones (polygonal paving)
  basalt: `uniform float N;
    float H(vec2 uv){ vec3 v = vor(uv, N); float e = v.y - v.x; float top = smoothstep(0.0, 0.25, e);
      return 0.03 * sqrt(top) + 0.0015 * fbm(uv, vec2(30.0), 4); }
    vec3 C(vec2 uv, float h){ vec3 v = vor(uv, N); float e = v.y - v.x; float stone = smoothstep(0.02, 0.08, e);
      vec3 c = mix(L(vec3(72.0, 74.0, 76.0)), L(vec3(112.0, 108.0, 100.0)), v.z); c *= 0.85 + 0.3 * (fbm(uv, vec2(40.0), 4) + 0.5);
      c = mix(c, c * 1.25 + 0.02, smoothstep(0.2, 0.5, e) * 0.5);
      vec3 gap = L(vec3(70.0, 60.0, 48.0)) * 0.7; return mix(gap, c, stone); }
    float R(vec2 uv, float h){ vec3 v = vor(uv, N); return mix(0.95, 0.5 + 0.15 * v.z, smoothstep(0.02, 0.15, v.y - v.x)); }`,
  // big travertine slabs (Forum plaza)
  slabs: `uniform vec3 cA, cB; uniform float ROWS, BLK;
    vec4 blk(vec2 uv){ float r = floor(uv.y * ROWS); float bx = uv.x * BLK + mod(r, 2.0) * 0.37; float b = mod(floor(bx), BLK);
      vec2 f = vec2(fract(bx), fract(uv.y * ROWS)); vec2 sz = vec2(W / BLK, W / ROWS); vec2 e = min(f, 1.0 - f) * sz; return vec4(min(e.x, e.y), h1(vec2(b, r) + 1.3), f); }
    float H(vec2 uv){ vec4 b = blk(uv); return 0.008 * smoothstep(0.002, 0.012, b.x) + 0.0015 * fbm(uv, vec2(10.0), 5); }
    vec3 C(vec2 uv, float h){ vec4 b = blk(uv); vec3 c = mix(L(cA), L(cB), clamp(0.3 * b.y + 0.5 + fbm(uv, vec2(3.0), 5), 0.0, 1.0));
      c *= 0.85 + 0.25 * fbm(uv, vec2(30.0), 3) + 0.12 * (b.y - 0.5); c *= mix(0.35, 1.0, smoothstep(0.002, 0.014, b.x));
      c *= 1.0 - 0.25 * smoothstep(0.2, 0.6, fbm(uv + 0.4, vec2(4.0), 5)); return c; }
    float R(vec2 uv, float h){ return 0.7 + 0.15 * fbm(uv, vec2(8.0), 3); }`,
  // natural ground: grass, dirt, sand
  ground: `uniform vec3 cA, cB, cC; uniform float PEB, BLADE;
    float H(vec2 uv){ vec3 v = vor(uv, 60.0); float peb = (1.0 - smoothstep(0.1, 0.35, v.x)) * step(1.0 - PEB, v.z);
      return 0.004 * fbm(uv, vec2(8.0), 6) + 0.006 * peb + BLADE * 0.003 * pn(uv * vec2(260.0, 90.0), vec2(260.0, 90.0)); }
    vec3 C(vec2 uv, float h){ float t = 0.5 + fbm(uv, vec2(3.0), 6); vec3 c = mix(L(cA), L(cB), smoothstep(0.2, 0.8, t));
      c = mix(c, L(cC), smoothstep(0.55, 0.8, 0.5 + fbm(uv + 0.37, vec2(2.0), 5)) * 0.8);
      vec3 v = vor(uv, 60.0); float peb = (1.0 - smoothstep(0.1, 0.35, v.x)) * step(1.0 - PEB, v.z);
      c = mix(c, L(vec3(170.0, 160.0, 145.0)) * (0.7 + 0.5 * v.z), peb * 0.8);
      c *= 0.85 + 0.3 * (fbm(uv, vec2(64.0), 3) + 0.5); return c; }
    float R(vec2 uv, float h){ return 0.95; }`,
  // clay roof tiles (tegulae and imbrices)
  roof: `uniform float COLS, ROWS;
    float H(vec2 uv){ float pu = fract(uv.x * COLS), pv = fract(uv.y * ROWS); float d = min(pu, 1.0 - pu);
      float imb = d < 0.2 ? sqrt(max(0.0, 1.0 - pow(d / 0.2, 2.0))) * 0.045 + 0.012 : 0.0;
      float teg = 0.004 + 0.012 * (1.0 - pv) + (d < 0.27 && d >= 0.2 ? 0.006 : 0.0);
      return max(imb, teg) + 0.001 * fbm(uv, vec2(20.0), 4); }
    vec3 C(vec2 uv, float h){ float c0 = floor(uv.x * COLS + 0.5), r0 = floor(uv.y * ROWS); float id = h1(vec2(mod(c0, COLS), r0));
      vec3 c = mix(L(vec3(176.0, 82.0, 52.0)), L(vec3(140.0, 62.0, 40.0)), id); c = mix(c, L(vec3(190.0, 120.0, 80.0)), step(0.85, id) * 0.6);
      c *= 0.75 + 6.0 * h; float grime = smoothstep(0.1, 0.6, fbm(uv, vec2(3.0), 5));
      c = mix(c, L(vec3(90.0, 85.0, 60.0)), grime * 0.35 * (1.0 - smoothstep(0.0, 0.02, h))); return c; }
    float R(vec2 uv, float h){ return 0.75; }`,
  // weathered wooden planks
  wood: `uniform vec3 cA, cB; uniform float PL;
    float H(vec2 uv){ float p = fract(uv.x * PL); float gap = smoothstep(0.0, 0.03, min(p, 1.0 - p));
      return gap * (0.004 + 0.0015 * pn(uv * vec2(80.0, 4.0), vec2(80.0, 4.0))); }
    vec3 C(vec2 uv, float h){ float id = h1(vec2(floor(uv.x * PL), 2.0)); float g = pn(uv * vec2(90.0, 3.0) + id * 10.0, vec2(90.0, 3.0));
      vec3 c = mix(L(cA), L(cB), 0.5 + 0.8 * g + 0.3 * (id - 0.5)); c *= mix(0.4, 1.0, smoothstep(0.0, 0.03, min(fract(uv.x * PL), 1.0 - fract(uv.x * PL)))); return c; }
    float R(vec2 uv, float h){ return 0.85; }`,
  // leafy clumps for trees and hedges
  leaves: `uniform vec3 cA, cB;
    float H(vec2 uv){ vec3 v = vor(uv, 40.0); return 0.02 * (1.0 - smoothstep(0.0, 0.7, v.x)) + 0.004 * fbm(uv, vec2(30.0), 3); }
    vec3 C(vec2 uv, float h){ vec3 v = vor(uv, 40.0); vec3 c = mix(L(cA), L(cB), v.z); c *= 0.45 + 30.0 * h; return c; }
    float R(vec2 uv, float h){ return 0.8; }`,
  // gently rippled water
  water: `float H(vec2 uv){ return 0.03 * fbm(uv, vec2(6.0, 5.0), 6) + 0.01 * fbm(uv + 0.5, vec2(17.0, 15.0), 4); }
    vec3 C(vec2 uv, float h){ return vec3(1.0); }
    float R(vec2 uv, float h){ return 0.05; }`,
  // Trajan's Column spiral frieze
  spiral: `float H(vec2 uv){ float s = fract(uv.y * 2.0 - uv.x * 1.0); float band = smoothstep(0.0, 0.03, s) * smoothstep(1.0, 0.97, s);
      vec3 v = vor(vec2(uv.x * 1.0, fract(uv.y * 2.0 - uv.x)), 22.0); float fig = (1.0 - smoothstep(0.15, 0.45, v.x)) * step(0.3, v.z);
      return 0.02 * band * (0.3 + fig) + 0.001 * fbm(uv, vec2(20.0), 3); }
    vec3 C(vec2 uv, float h){ return L(vec3(226.0, 216.0, 196.0)) * (0.7 + 12.0 * h) * (0.92 + 0.1 * fbm(uv, vec2(6.0), 4)); }
    float R(vec2 uv, float h){ return 0.55; }`,
  // fabric (sails, awnings)
  cloth: `uniform vec3 cA;
    float H(vec2 uv){ return 0.0008 * (sin(uv.x * 900.0) * sin(uv.y * 900.0)) + 0.002 * fbm(uv, vec2(6.0), 3); }
    vec3 C(vec2 uv, float h){ return L(cA) * (0.85 + 0.2 * fbm(uv, vec2(10.0), 4)); }
    float R(vec2 uv, float h){ return 0.95; }`
};

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function makeMaterials(renderer, size = 512) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const prevTarget = renderer.getRenderTarget();
  const vec = c => new THREE.Vector3(c[0], c[1], c[2]);
  function bake(gen, world, uni = {}, { sz = size, maps = ['map', 'normalMap', 'roughnessMap'] } = {}) {
    const uniforms = { W: { value: world }, SZ: { value: sz }, MODE: { value: 0 } };
    for (const [k, v] of Object.entries(uni)) uniforms[k] = { value: Array.isArray(v) ? vec(v) : v };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: LIB + GEN[gen] + MAIN });
    quad.material = mat;
    const out = {};
    maps.forEach(name => {
      const mode = name === 'map' ? 0 : name === 'normalMap' ? 1 : 2;
      const rt = new THREE.WebGLRenderTarget(sz, sz, {
        wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false,
        colorSpace: mode === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace, anisotropy: aniso
      });
      uniforms.MODE.value = mode;
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
      rt.texture.repeat.set(1 / world, 1 / world);
      out[name] = rt.texture;
    });
    mat.dispose();
    return out;
  }
  const std = (maps, o = {}) => new THREE.MeshStandardMaterial(Object.assign({}, maps, { roughness: 1, metalness: 0 }, o));
  const T = {
    trav: bake('ashlar', 2.4, { cA: [210, 196, 168], cB: [178, 160, 128], ROWS: 4, BLK: 2, PITS: 1, ROUGH: 0.82 }),
    tufa: bake('ashlar', 2.4, { cA: [201, 186, 146], cB: [160, 146, 112], ROWS: 4, BLK: 2, PITS: 1.4, ROUGH: 0.92 }),
    marble: bake('marble', 3, { cA: [230, 224, 212], cB: [206, 196, 180] }),
    granite: bake('granite', 1.2, { cA: [130, 126, 124], cB: [168, 150, 144] }),
    brick: bake('brick', 1.2, { cA: [168, 82, 50], cB: [128, 60, 38], COURSES: 20, PER: 4 }),
    plaster: bake('plaster', 4, { cA: [222, 196, 152], cB: [196, 162, 118] }),
    plasterRed: bake('plaster', 4, { cA: [176, 84, 60], cB: [150, 70, 48] }),
    plasterWhite: bake('plaster', 4, { cA: [226, 216, 196], cB: [200, 188, 166] }),
    basalt: bake('basalt', 2.6, { N: 8 }),
    slabs: bake('slabs', 4.5, { cA: [192, 178, 152], cB: [156, 140, 114], ROWS: 4, BLK: 3 }),
    grass: bake('ground', 6, { cA: [92, 112, 52], cB: [128, 136, 66], cC: [150, 128, 84], PEB: 0.04, BLADE: 1 }),
    dirt: bake('ground', 5, { cA: [170, 146, 108], cB: [146, 122, 88], cC: [190, 172, 136], PEB: 0.25, BLADE: 0 }),
    sand: bake('ground', 4, { cA: [218, 196, 150], cB: [200, 176, 130], cC: [228, 210, 170], PEB: 0.05, BLADE: 0 }),
    crops: bake('ground', 3, { cA: [86, 130, 40], cB: [116, 152, 52], cC: [96, 140, 44], PEB: 0.0, BLADE: 1 }),
    roof: bake('roof', 1.8, { COLS: 5, ROWS: 4 }),
    wood: bake('wood', 2, { cA: [128, 92, 60], cB: [92, 64, 42], PL: 10 }),
    leaves: bake('leaves', 1.5, { cA: [52, 74, 34], cB: [86, 110, 50] }),
    leavesDark: bake('leaves', 1.5, { cA: [30, 52, 30], cB: [54, 80, 44] }),
    water: bake('water', 10, {}, { maps: ['normalMap'] }),
    spiral: bake('spiral', 3, {}),
    sail: bake('cloth', 2, { cA: [236, 226, 200] }),
    clothRed: bake('cloth', 2, { cA: [166, 52, 38] }),
    clothBlue: bake('cloth', 2, { cA: [52, 100, 136] }),
    clothOchre: bake('cloth', 2, { cA: [210, 152, 52] })
  };
  renderer.setRenderTarget(prevTarget);
  const water = new THREE.MeshPhysicalMaterial({ color: '#2b6e86', roughness: 0.06, metalness: 0, normalMap: T.water.normalMap, normalScale: new THREE.Vector2(0.6, 0.6),
    clearcoat: 1, clearcoatRoughness: 0.08, clearcoatNormalMap: T.water.normalMap, clearcoatNormalScale: new THREE.Vector2(0.4, 0.4), transparent: true, opacity: 0.93 });
  const M = {
    trav: std(T.trav), tufa: std(T.tufa), marble: std(T.marble), granite: std(T.granite), brick: std(T.brick),
    plaster: std(T.plaster), plasterRed: std(T.plasterRed), plasterWhite: std(T.plasterWhite),
    paving: std(T.basalt), slabs: std(T.slabs), grass: std(T.grass), dirt: std(T.dirt), sand: std(T.sand), crops: std(T.crops),
    roof: std(T.roof), wood: std(T.wood), leaf: std(T.leaves), leafDark: std(T.leavesDark), spiral: std(T.spiral),
    sail: std(T.sail, { side: THREE.DoubleSide }), red: std(T.clothRed, { side: THREE.DoubleSide }), blue: std(T.clothBlue, { side: THREE.DoubleSide }), ochre: std(T.clothOchre, { side: THREE.DoubleSide }),
    water,
    dark: new THREE.MeshStandardMaterial({ color: '#1c130c', roughness: 1 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#8f6b3a', roughness: 0.38, metalness: 0.9 }),
    gilded: new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.3, metalness: 1 }),
    lead: new THREE.MeshStandardMaterial({ color: '#7f868b', roughness: 0.45, metalness: 0.8 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#5b4632', roughness: 1, normalMap: T.wood.normalMap }),
    fire: new THREE.MeshStandardMaterial({ color: '#ffb04a', emissive: '#ff7a1a', emissiveIntensity: 3 }),
    clay: new THREE.MeshStandardMaterial({ color: '#b0643a', roughness: 0.8 }),
    stone: std(T.tufa, { color: '#cfc6b4' })
  };
  return { M, T };
}
