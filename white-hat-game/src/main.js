import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sfx } from './audio.js';
import { CITIZENS, MESSAGES, UPGRADES, RANKS, HATS, TIPS, NEW_THREATS, RARITY, HANDLES, TAUNTS, BOSSES, POWERS } from './content.js';

/* =====================================================================
   Helpers
   ===================================================================== */
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const isTouch = matchMedia('(pointer: coarse)').matches;
const vib = ms => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } };
const fmt = n => Math.round(n).toLocaleString('en-US');

const sfx = new Sfx();

let save = { best: 0, bestWave: 0, runs: 0, kills: 0, spotted: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem('wh_save') || '{}')); } catch (e) { /* fresh save */ }
const persist = () => localStorage.setItem('wh_save', JSON.stringify(save));

/* =====================================================================
   Renderer, scene, post
   ===================================================================== */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
let pixelRatio = Math.min(devicePixelRatio || 1, isTouch ? 1.75 : 2);
renderer.setPixelRatio(pixelRatio);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);
scene.fog = new THREE.FogExp2(0x050814, 0.022);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
const camBase = new THREE.Vector3();
const camLook = new THREE.Vector3(0, 0, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.45, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight(0x7fb4ff, 0x140a22, 0.9));
const dir = new THREE.DirectionalLight(0xffffff, 0.7);
dir.position.set(4, 10, 6);
scene.add(dir);
const hubLight = new THREE.PointLight(0x5ee7ff, 5, 7, 1.8);
hubLight.position.set(0, 0.8, 1.5);
scene.add(hubLight);

const fx = $('fx');
const fctx = fx.getContext('2d');
let W = innerWidth, H = innerHeight;

/* =====================================================================
   Layout: an ellipse that adapts to the screen aspect (portrait-first)
   ===================================================================== */
const layout = { srvRx: 9, srvRz: 7, citRx: 3, citRz: 2.4, el: 1.1, near: 1 };
const SLOTS = 6;
const srvAng = i => -Math.PI / 2 + i * (Math.PI * 2 / SLOTS);
const citAng = i => srvAng(i) + Math.PI / SLOTS;
const ell = (a, rx, rz, y = 0) => new THREE.Vector3(Math.cos(a) * rx, y, Math.sin(a) * rz);

function fitCamera() {
  const a = W / H;
  camera.aspect = a;
  camera.fov = 50;
  const portrait = a < 0.8;
  layout.el = portrait ? 1.08 : a < 1.2 ? 1.0 : 0.92; // elevation in radians
  const d = 21;
  const halfV = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfW = halfV * a;
  const halfD = halfV / Math.sin(layout.el);
  layout.srvRx = clamp(halfW * 0.8, 3.6, 11.5);
  layout.srvRz = clamp(halfD * (portrait ? 0.54 : 0.6), 5.0, 8.2);
  layout.citRx = clamp(layout.srvRx * 0.42, 2.15, 3.6);
  layout.citRz = clamp(layout.srvRz * 0.42, 2.3, 3.0);
  layout.near = portrait ? 0.74 : 0.9; // near side of the ring is pulled in (perspective + TRACE button)
  camBase.set(0, Math.sin(layout.el) * d, Math.cos(layout.el) * d);
  camLook.set(0, 0, portrait ? -0.9 : -0.2);
  camera.position.copy(camBase);
  camera.lookAt(camLook);
  camera.updateProjectionMatrix();
  placeStatic();
}

/* =====================================================================
   Shared materials / geometry
   ===================================================================== */
const COL = {
  phish: 0xff2d55, legit: 0x3fd8ff, worm: 0xff8a1f, ransom: 0xb14dff, ddos: 0xffd21f,
  gold: 0xffcf5a, mint: 0x5affc0, white: 0xffffff,
};
const colorOf = hex => new THREE.Color(hex);
function glowMat(hex, intensity = 2, flat = true) {
  return new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: intensity, roughness: 0.35, metalness: 0.1, flatShading: flat });
}
const GEO = {
  oct: new THREE.OctahedronGeometry(0.36),
  sph: new THREE.IcosahedronGeometry(0.27, 3),
  ring: new THREE.TorusGeometry(0.42, 0.035, 6, 28),
  ico: new THREE.IcosahedronGeometry(0.32, 0),
  box: new THREE.BoxGeometry(0.46, 0.46, 0.46),
  shell: new THREE.IcosahedronGeometry(0.52, 1),
  tet: new THREE.TetrahedronGeometry(0.24),
};
const STAR_GEO = (() => {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.17 : 0.4, a = Math.PI / 2 + i * Math.PI / 5;
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  geo.center();
  return geo;
})();
const MAT = {
  loot: glowMat(0xffcf5a, 2.2),
  lootRing: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffcf5a).multiplyScalar(1.8) }),
  phish: glowMat(COL.phish, 2.4),
  legit: glowMat(COL.legit, 1.0, false),
  legitRing: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fe7ff).multiplyScalar(1.05) }),
  worm: glowMat(COL.worm, 2.4),
  ransom: glowMat(COL.ransom, 2.3),
  shell: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe2b8ff).multiplyScalar(1.6), wireframe: true, transparent: true, opacity: 0.85 }),
  ddos: glowMat(COL.ddos, 2.6),
};

/* =====================================================================
   Particles (single pooled Points draw call)
   ===================================================================== */
class Particles {
  constructor(max) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.base = new Float32Array(max); this.drag = new Float32Array(max); this.grav = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    const mk = (arr, n) => { const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    geo.setAttribute('position', mk(this.pos, 3));
    geo.setAttribute('pcolor', mk(this.col, 3));
    geo.setAttribute('psize', mk(this.size, 1));
    geo.setAttribute('palpha', mk(this.alpha, 1));
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader: `
        attribute vec3 pcolor; attribute float psize; attribute float palpha;
        varying vec3 vC; varying float vA; uniform float uScale;
        void main(){ vC=pcolor; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
          gl_PointSize = psize*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,d); a*=a;
          gl_FragColor=vec4(vC*1.8, a*vA); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  emit(x, y, z, vx, vy, vz, c, size, life, drag = 2, grav = 0) {
    if (this.n >= this.max) return;
    const i = this.n++, i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.col[i3] = c.r; this.col[i3 + 1] = c.g; this.col[i3 + 2] = c.b;
    this.base[i] = size; this.size[i] = size; this.life[i] = life; this.maxLife[i] = life;
    this.alpha[i] = 1; this.drag[i] = drag; this.grav[i] = grav;
  }
  burst(p, c, n = 20, speed = 4, size = 0.35, life = 0.6, grav = 0) {
    for (let k = 0; k < n; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-1, 1)), s = speed * rand(0.35, 1);
      this.emit(p.x, p.y, p.z, Math.sin(ph) * Math.cos(th) * s, Math.cos(ph) * s, Math.sin(ph) * Math.sin(th) * s,
        c, size * rand(0.6, 1.3), life * rand(0.6, 1.2), 3, grav);
    }
  }
  copy(d, s) {
    const d3 = d * 3, s3 = s * 3;
    for (let k = 0; k < 3; k++) { this.pos[d3 + k] = this.pos[s3 + k]; this.vel[d3 + k] = this.vel[s3 + k]; this.col[d3 + k] = this.col[s3 + k]; }
    this.size[d] = this.size[s]; this.alpha[d] = this.alpha[s]; this.life[d] = this.life[s]; this.maxLife[d] = this.maxLife[s];
    this.base[d] = this.base[s]; this.drag[d] = this.drag[s]; this.grav[d] = this.grav[s];
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.copy(i, this.n - 1); this.n--; i--; continue; }
      const i3 = i * 3, dr = Math.exp(-this.drag[i] * dt);
      this.vel[i3] *= dr; this.vel[i3 + 1] = this.vel[i3 + 1] * dr - this.grav[i] * dt; this.vel[i3 + 2] *= dr;
      this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const a = this.life[i] / this.maxLife[i];
      this.alpha[i] = a; this.size[i] = this.base[i] * (0.35 + 0.65 * a);
    }
    this.geo.setDrawRange(0, this.n);
    for (const k of ['position', 'pcolor', 'psize', 'palpha']) this.geo.attributes[k].needsUpdate = true;
  }
}
const parts = new Particles(3000);

/* Shockwave rings and beams (small pools) */
const rings = [];
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false; m.userData = { t: 0, life: 0.35, max: 2 };
  scene.add(m); rings.push(m);
}
function ring(p, hex, max = 1.8, life = 0.35) {
  const r = rings.find(x => !x.visible) || rings[0];
  r.visible = true; r.position.copy(p); r.quaternion.copy(camera.quaternion);
  r.material.color.set(hex).multiplyScalar(2); r.userData = { t: 0, life, max };
}
const beams = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.visible = false; m.userData = { t: 0, life: 0.4, w: 0.1 };
  scene.add(m); beams.push(m);
}
const _up = new THREE.Vector3(0, 1, 0);
function beam(a, b, hex, w = 0.12, life = 0.45) {
  const m = beams.find(x => !x.visible) || beams[0];
  const d = new THREE.Vector3().subVectors(b, a);
  m.visible = true;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.clone().normalize());
  m.scale.set(w, d.length(), w);
  m.material.color.set(hex).multiplyScalar(2.5);
  m.userData = { t: 0, life, w };
}

/* =====================================================================
   World: ground, skyline, stars, hub (the white hat), houses, servers
   ===================================================================== */
const groundMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPulse: { value: -10 }, uPulseAmp: { value: 0 }, uDanger: { value: 0 }, uColor: { value: new THREE.Color(0x2f7dff) } },
  vertexShader: `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
    uniform float uTime, uPulse, uPulseAmp, uDanger; uniform vec3 uColor; varying vec3 vP;
    float grid(vec2 p, float s){ vec2 q=p*s; vec2 g=abs(fract(q-0.5)-0.5)/fwidth(q); return 1.0-min(min(g.x,g.y),1.0); }
    void main(){
      vec2 p=vP.xz; float r=length(p);
      float fade=smoothstep(26.0,3.0,r);
      float g1=grid(p,0.75)*0.16, g2=grid(p,3.0)*0.03;
      float sweep=smoothstep(0.0,1.0,sin(r*0.9-uTime*1.4)*0.5+0.5)*0.25;
      vec3 c=uColor*(g1*(0.6+sweep)+g2)*fade;
      c+=uColor*0.05*smoothstep(5.0,0.0,r);
      float pr=abs(r-uPulse); c+=vec3(1.0,0.82,0.4)*smoothstep(0.9,0.0,pr)*uPulseAmp*2.0;
      c+=vec3(1.0,0.82,0.4)*smoothstep(uPulse,0.0,r)*uPulseAmp*0.08;
      float pulse=0.6+0.4*sin(uTime*6.0);
      c=mix(c, vec3(length(c)*1.4,c.g*0.2,c.b*0.3)*1.2*pulse+vec3(0.05,0.0,0.01), uDanger);
      gl_FragColor=vec4(c,1.0);
    }`,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// distant skyline (instanced)
{
  const N = 170;
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x0d1838, roughness: 0.8, metalness: 0.3, emissive: 0x05081a });
  const sky = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const winPos = [], winCol = [];
  const cA = colorOf(0x5ee7ff), cB = colorOf(0xb388ff), cC = colorOf(0xff3d5e);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 30);
    const h = rand(1.5, 9) * (r > 22 ? 1.4 : 1);
    p.set(Math.cos(a) * r * 1.15, 0, Math.sin(a) * r);
    s.set(rand(0.8, 2.2), h, rand(0.8, 2.2));
    q.setFromAxisAngle(_up, Math.random() * Math.PI);
    m.compose(p, q, s); sky.setMatrixAt(i, m);
    const wins = (h * 1.5) | 0;
    for (let k = 0; k < wins; k++) {
      if (Math.random() < 0.55) continue;
      winPos.push(p.x + rand(-0.4, 0.4), rand(0.3, h), p.z + rand(-0.4, 0.4));
      const c = Math.random() < 0.7 ? cA : Math.random() < 0.7 ? cB : cC;
      winCol.push(c.r, c.g, c.b);
    }
  }
  scene.add(sky);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(winPos, 3));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(winCol, 3));
  scene.add(new THREE.Points(wg, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
}
// stars
{
  const N = 700, pos = [];
  for (let i = 0; i < N; i++) {
    const th = Math.random() * Math.PI * 2, ph = rand(0.05, 1.2), r = 80;
    pos.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.6 + 8, Math.sin(th) * Math.sin(ph) * r);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, color: 0x9fbfff, transparent: true, opacity: 0.7, fog: false }));
  scene.add(stars);
}

// ---------- Hub & hat ----------
const hub = new THREE.Group();
scene.add(hub);
{
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.35, 6), new THREE.MeshStandardMaterial({ color: 0x0f1a36, roughness: 0.5, metalness: 0.6 }));
  ped.position.y = 0.17; hub.add(ped);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(ped.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(COL.legit).multiplyScalar(2) }));
  edge.position.copy(ped.position); hub.add(edge);
}
const hatPivot = new THREE.Group();
hatPivot.position.y = 1.9;
hub.add(hatPivot);
const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fdcff, emissiveIntensity: 0.12, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide });
{
  const pts = [[0, 0], [1.05, 0], [1.14, 0.06], [1.06, 0.11], [0.64, 0.13], [0.6, 0.17], [0.56, 0.74], [0.47, 0.83], [0.0, 0.85]].map(([x, y]) => new THREE.Vector2(x, y));
  const hat = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), hatMat);
  hat.rotation.x = 0.18;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.62, 0.13, 48, 1, true), glowMat(COL.legit, 2.6, false));
  band.position.y = 0.24; hat.add(band);
  hat.scale.setScalar(0.75);
  hatPivot.add(hat);
}
const orbitA = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.015, 6, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.gold).multiplyScalar(1.1) }));
const orbitB = orbitA.clone(); orbitB.scale.setScalar(1.12);
hatPivot.add(orbitA, orbitB);
function applyHat() {
  let h = HATS[0];
  for (const x of HATS) if (save.bestWave >= x.wave) h = x;
  hatMat.color.set(h.color); hatMat.emissive.set(h.emissive);
  return h;
}

// ---------- Fresnel shield material ----------
function shieldMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x5ee7ff) }, uO: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vY=position.y; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uO, uTime; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.2); float s=0.6+0.4*sin(vY*30.0-uTime*5.0); gl_FragColor=vec4(uColor*(f*1.6+0.05)*s*uO,1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

// ---------- Houses ----------
const houses = CITIZENS.map((c, i) => {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.68, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0x0f1a36, roughness: 0.5, metalness: 0.6 }));
  base.position.y = 0.1;
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(base.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(COL.legit).multiplyScalar(1.4) }));
  edge.position.y = 0.1;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b3d6e, emissive: 0x000000, roughness: 0.6, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.62), bodyMat);
  body.position.y = 0.45;
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3d4f8e, roughness: 0.5, metalness: 0.2, flatShading: true });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 4), roofMat);
  roof.rotation.y = Math.PI / 4; roof.position.y = 0.91;
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xffb347, emissiveIntensity: 2.2 });
  const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), winMat); w1.position.set(-0.14, 0.52, 0.312);
  const w2 = w1.clone(); w2.position.x = 0.14;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.22), winMat); door.position.set(0, 0.31, 0.312);
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 3), shieldMat());
  shield.position.y = 0.5; shield.visible = false;
  grp.add(base, edge, body, roof, w1, w2, door, shield);
  scene.add(grp);
  return { ...c, i, grp, bodyMat, winMat, shield, shielded: false, flash: 0, shake: 0, hurt: 0, pos: new THREE.Vector3(), target: new THREE.Vector3() };
});

// ---------- Black hat servers ----------
const srvMat = new THREE.MeshStandardMaterial({ color: 0x1c0614, roughness: 0.45, metalness: 0.7 });
const servers = Array.from({ length: SLOTS }, (_, i) => {
  const grp = new THREE.Group();
  const towerGeo = new THREE.BoxGeometry(0.8, 2.3, 0.8);
  const tower = new THREE.Mesh(towerGeo, srvMat); tower.position.y = 1.15;
  const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(COL.phish).multiplyScalar(2) });
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(towerGeo), edgeMat); edge.position.y = 1.15;
  const slitMat = glowMat(COL.phish, 3);
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.02), slitMat);
    s.position.set(0, 0.5 + k * 0.38, 0.41); grp.add(s);
  }
  const eyeMat = glowMat(COL.phish, 3.2);
  const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), eyeMat); eye.position.y = 2.8;
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.phish).multiplyScalar(2) }));
  ringM.position.y = 2.8; ringM.rotation.x = Math.PI / 2;
  const pips = new THREE.Group(); pips.position.y = 3.45;
  grp.add(tower, edge, eye, ringM, pips);
  grp.visible = false;
  scene.add(grp);
  return { i, grp, eye, ringM, pips, edgeMat, slitMat, eyeMat, active: false, hp: 0, maxHp: 0, timer: 0, rise: 0, dead: false, deadT: 0, pos: new THREE.Vector3(), mouth: new THREE.Vector3(), hitFlash: 0 };
});
// the villain's black hat, perched on the boss tower
const bossHat = (() => {
  const pts = [[0, 0], [1.05, 0], [1.14, 0.06], [1.06, 0.11], [0.64, 0.13], [0.6, 0.17], [0.56, 0.74], [0.47, 0.83], [0.0, 0.85]].map(([x, y]) => new THREE.Vector2(x, y));
  const hat = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ color: 0x08080e, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide }));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.62, 0.13, 32, 1, true), glowMat(COL.phish, 3, false));
  band.position.y = 0.24; hat.add(band);
  hat.scale.setScalar(0.62); hat.position.y = 3.25; hat.rotation.z = -0.2;
  return hat;
})();
const PIP_GEO = new THREE.OctahedronGeometry(0.11), PIP_MAT = glowMat(COL.phish, 3);
function setPips(s) {
  while (s.pips.children.length) s.pips.remove(s.pips.children[0]);
  for (let k = 0; k < s.hp; k++) {
    const m = new THREE.Mesh(PIP_GEO, PIP_MAT);
    m.position.x = (k - (s.hp - 1) / 2) * 0.3; s.pips.add(m);
  }
}

// ---------- Friendly relays (sources of legit traffic) ----------
const relays = Array.from({ length: SLOTS }, (_, i) => {
  const grp = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a2a50, metalness: 0.6, roughness: 0.4 });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 6), metal); pad.position.y = 0.05;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 1.2, 6), metal);
  pole.position.y = 0.65;
  const orb = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), glowMat(COL.mint, 1.1)); orb.position.y = 1.35; orb.rotation.x = Math.PI;
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 4, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.mint).multiplyScalar(0.9) }));
  r.position.y = 0.12; r.rotation.x = Math.PI / 2;
  grp.add(pad, pole, orb, r);
  scene.add(grp);
  return { i, grp, orb, r, pos: new THREE.Vector3(), mouth: new THREE.Vector3() };
});

function placeStatic() {
  const hs = W / H < 0.8 ? 1.2 : 1.1;
  houses.forEach(h => {
    h.grp.scale.setScalar(hs);
    h.pos.copy(ell(citAng(h.i), layout.citRx, layout.citRz));
    h.grp.position.copy(h.pos);
    h.target.copy(h.pos).setY(0.65 * hs);
  });
  servers.forEach(s => {
    s.pos.copy(ell(srvAng(s.i), layout.srvRx, layout.srvRz));
    if (s.pos.z > 0) s.pos.z *= layout.near;
    if (s.boss) { const k = W / H < 0.8 ? 0.68 : 0.85; s.pos.x *= k; s.pos.z *= k; } // giant boss sits closer so it fits under the HUD
    s.grp.position.x = s.pos.x; s.grp.position.z = s.pos.z;
    s.mouth.copy(s.pos).setY(2.8 * (s.k || 1));
  });
  const rr = 1.06;
  relays.forEach(r => {
    r.pos.copy(ell(citAng(r.i), layout.srvRx * rr, layout.srvRz * rr));
    if (r.pos.z > 0) r.pos.z *= layout.near;
    r.grp.position.copy(r.pos);
    r.mouth.copy(r.pos).setY(1.35);
  });
}

/* =====================================================================
   Game state
   ===================================================================== */
const g = {
  mode: 'menu', // menu | play | card | clearing | dying | upgrade | paused | over
  wave: 1, score: 0, integrity: 100, maxIntegrity: 100,
  combo: 0, comboT: 0, bestCombo: 0, meter: 0, meterReadyFired: false,
  packets: [], drones: [], timers: [], clock: 0, simTime: 0,
  timeScale: 1, hitStop: 0, slowmo: 0, shake: 0,
  legitTimer: 0, cardTimer: 0, surgeTimer: 0, waveDamage: 0, forceType: null,
  pulse: -10, pulseAmp: 0,
  debris: [], bubbles: [], overdrive: 0, powers: { slow: 0, chain: 0, blade: 0 }, lootTimer: 9, tauntTimer: 6, boss: null, bossT: 0,
  mods: null, picks: {},
  stats: null,
  heal(n) { g.integrity = Math.min(g.maxIntegrity, g.integrity + n); },
  shieldAll() { houses.forEach(h => setShield(h, true)); },
  addDrone() { addDrone(); },
};
const freshMods = () => ({ radius: 1, meter: 1, speed: 1, score: 1, honeypot: 0, firewall: false, comboTime: 3, comboCap: 4, allowlist: false, noArmor: false, intel: false, empHeal: 0, empKeep: 0 });
g.mods = freshMods();

function later(sec, fn) { g.timers.push({ at: g.clock + sec, fn }); }
function setShield(h, on) {
  h.shielded = on; h.shield.visible = true; h.shieldTarget = on ? 1 : 0;
}

/* =====================================================================
   Packets
   ===================================================================== */
const _b = new THREE.Vector3();
function bez(p, t, out) {
  const u = 1 - t;
  return out.set(
    u * u * p.p0.x + 2 * u * t * p.p1.x + t * t * p.p2.x,
    u * u * p.p0.y + 2 * u * t * p.p1.y + t * t * p.p2.y,
    u * u * p.p0.z + 2 * u * t * p.p1.z + t * t * p.p2.z);
}
function setPath(p, from, to) {
  p.p0 = from.clone(); p.p2 = to.clone();
  const dist = from.distanceTo(to);
  p.p1 = from.clone().lerp(to, 0.5); p.p1.y += 2.2 + dist * 0.22;
  return dist;
}
const THREAT_INFO = {
  phish: { dmg: 12, pts: 100, meter: 1.0, durMul: 1.0, size: 0.36, word: 'PHISHED' },
  worm: { dmg: 10, pts: 90, meter: 0.8, durMul: 1.1, size: 0.34, word: 'INFECTED' },
  wormlet: { dmg: 6, pts: 60, meter: 0.5, durMul: 1.0, size: 0.24, word: 'INFECTED' },
  ransom: { dmg: 20, pts: 200, meter: 1.7, durMul: 1.3, size: 0.45, word: 'FILES LOCKED' },
  spoof: { dmg: 14, pts: 150, meter: 1.5, durMul: 1.0, size: 0.32, word: 'SPOOFED' },
  ddos: { dmg: 4, pts: 40, meter: 0.4, durMul: 0.72, size: 0.24, word: 'FLOODED' },
  legit: { dmg: 0, pts: 10, meter: 0, durMul: 1.0, size: 0.32 },
  loot: { dmg: 0, pts: 50, meter: 0, durMul: 1.45, size: 0.42 },
};
const PCOL = { phish: colorOf(COL.phish), worm: colorOf(COL.worm), wormlet: colorOf(COL.worm), ransom: colorOf(COL.ransom), spoof: colorOf(COL.phish), ddos: colorOf(COL.ddos), legit: colorOf(COL.legit), loot: colorOf(COL.gold) };
const WHITE = colorOf(0xffffff), GOLD = colorOf(COL.gold), MINT = colorOf(COL.mint);

function makeLegitLook() {
  const o = new THREE.Group();
  o.add(new THREE.Mesh(GEO.sph, MAT.legit));
  const r = new THREE.Mesh(GEO.ring, MAT.legitRing); r.rotation.x = Math.PI / 2.4; o.add(r);
  return o;
}
function makePacketObj(type) {
  const o = new THREE.Group();
  if (type === 'legit') o.add(makeLegitLook());
  else if (type === 'phish') o.add(new THREE.Mesh(GEO.oct, MAT.phish));
  else if (type === 'worm' || type === 'wormlet') {
    const m = new THREE.Mesh(GEO.ico, MAT.worm); o.add(m);
    if (type === 'worm') { const tail = new THREE.Mesh(GEO.ico, MAT.worm); tail.scale.setScalar(0.6); tail.position.set(0.32, -0.1, 0); m.add(tail); }
    if (type === 'wormlet') o.scale.setScalar(0.7);
  } else if (type === 'ransom') {
    o.add(new THREE.Mesh(GEO.box, MAT.ransom));
    const shell = new THREE.Mesh(GEO.shell, MAT.shell); shell.name = 'shell'; o.add(shell);
  } else if (type === 'spoof') {
    const good = makeLegitLook(); good.name = 'good';
    const evil = new THREE.Mesh(GEO.oct, MAT.phish); evil.name = 'evil'; evil.visible = false;
    o.add(good, evil);
  } else if (type === 'ddos') o.add(new THREE.Mesh(GEO.tet, MAT.ddos));
  else if (type === 'loot') {
    const star = new THREE.Mesh(STAR_GEO, MAT.loot); o.add(star);
    const halo = new THREE.Mesh(GEO.ring, MAT.lootRing); halo.scale.setScalar(1.25); o.add(halo);
  }
  return o;
}

function spawnPacket(type, from, citizenIdx, opts = {}) {
  const info = THREAT_INFO[type];
  const p = { type, info, t: 0, alive: true, swipe: -1, emitAcc: 0, armor: type === 'ransom' && !g.mods.noArmor, revealed: false, flick: rand(0.5, 1.5), spin: new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), src: opts.src ?? -1, pos: new THREE.Vector3() };
  const target = houses[citizenIdx];
  p.target = citizenIdx;
  const dist = setPath(p, from, target.target);
  const w = g.mode === 'menu' ? 2 : g.wave;
  const baseDur = Math.max(2.5, 5.7 - 0.24 * (w - 1)) * (dist / 8);
  p.dur = clamp(baseDur, 1.8, 9) * info.durMul / (isThreat({ type }) ? g.mods.speed : 1);
  if (opts.dur) p.dur = opts.dur;
  p.obj = makePacketObj(type);
  p.obj.position.copy(from); p.obj.scale.multiplyScalar(0.01);
  p.baseScale = type === 'wormlet' ? 0.7 : 1;
  if (type === 'ransom' && !p.armor) p.obj.getObjectByName('shell').visible = false;
  if (type === 'spoof' && g.mods.intel) reveal(p, true);
  scene.add(p.obj);
  g.packets.push(p);
  return p;
}
function reveal(p, quiet = false) {
  if (p.revealed) return;
  p.revealed = true;
  p.obj.getObjectByName('good').visible = false;
  p.obj.getObjectByName('evil').visible = true;
  if (!quiet) { parts.burst(p.pos, PCOL.spoof, 10, 2.5, 0.3, 0.4); }
}
function removePacket(p) {
  p.alive = false;
  scene.remove(p.obj);
}
function isThreat(p) { return p.type !== 'legit' && p.type !== 'loot'; }

function pickTarget(avoid = -1) {
  let i = (Math.random() * SLOTS) | 0;
  if (i === avoid) i = (i + 1 + ((Math.random() * (SLOTS - 1)) | 0)) % SLOTS;
  return i;
}
function threatType() {
  if (g.forceType) { const t = g.forceType; g.forceType = null; return t; }
  const w = g.wave;
  const table = [['phish', 10], ['worm', w >= 2 ? 4 + w * 0.3 : 0], ['ransom', w >= 3 ? 2.5 + w * 0.3 : 0], ['spoof', w >= 4 ? 3 + w * 0.3 : 0], ['ddos', w >= 5 ? 2 + w * 0.2 : 0]];
  let sum = 0; for (const [, v] of table) sum += v;
  let r = Math.random() * sum;
  for (const [k, v] of table) { r -= v; if (r <= 0) return k; }
  return 'phish';
}
function serverFire(s) {
  const type = threatType();
  const from = s.mouth.clone();
  s.hitFlash = 0.4;
  parts.burst(from, PCOL.phish, 6, 2, 0.25, 0.3);
  if (type === 'ddos') {
    const tgt = pickTarget();
    const n = 4 + Math.min(4, (g.wave / 3) | 0);
    for (let k = 0; k < n; k++) later(k * 0.12, () => {
      if (g.mode !== 'play' && g.mode !== 'card') return;
      const off = new THREE.Vector3(rand(-0.4, 0.4), rand(-0.3, 0.3), rand(-0.4, 0.4));
      spawnPacket('ddos', from.clone().add(off), tgt, { src: s.i });
    });
  } else {
    spawnPacket(type, from, pickTarget(), { src: s.i });
  }
}

/* =====================================================================
   Hit logic: swipe segments vs projected packets (screen space)
   ===================================================================== */
const _v = new THREE.Vector3();
function project(v) {
  _v.copy(v).project(camera);
  return { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H, z: _v.z };
}
function screenRadius(p) {
  const d = camera.position.distanceTo(p.pos);
  return (p.info.size * p.baseScale) * (H / 2) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d);
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  const cx = ax + dx * t - px, cy = ay + dy * t - py;
  return Math.sqrt(cx * cx + cy * cy);
}
function testSegment(sw, ax, ay, bx, by) {
  const base = (isTouch ? 26 : 18) * g.mods.radius * (g.overdrive > 0 ? 1.4 : 1) * (g.powers.blade > 0 ? 2.2 : 1);
  for (const p of g.packets) {
    if (!p.alive || p.swipe === sw.id || p.t < 0.03) continue;
    const s = project(p.pos);
    if (s.z > 1) continue;
    const r = base + screenRadius(p);
    if (segDist(s.x, s.y, ax, ay, bx, by) < r) {
      p.swipe = sw.id;
      hitPacket(p, sw);
    }
  }
}

function comboMult() {
  return 1 + Math.min(Math.floor(g.combo / 4) * 0.5, g.mods.comboCap - 1);
}
function breakCombo() {
  if (g.overdrive > 0) { g.overdrive = 0; floatText(W / 2, H * 0.24, 'OVERDRIVE LOST', '#ff8aa0', 18, true); }
  if (g.combo >= 8) floatText(W / 2, H * 0.2, `COMBO LOST ${g.combo}`, '#ff8aa0', 16, true);
  g.combo = 0; g.comboT = 0;
}
function addMeter(x) {
  if (g.mode === 'menu') return;
  const before = g.meter;
  g.meter = clamp(g.meter + x, 0, 1);
  if (before < 1 && g.meter >= 1) { sfx.ready(); vib(25); }
}

const LEGIT_OOPS = ["OOPS: Grandma's cat pic", 'OOPS: a birthday wish', "OOPS: Mom's soup recipe", 'OOPS: a real 2FA code', 'OOPS: pizza tracking', 'OOPS: a dog meme', 'OOPS: rent receipt', 'OOPS: a love letter'];

function hitPacket(p, sw) {
  if (p.type === 'loot') { grabLoot(p); return; }
  if (p.type === 'legit') {
    removePacket(p);
    const dmg = g.mods.allowlist ? 3 : 6;
    damage(dmg, null);
    if (!g.mods.allowlist) breakCombo();
    g.stats.legitHit++;
    parts.burst(p.pos, PCOL.legit, 16, 3, 0.3, 0.5);
    const s = project(p.pos);
    floatText(s.x, s.y - 20, pick(LEGIT_OOPS), '#7fe7ff', 14);
    sfx.bonk(); vib(30);
    if (sw) sw.bad = 0.25;
    if (Math.random() < 0.5) taunt(null, 'laugh');
    return;
  }
  if (p.armor) {
    p.armor = false;
    const sh = p.obj.getObjectByName('shell'); if (sh) sh.visible = false;
    parts.burst(p.pos, colorOf(0xe2b8ff), 22, 4, 0.3, 0.5);
    ring(p.pos, COL.ransom, 1.4, 0.3);
    const s = project(p.pos); floatText(s.x, s.y - 24, 'CRACKED', '#d7a6ff', 15);
    sfx.crack(); vib(12);
    p.swipe = sw ? sw.id : -1;
    return;
  }
  killPacket(p, sw, 'slice');
}

function killPacket(p, sw, how = 'slice', depth = 0) {
  if (!p.alive) return;
  removePacket(p);
  const pos = p.pos.clone();
  let bonus = 1;
  let label = null;
  if (p.type === 'spoof' && !p.revealed) { bonus = 2; label = 'SPOOF CAUGHT x2'; g.stats.spoofEarly++; }
  if (how === 'slice' || how === 'demo') spawnDebris(p, sw);
  if (g.mode === 'menu') {
    parts.burst(pos, PCOL[p.type], 18, 4, 0.35, 0.5);
    ring(pos, COL.white, 1.2, 0.3);
    return;
  }
  if (how === 'slice' && p.t > 0.86) {
    bonus *= 1.5; label = 'CLUTCH SAVE!'; g.stats.clutches++;
    g.hitStop = Math.max(g.hitStop, 0.06); sfx.clutch();
    emote(houses[p.target], pick(['😮‍💨', '🙏', '😅']));
  }
  g.combo++;
  g.bestCombo = Math.max(g.bestCombo, g.combo);
  g.comboT = g.mods.comboTime;
  if (g.combo === 20 || (g.combo > 20 && (g.combo - 20) % 25 === 0)) startOverdrive();
  const mult = comboMult() * (g.overdrive > 0 ? 2 : 1);
  const pts = p.info.pts * mult * bonus * g.mods.score;
  g.score += pts;
  g.stats.kills++;
  addMeter(p.info.meter * bonus * g.mods.meter * (1 + Math.min(g.combo, 30) * 0.02) / meterNeed());
  // visuals
  const c = PCOL[p.type];
  parts.burst(pos, c, 22, 5, 0.38, 0.55);
  parts.burst(pos, WHITE, 8, 7, 0.22, 0.25);
  ring(pos, p.type === 'ddos' ? COL.ddos : COL.white, p.type === 'ransom' ? 2.4 : 1.6, 0.32);
  const s = project(pos);
  floatText(s.x, s.y - 18, label ? `${label} +${fmt(pts)}` : `+${fmt(pts)}`, label ? '#ff8aa0' : mult > 1 ? '#ffcf5a' : '#ffffff', label ? 16 : 14);
  sfx.kill(g.combo);
  vib(8);
  // worm splits into two smaller pieces heading to two homes
  if (p.type === 'worm') {
    const a = pickTarget(p.target), b = pickTarget(a);
    for (const tgt of [a, b]) {
      const np = spawnPacket('wormlet', pos, tgt, {});
      np.pos.copy(pos);
      np.swipe = sw ? sw.id : -1; // can't be cut in the same swipe frame it was born... mostly
      np.t = 0.04;
    }
  }
  if (sw) {
    sw.kills++;
    const n = sw.kills;
    if (n >= 2) {
      const words = { 2: 'DOUBLE', 3: 'TRIPLE', 4: 'QUAD' };
      const w = words[n] || `PURGE x${n}`;
      const extra = 40 * n * g.mods.score;
      g.score += extra;
      floatText(s.x, s.y - 46, `${w}! +${fmt(extra)}`, '#5affc0', 18 + Math.min(n, 6) * 2, true);
      if (n >= 3) { g.hitStop = 0.07; g.shake = Math.max(g.shake, 0.12); }
      g.stats.bestSwipe = Math.max(g.stats.bestSwipe, n);
    }
  }
  // honeypot detonation
  if (how !== 'honey' && depth === 0 && Math.random() < g.mods.honeypot) {
    ring(pos, COL.gold, 4, 0.45);
    parts.burst(pos, GOLD, 40, 8, 0.4, 0.7);
    floatText(s.x, s.y - 70, 'HONEYPOT!', '#ffcf5a', 18, true);
    for (const q of g.packets) if (q.alive && isThreat(q) && q.pos.distanceTo(pos) < 2.4) killPacket(q, null, 'honey', 1);
  }
  // chain zap power: arc to the 2 nearest threats
  if (g.powers.chain > 0 && depth === 0) {
    const near = g.packets.filter(q => q.alive && isThreat(q) && q.pos.distanceTo(pos) < 4.5)
      .sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos)).slice(0, 2);
    near.forEach((q, k) => later(0.05 + k * 0.05, () => {
      if (!q.alive) return;
      zapLine(pos, q.pos);
      sfx.chain();
      q.armor = false;
      killPacket(q, null, 'chain', 1);
    }));
  }
}

/* ---------- slice debris: the packet splits in two along the swipe ---------- */
const _right = new THREE.Vector3(), _camUp = new THREE.Vector3();
function spawnDebris(p, sw) {
  if (g.debris.length > 40) return;
  _right.setFromMatrixColumn(camera.matrixWorld, 0);
  _camUp.setFromMatrixColumn(camera.matrixWorld, 1);
  let dx = 1, dy = 0;
  if (sw && (sw.dx || sw.dy)) { const l = Math.hypot(sw.dx, sw.dy); dx = sw.dx / l; dy = sw.dy / l; }
  else { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }
  // perpendicular to the cut, in world space
  const perp = new THREE.Vector3().addScaledVector(_right, -dy).addScaledVector(_camUp, -dx).normalize();
  for (const sign of [1, -1]) {
    const o = p.obj.clone();
    o.scale.setScalar(p.baseScale * 0.8);
    o.position.copy(p.pos).addScaledVector(perp, sign * 0.08);
    scene.add(o);
    g.debris.push({ o, v: perp.clone().multiplyScalar(sign * rand(2.6, 3.6)).add(new THREE.Vector3(0, rand(1, 2.2), 0)), spin: rand(-12, 12), t: 0, life: 0.5, s0: p.baseScale * 0.8 });
  }
}
function updateDebris(rdt) {
  for (let i = g.debris.length - 1; i >= 0; i--) {
    const d = g.debris[i];
    d.t += rdt;
    if (d.t >= d.life) { scene.remove(d.o); g.debris.splice(i, 1); continue; }
    d.v.y -= 9 * rdt;
    d.o.position.addScaledVector(d.v, rdt);
    d.o.rotation.z += d.spin * rdt; d.o.rotation.x += d.spin * 0.5 * rdt;
    d.o.scale.setScalar(d.s0 * (1 - d.t / d.life));
  }
}
function zapLine(a, b) {
  // jagged lightning made of particles
  const n = 14;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const x = lerp(a.x, b.x, t) + (k % n ? rand(-0.25, 0.25) : 0), y = lerp(a.y, b.y, t) + (k % n ? rand(-0.25, 0.25) : 0), z = lerp(a.z, b.z, t) + (k % n ? rand(-0.25, 0.25) : 0);
    parts.emit(x, y, z, 0, 0, 0, MINT, 0.32, 0.3, 1);
    parts.emit(x, y, z, 0, 0, 0, WHITE, 0.14, 0.25, 1);
  }
}

/* ---------- OVERDRIVE ---------- */
function startOverdrive() {
  const fresh = g.overdrive <= 0;
  g.overdrive = Math.max(g.overdrive, 0) + 8;
  g.stats.overdrives++;
  sfx.overdrive(); vib([20, 30, 20, 30, 60]);
  g.shake = Math.max(g.shake, 0.3);
  ring(hatPivot.position, COL.gold, 5, 0.5);
  parts.burst(hatPivot.position, GOLD, 60, 9, 0.4, 0.8);
  banner(`<div class="b1 rainbow">${fresh ? 'OVERDRIVE!' : 'OVERDRIVE +8s'}</div><div class="b2">x2 score · bigger blade · don't get hit</div>`, 1400);
}

/* ---------- Power-ups (gold stars) ---------- */
function grabLoot(p) {
  removePacket(p);
  g.stats.loot++;
  const keys = Object.keys(POWERS).filter(k => !(k === 'charge' && g.meter >= 1));
  const k = pick(keys), pw = POWERS[k];
  if (pw.time) g.powers[k] = Math.max(g.powers[k], 0) + pw.time;
  if (k === 'shield') g.shieldAll();
  if (k === 'charge') addMeter(0.5);
  g.score += 50 * g.mods.score;
  sfx.loot(); vib([15, 20, 15]);
  parts.burst(p.pos, GOLD, 50, 7, 0.4, 0.8);
  ring(p.pos, COL.gold, 3, 0.45);
  const s = project(p.pos);
  floatText(s.x, s.y - 30, `${pw.icon} ${pw.name}!`, pw.color, 22, true);
}

/* ---------- Trash talk + citizen reactions ---------- */
function taunt(srv, kind, text) {
  if (g.mode === 'menu') return;
  if (!srv) {
    const alive = servers.filter(s => s.active && !s.dead);
    if (!alive.length) return;
    srv = pick(alive);
  }
  if (g.bubbles.some(b => b.srv === srv && b.t < b.life * 0.7)) return;
  g.bubbles = g.bubbles.filter(b => b.srv !== srv);
  g.bubbles.push({ srv, text: text || pick(TAUNTS[kind]), handle: srv.handle, t: 0, life: kind === 'die' ? 2.6 : 2.3 });
  if (g.bubbles.length > 3) g.bubbles.shift();
  sfx.taunt();
}
function emote(h, e) {
  if (!h || g.mode === 'menu') return;
  const s = project(h.target);
  floatText(s.x + rand(-8, 8), s.y - 52, e, '#fff', 26);
}

function meterNeed() { return 8 + g.wave * 0.9; }

function damage(n, house, type) {
  if (g.mode === 'menu') return;
  g.integrity -= n;
  g.waveDamage += n;
  g.stats.damage += n;
  g.shake = Math.max(g.shake, Math.min(0.5, 0.12 + n / 50));
  if (house) { house.flash = 1; house.shake = 0.4; house.hurt = Math.min(1, house.hurt + n / 40); }
  if (g.integrity <= 0 && g.mode !== 'dying') die();
}

function landPacket(p) {
  removePacket(p);
  const h = houses[p.target];
  const s = project(h.target);
  if (g.mode === 'menu') return;
  if (p.type === 'loot') { floatText(s.x, s.y - 30, 'star missed', '#ffcf5a', 12); return; }
  if (p.type === 'legit') {
    g.score += 10 * g.mods.score; g.stats.delivered++;
    parts.burst(h.target, PCOL.legit, 8, 1.6, 0.25, 0.5);
    if (Math.random() < 0.25) emote(h, pick(['❤️', '😂', '🥰', '👍', '🍕', '🐱']));
    else floatText(s.x, s.y - 30, '✓', '#7fe7ff', 14);
    return;
  }
  if (h.shielded) {
    setShield(h, false);
    parts.burst(h.target, colorOf(0x5ee7ff), 30, 5, 0.35, 0.6);
    ring(h.target, COL.legit, 2.2, 0.4);
    floatText(s.x, s.y - 40, 'SHIELD BLOCKED', '#7fe7ff', 15);
    emote(h, '😎');
    sfx.shieldBlock();
    return;
  }
  const dmg = Math.round(p.info.dmg * (1 + 0.05 * (g.wave - 1)));
  damage(dmg, h, p.type);
  breakCombo();
  g.stats.landed++;
  parts.burst(h.target, PCOL[p.type], 34, 5, 0.4, 0.7, 3);
  ring(h.target, COL.phish, 2.4, 0.45);
  floatText(s.x, s.y - 40, `${h.name.split(' ').pop()}: ${p.info.word}! -${dmg}`, '#ff5d7a', 15, true);
  emote(h, pick(['😱', '😭', '💸', '🤬', '😵']));
  const src = servers[p.src];
  if (src && src.active && !src.dead && Math.random() < 0.6) taunt(src, 'land');
  sfx.damage(); vib(45);
}

/* =====================================================================
   Drones (upgrade)
   ===================================================================== */
const droneMat = glowMat(COL.mint, 2.4);
function addDrone() {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), droneMat));
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.mint).multiplyScalar(2) }));
  r.rotation.x = Math.PI / 2; m.add(r);
  scene.add(m);
  g.drones.push({ m, timer: 1 + g.drones.length * 0.9, a: g.drones.length * 2.1 });
}
function updateDrones(dt, rdt) {
  g.drones.forEach((d, k) => {
    d.a += rdt * 1.2;
    d.m.position.set(Math.cos(d.a) * 1.6, 2.6 + Math.sin(d.a * 2 + k) * 0.25, Math.sin(d.a) * 1.6);
    d.m.rotation.y += rdt * 3;
    if (g.mode !== 'play') return;
    d.timer -= dt;
    if (d.timer <= 0) {
      let best = null;
      for (const p of g.packets) if (p.alive && isThreat(p) && p.t > 0.15 && (!best || p.t > best.t)) best = p;
      if (best) {
        beam(d.m.position, best.pos, COL.mint, 0.05, 0.2);
        sfx.zap();
        if (best.armor) hitPacket(best, null); else killPacket(best, null, 'drone');
        d.timer = 3.0;
      } else d.timer = 0.4;
    }
  });
}

/* =====================================================================
   TRACE: EMP + counter-hack beam
   ===================================================================== */
function trace() {
  if (g.mode !== 'play' || g.meter < 1) return;
  g.meter = g.mods.empKeep;
  g.stats.traces++;
  sfx.emp(); vib([20, 40, 60]);
  g.pulse = 0; g.pulseAmp = 1;
  g.slowmo = 0.5;
  g.shake = 0.45;
  ring(hatPivot.position, COL.gold, 6, 0.6);
  parts.burst(hatPivot.position, GOLD, 70, 10, 0.45, 0.9);
  if (g.mods.empHeal) { g.heal(g.mods.empHeal); floatText(W / 2, H * 0.3, `+${g.mods.empHeal} INTEGRITY`, '#5affc0', 16); }
  // wipe threats as the ring passes them
  let n = 0;
  for (const p of g.packets) {
    if (!p.alive || !isThreat(p)) continue;
    const r = Math.hypot(p.pos.x, p.pos.z);
    n++;
    later(r / 18, () => { if (p.alive) { p.armor = false; killPacket(p, null, 'emp', 1); } });
  }
  if (n >= 3) floatText(W / 2, H * 0.36, `EMP PURGE x${n}`, '#ffcf5a', 24, true);
  // pick the server: lowest hp first (finish what you started)
  const alive = servers.filter(s => s.active && !s.dead);
  if (!alive.length) return;
  alive.sort((a, b) => a.hp - b.hp);
  const s = alive[0];
  later(0.35, () => {
    const from = hatPivot.getWorldPosition(new THREE.Vector3());
    beam(from, s.mouth, COL.gold, 0.22, 0.6);
    beam(from, s.mouth, COL.white, 0.07, 0.5);
    s.hp--;
    s.hitFlash = 1;
    parts.burst(s.mouth, GOLD, 50, 7, 0.45, 0.8);
    ring(s.mouth, COL.gold, 3, 0.5);
    g.shake = 0.5;
    if (s.hp <= 0) destroyServer(s);
    else {
      setPips(s); sfx.crack(); taunt(s, 'hurt');
      const sc = project(s.mouth); floatText(sc.x, sc.y - 30, s.boss ? `BOSS HIT · ${s.hp} LEFT` : 'TRACED', '#ffcf5a', 18, true);
      if (s.boss && s.hp === 1) { banner(`<div class="b1" style="color:#ff3d5e">${g.boss.name} IS ENRAGED</div>`, 1300); sfx.boss(); }
    }
    updateServersHud();
  });
}
function destroyServer(s) {
  s.dead = true; s.deadT = 0; setPips(s);
  sfx.serverDown(); vib([40, 30, 80]);
  g.stats.servers++;
  const pts = (s.boss ? 3000 : 750) * g.wave * g.mods.score;
  g.score += pts;
  const sc = project(s.mouth);
  floatText(sc.x, sc.y - 30, `${s.boss ? 'BOSS DEFEATED' : 'SERVER DOWN'} +${fmt(pts)}`, '#ffcf5a', s.boss ? 26 : 20, true);
  taunt(s, 'die');
  if (s.boss) {
    g.stats.bosses++;
    g.shake = 0.9; g.slowmo = 1.2;
    for (let k = 0; k < 10; k++) later(k * 0.1, () => { parts.burst(s.mouth.clone().add(new THREE.Vector3(rand(-1.2, 1.2), rand(-3, 1), rand(-1.2, 1.2))), k % 2 ? PCOL.phish : GOLD, 50, 9, 0.6, 1.1, 2); ring(s.mouth, k % 2 ? COL.phish : COL.gold, 3 + k * 0.5, 0.6); });
  }
  for (let k = 0; k < 4; k++) later(k * 0.12, () => parts.burst(s.mouth.clone().add(new THREE.Vector3(rand(-.6, .6), rand(-1.5, .3), rand(-.6, .6))), k % 2 ? PCOL.phish : GOLD, 40, 7, 0.5, 0.9, 2));
  if (servers.every(x => !x.active || x.dead)) later(0.5, waveClear);
}

/* =====================================================================
   Waves
   ===================================================================== */
function serverCount(w) { return Math.min(5, 1 + Math.floor(w / 2)); }
function serverHp(w) { return 1 + Math.floor((w - 1) / 7); }

function resetWorld() {
  for (const p of g.packets) scene.remove(p.obj);
  g.debris.forEach(d => scene.remove(d.o)); g.debris = [];
  g.bubbles = [];
  g.packets = [];
  g.timers = [];
}

function startWave(w) {
  g.wave = w;
  g.mode = 'play';
  resetWorld();
  g.waveDamage = 0;
  g.meterReadyFired = false;
  const bossWave = w % 5 === 0;
  const n = bossWave ? 1 : serverCount(w), hp = bossWave ? 3 + Math.floor(w / 10) : serverHp(w);
  const start = bossWave ? 0 : (Math.random() * SLOTS) | 0;
  const chosen = new Set();
  for (let k = 0; k < n; k++) chosen.add((start + Math.round(k * SLOTS / n)) % SLOTS);
  if (bossHat.parent) bossHat.parent.remove(bossHat);
  g.boss = bossWave ? BOSSES[Math.min(BOSSES.length - 1, w / 5 - 1)] : null;
  const handles = [...HANDLES].sort(() => Math.random() - 0.5);
  servers.forEach(s => {
    s.active = chosen.has(s.i); s.dead = false; s.grp.visible = s.active; s.rise = 0;
    s.grp.rotation.set(0, 0, 0);
    s.hp = s.maxHp = hp; s.timer = 1.6 + rand(0, 1.2);
    s.boss = bossWave && s.active;
    s.k = s.boss ? 1.65 : 1;
    s.grp.scale.setScalar(s.k);
    s.handle = s.boss ? g.boss.handle : handles[s.i % handles.length];
    if (s.boss) s.grp.add(bossHat);
    setPips(s);
  });
  placeStatic();
  g.bubbles = [];
  g.bossT = 7;
  g.lootTimer = rand(7, 11);
  g.tauntTimer = rand(6, 10);
  later(1.6, () => { if (!g.boss) taunt(null, 'start'); });
  g.legitTimer = 1.2;
  g.cardTimer = w === 1 ? 11 : rand(10, 17);
  g.surgeTimer = rand(16, 24);
  if (g.mods.firewall) g.shieldAll();
  if (g.boss) {
    const t = NEW_THREATS[w];
    if (t) g.forceType = { 5: 'ddos' }[w] || null;
    sfx.boss(); vib([60, 40, 60]);
    banner(`<div class="b1" style="color:${g.boss.color}">⚠ BOSS: ${g.boss.name} ⚠</div><div class="b2">${g.boss.intro}${t ? `<br><b style="color:${t.color}">NEW: ${t.name}</b> ${t.text}` : ''}<br>${hp} TRACE hits to take it down</div>`, 4200);
    later(4.6, () => taunt(servers.find(s2 => s2.boss), 'start'));
  } else if (NEW_THREATS[w]) {
    const t = NEW_THREATS[w];
    g.forceType = { 2: 'worm', 3: 'ransom', 4: 'spoof', 5: 'ddos' }[w];
    banner(`<div class="b1" style="color:${t.color}">NEW: ${t.name}</div><div class="b2">${t.text}</div>`, 3600);
  } else {
    banner(`<div class="b1" style="color:#5ee7ff">WAVE ${w}</div><div class="b2">${n} black hat server${n > 1 ? 's' : ''} online${hp > 1 ? `, ${hp} traces each` : ''}</div>`, 2200);
  }
  updateServersHud();
  $('waveLabel').textContent = `WAVE ${w}`;
}

function waveClear() {
  if (g.mode !== 'play' && g.mode !== 'card') return;
  if (g.mode === 'card') closeCard(true);
  g.mode = 'clearing';
  sfx.waveClear(); vib([30, 50, 30]);
  let i = 0;
  for (const p of g.packets) {
    if (!p.alive) continue;
    if (isThreat(p)) later(0.05 * i++, () => { if (p.alive) { parts.burst(p.pos, GOLD, 16, 4, 0.3, 0.5); removePacket(p); g.score += 25; } });
  }
  const perfect = g.waveDamage === 0;
  const bonus = (500 * g.wave + (perfect ? 1000 * g.wave : 0)) * g.mods.score;
  g.score += bonus;
  g.heal(8);
  banner(`<div class="b1" style="color:#5affc0">WAVE ${g.wave} CLEARED</div><div class="b2">${perfect ? '⭐ PERFECT DEFENSE ⭐<br>' : ''}+${fmt(bonus)} bonus · city patched +8</div>`, 1900);
  later(2.0, showUpgrades);
}

/* =====================================================================
   Scam triage cards
   ===================================================================== */
let card = null;
let msgBag = [];
function nextMessage() {
  if (!msgBag.length) {
    const scams = MESSAGES.filter(m => m.scam).sort(() => Math.random() - 0.5);
    const legit = MESSAGES.filter(m => !m.scam).sort(() => Math.random() - 0.5);
    // ~60/40 split, interleaved randomly
    msgBag = [...scams.slice(0, 12), ...legit.slice(0, 8)].sort(() => Math.random() - 0.5);
  }
  return msgBag.pop();
}
function openCard() {
  const msg = nextMessage();
  const h = houses[(Math.random() * SLOTS) | 0];
  const time = Math.max(5.5, 9.5 - 0.35 * g.wave);
  card = { msg, h, time, left: time, answered: false };
  g.mode = 'card';
  $('cardFor').textContent = `📨 INCOMING FOR ${h.name.toUpperCase()} ${h.emoji}`;
  $('cardFrom').textContent = msg.from;
  $('cardText').textContent = msg.text;
  $('cardVerdict').className = 'verdict hidden';
  $('cardActions').classList.remove('hidden');
  document.querySelector('#card .hint').classList.remove('hidden');
  const el = $('card');
  el.style.transform = ''; el.style.opacity = '';
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  $('cardWrap').classList.remove('hidden');
  sfx.card(); vib(15);
}
function answerCard(block) {
  if (!card || card.answered) return;
  const c = card;
  c.answered = true;
  c.closeAt = performance.now() + 900; // short lock so a frantic tap doesn't skip the lesson
  const { msg, h } = c;
  const timeout = block === null;
  const correct = !timeout && block === msg.scam;
  g.stats.cards++;
  const v = $('cardVerdict');
  const first = h.name.split(' ').pop();
  if (correct) {
    g.stats.cardsRight++;
    save.spotted++;
    const pts = Math.round(300 * Math.sqrt(g.wave) * g.mods.score);
    g.score += pts;
    addMeter(0.35);
    g.heal(4);
    setShield(h, true);
    sfx.correct(); vib(20);
    v.innerHTML = `<b>${msg.scam ? '🚫 SCAM BLOCKED' : '✅ SAFE DELIVERY'} · +${fmt(pts)}</b>${msg.why}<br><small style="opacity:.7">${first} is grateful: their home gets a shield.</small>`;
    v.className = 'verdict good';
  } else {
    const dmg = msg.scam ? 15 : 6;
    damage(dmg, h);
    sfx.wrong(); vib(50);
    const head = timeout ? '⌛ TOO SLOW' : msg.scam ? `💸 ${first.toUpperCase()} GOT SCAMMED` : `📵 ${first.toUpperCase()} MISSED A REAL MESSAGE`;
    v.innerHTML = `<b>${head} · -${dmg}</b>${msg.scam ? 'It was a scam. ' : 'It was legit. '}${msg.why}`;
    v.className = 'verdict bad';
  }
  v.innerHTML += '<div style="text-align:center;opacity:.55;font-size:11px;margin-top:8px;letter-spacing:.15em">TAP TO CONTINUE</div>';
  $('cardActions').classList.add('hidden');
  document.querySelector('#card .hint').classList.add('hidden');
  const el = $('card');
  el.style.transform = ''; el.style.opacity = '';
}
function closeCard(force = false) {
  if (!card) return;
  if (!force && (!card.answered || performance.now() < card.closeAt)) return;
  card = null;
  $('cardWrap').classList.add('hidden');
  if (g.mode === 'card') g.mode = g.integrity <= 0 ? 'dying' : 'play';
  g.cardTimer = rand(20, 30);
}
// card swipe
{
  const el = $('card');
  let sx = null, dx = 0;
  el.addEventListener('pointerdown', e => { if (!card || card.answered) return; if (e.target.closest('button')) return; sx = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (sx === null) return;
    dx = e.clientX - sx;
    el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    el.style.boxShadow = dx < -30 ? '0 0 50px rgba(255,61,94,.6)' : dx > 30 ? '0 0 50px rgba(90,255,192,.6)' : '';
  });
  const end = () => {
    if (sx === null) return;
    sx = null; el.style.boxShadow = '';
    if (Math.abs(dx) > 80) answerCard(dx < 0); else el.style.transform = '';
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  $('btnScam').addEventListener('click', e => { e.stopPropagation(); answerCard(true); });
  $('btnSafe').addEventListener('click', e => { e.stopPropagation(); answerCard(false); });
  $('cardWrap').addEventListener('click', () => { if (card && card.answered) closeCard(); });
}

/* =====================================================================
   Upgrades
   ===================================================================== */
function showUpgrades() {
  g.mode = 'upgrade';
  const pool = UPGRADES.filter(u => (g.picks[u.id] || 0) < u.max && (!u.when || u.when(g)) && (!u.minWave || g.wave + 1 >= u.minWave));
  const weight = { common: 1, rare: 0.65, epic: 0.38 };
  const options = [];
  if (g.wave % 5 === 0) { const ep = pool.filter(u => u.rarity === 'epic'); if (ep.length) options.push(pick(ep)); }
  if (g.integrity < g.maxIntegrity * 0.45) { const p = pool.find(u => u.id === 'patch'); if (p) options.push(p); }
  while (options.length < 3 && options.length < pool.length) {
    const avail = pool.filter(u => !options.includes(u));
    let sum = avail.reduce((a, u) => a + weight[u.rarity], 0), r = Math.random() * sum;
    for (const u of avail) { r -= weight[u.rarity]; if (r <= 0) { options.push(u); break; } }
  }
  $('upTitle').textContent = g.wave % 5 === 0 ? `BOSS DOWN! WAVE ${g.wave} CLEARED` : `WAVE ${g.wave} CLEARED`;
  const wrap = $('upCards'); wrap.innerHTML = '';
  options.forEach((u, k) => {
    const b = document.createElement('button');
    b.className = 'up';
    b.style.setProperty('--c', RARITY[u.rarity]);
    b.style.animationDelay = `${k * 0.07}s`;
    const lvl = g.picks[u.id] || 0;
    b.innerHTML = `<span class="ic">${u.icon}</span><span><b>${u.name}</b><small>${u.desc}</small><span class="lvl">${u.rarity.toUpperCase()}${u.max > 1 && u.max < 99 ? ` · LV ${lvl + 1}/${u.max}` : ''}</span></span>`;
    b.addEventListener('click', () => {
      g.picks[u.id] = lvl + 1;
      u.apply(g);
      sfx.pick(); vib(15);
      $('upgrades').classList.add('hidden');
      startWave(g.wave + 1);
    }, { once: true });
    wrap.appendChild(b);
  });
  $('upgrades').classList.remove('hidden');
}

/* =====================================================================
   Run lifecycle
   ===================================================================== */
function newRun() {
  sfx.unlock();
  resetWorld();
  g.drones.forEach(d => scene.remove(d.m)); g.drones = [];
  g.mods = freshMods(); g.picks = {};
  g.score = 0; g.integrity = g.maxIntegrity = 100; g.combo = 0; g.comboT = 0; g.bestCombo = 0; g.meter = 0;
  g.stats = { kills: 0, landed: 0, legitHit: 0, delivered: 0, cards: 0, cardsRight: 0, servers: 0, traces: 0, damage: 0, spoofEarly: 0, bestSwipe: 0, overdrives: 0, clutches: 0, loot: 0, bosses: 0 };
  g.overdrive = 0; g.powers = { slow: 0, chain: 0, blade: 0 }; g.bubbles = [];
  g.debris.forEach(d => scene.remove(d.o)); g.debris = [];
  houses.forEach(h => { h.hurt = 0; setShield(h, false); });
  ['menu', 'over', 'upgrades', 'pause'].forEach(id => $(id).classList.add('hidden'));
  $('hud').classList.remove('hidden');
  $('best').textContent = `BEST ${fmt(save.best)}`;
  applyHat();
  startWave(1);
}
function die() {
  g.mode = 'dying';
  if (card) closeCard(true);
  g.integrity = 0;
  sfx.gameOver(); vib([80, 60, 120]);
  banner(`<div class="b1" style="color:#ff3d5e">CITY COMPROMISED</div>`, 1800);
  later(2.0, gameOver);
}
function rankFor(w) { let r = RANKS[0]; for (const x of RANKS) if (w >= x.wave) r = x; return r; }
function gameOver() {
  g.mode = 'over';
  const reached = g.wave;
  const isBest = g.score > save.best;
  const hatFor = w => { let h = HATS[0]; for (const x of HATS) if (w >= x.wave) h = x; return h; };
  const prevHat = hatFor(save.bestWave);
  save.runs++; save.kills += g.stats.kills;
  save.best = Math.max(save.best, Math.round(g.score));
  save.bestWave = Math.max(save.bestWave, reached);
  persist();
  const newHat = applyHat();
  const rank = rankFor(reached);
  $('overRank').textContent = `RANK: ${rank.title.toUpperCase()} · WAVE ${reached}`;
  $('overScore').textContent = fmt(g.score);
  $('overBest').innerHTML = isBest ? '<span style="color:#ffcf5a">★ NEW PERSONAL BEST ★</span>' : `Best ${fmt(save.best)} · ${fmt(save.best - g.score)} short`;
  const st = g.stats;
  const acc = st.kills + st.landed ? Math.round(100 * st.kills / (st.kills + st.landed)) : 0;
  $('overStats').innerHTML = [
    ['Threats stopped', fmt(st.kills)], ['Interception', acc + '%'],
    ['Scams triaged', `${st.cardsRight}/${st.cards}`], ['Best combo', g.bestCombo],
    ['Servers downed', st.servers], ['Bosses beaten', st.bosses],
    ['Overdrives', st.overdrives], ['Clutch saves', st.clutches],
  ].map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join('');
  const nextRank = RANKS.find(x => x.wave > reached);
  const nextHat = HATS.find(x => x.wave > save.bestWave);
  let next = '';
  if (newHat !== prevHat) next += `🎩 UNLOCKED: ${newHat.name} hat!<br>`;
  if (nextRank) next += `Reach wave ${nextRank.wave} to become <b>${nextRank.title}</b>`;
  if (nextHat) next += `<br><small style="opacity:.8">Wave ${nextHat.wave} unlocks the ${nextHat.name} hat</small>`;
  $('overNext').innerHTML = next;
  $('overTip').textContent = pick(TIPS);
  $('hud').classList.add('hidden');
  $('over').classList.remove('hidden');
}
function toMenu() {
  g.mode = 'menu';
  resetWorld();
  g.drones.forEach(d => scene.remove(d.m)); g.drones = [];
  g.integrity = g.maxIntegrity = 100; g.wave = 2;
  ['over', 'upgrades', 'pause'].forEach(id => $(id).classList.add('hidden'));
  $('hud').classList.add('hidden');
  $('menu').classList.remove('hidden');
  const h = applyHat();
  $('menuStats').innerHTML = save.runs
    ? `BEST ${fmt(save.best)} · FURTHEST WAVE ${save.bestWave} · ${rankFor(Math.max(1, save.bestWave)).title.toUpperCase()}<br>${fmt(save.kills)} threats stopped · ${fmt(save.spotted)} scams spotted · hat: ${h.name}`
    : 'Tip: one long swipe through several threats = multi-kill bonus.';
  if (bossHat.parent) bossHat.parent.remove(bossHat);
  g.boss = null; g.overdrive = 0; g.powers = { slow: 0, chain: 0, blade: 0 };
  servers.forEach((s, k) => { s.active = k % 2 === 0; s.dead = false; s.boss = false; s.k = 1; s.grp.scale.setScalar(1); s.grp.visible = s.active; s.rise = 1; s.hp = 1; s.timer = rand(0.5, 2); setPips(s); s.grp.rotation.set(0, 0, 0); });
  placeStatic();
  houses.forEach(h2 => { h2.hurt = 0; setShield(h2, false); });
}
function pause() {
  if (g.mode !== 'play') return;
  g.mode = 'paused';
  $('pauseMods').innerHTML = Object.entries(g.picks).map(([id, n]) => { const u = UPGRADES.find(x => x.id === id); return `<span>${u.icon} ${u.name}${n > 1 ? ' x' + n : ''}</span>`; }).join('') || '<span>No patches yet</span>';
  $('pause').classList.remove('hidden');
}
function resume() { if (g.mode !== 'paused') return; $('pause').classList.add('hidden'); g.mode = 'play'; }

/* =====================================================================
   UI: banner, floating text, HUD
   ===================================================================== */
let bannerT = null;
function banner(html, ms) {
  const b = $('banner');
  b.innerHTML = html; b.classList.add('on');
  clearTimeout(bannerT);
  bannerT = setTimeout(() => b.classList.remove('on'), ms);
}
const floats = [];
function floatText(x, y, text, color, size = 14, bold = false) {
  floats.push({ x, y, text, color, size, bold, t: 0, life: bold ? 1.1 : 0.8 });
  if (floats.length > 40) floats.shift();
}
function updateServersHud() {
  const b = servers.find(s => s.boss);
  if (b) {
    $('servers').innerHTML = `<span class="bossname" style="color:${g.boss.color}">${g.boss.name}</span>` + Array.from({ length: b.maxHp }, (_, k) => `<i class="${k >= b.hp ? 'down' : ''}"></i>`).join('');
    return;
  }
  $('servers').innerHTML = servers.filter(s => s.active).map(s => `<i class="${s.dead ? 'down' : ''}" title="hp ${s.hp}"></i>`).join('');
}
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHud() {
  if ($('hud').classList.contains('hidden')) return;
  const pw = Object.entries(g.powers).filter(([, v]) => v > 0).map(([k, v]) => `<span style="--c:${POWERS[k].color}">${POWERS[k].icon} ${POWERS[k].name} ${v.toFixed(1)}</span>`).join('');
  if (hudCache.pw !== pw) { hudCache.pw = pw; $('powers').innerHTML = pw; }
  setText('score', fmt(g.score));
  const pct = clamp(g.integrity / g.maxIntegrity, 0, 1);
  const f = $('intFill');
  const wv = (pct * 100).toFixed(1) + '%';
  if (hudCache.int !== wv) { hudCache.int = wv; f.style.width = wv; $('intGhost').style.width = wv; f.classList.toggle('low', pct < 0.3); }
  setText('intLabel', `CITY INTEGRITY ${Math.max(0, Math.ceil(g.integrity))}/${g.maxIntegrity}`);
  const off = (276.5 * (1 - g.meter)).toFixed(1);
  if (hudCache.meter !== off) { hudCache.meter = off; $('traceRing').style.strokeDashoffset = off; }
  const ready = g.meter >= 1 && g.mode === 'play';
  if (hudCache.ready !== ready) { hudCache.ready = ready; $('traceBtn').classList.toggle('ready', ready); $('traceText').textContent = ready ? 'TRACE!' : 'TRACE'; }
  const c = $('combo');
  const on = g.combo >= 3;
  c.classList.toggle('on', on);
  c.classList.toggle('od', g.overdrive > 0);
  if (on) {
    const od = g.overdrive > 0;
    const sub = od ? `OVERDRIVE ${g.overdrive.toFixed(1)}s` : g.combo < 20 ? `COMBO ${g.combo} · OVERDRIVE AT 20` : `COMBO ${g.combo}`;
    const html = `x${(comboMult() * (od ? 2 : 1)).toFixed(1)} <small>${sub}</small><div class="cbar"><i style="width:${(100 * g.comboT / g.mods.comboTime).toFixed(0)}%"></i></div>`;
    if (hudCache.combo !== html) { hudCache.combo = html; c.innerHTML = html; }
  }
}

/* =====================================================================
   Input
   ===================================================================== */
const swipes = new Map();
const trail = [];
let swipeSeq = 0, lastSwipeSfx = 0;
canvas.addEventListener('pointerdown', e => {
  sfx.unlock();
  if (g.mode !== 'play') return;
  const sw = { id: ++swipeSeq, x: e.clientX, y: e.clientY, kills: 0, bad: 0, pid: e.pointerId };
  swipes.set(e.pointerId, sw);
  trail.push({ x: e.clientX, y: e.clientY, t: performance.now(), pid: e.pointerId, sid: sw.id });
  testSegment(sw, e.clientX, e.clientY, e.clientX, e.clientY);
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
canvas.addEventListener('pointermove', e => {
  const sw = swipes.get(e.pointerId);
  if (!sw || g.mode !== 'play') return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const x = ev.clientX, y = ev.clientY;
    testSegment(sw, sw.x, sw.y, x, y);
    const dist = Math.hypot(x - sw.x, y - sw.y);
    if (dist > 2) { sw.dx = x - sw.x; sw.dy = y - sw.y; }
    const now = performance.now();
    if (dist > 22 && now - lastSwipeSfx > 140) { sfx.swipe(); lastSwipeSfx = now; }
    sw.x = x; sw.y = y;
    trail.push({ x, y, t: now, pid: e.pointerId, sid: sw.id, bad: sw.bad > 0 });
  }
});
const endSwipe = e => { swipes.delete(e.pointerId); };
canvas.addEventListener('pointerup', endSwipe);
canvas.addEventListener('pointercancel', endSwipe);
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.target === canvas) e.preventDefault(); }, { passive: false });

$('traceBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sfx.unlock(); trace(); });
$('playBtn').addEventListener('click', newRun);
$('againBtn').addEventListener('click', newRun);
$('menuBtn').addEventListener('click', toMenu);
$('pauseBtn').addEventListener('click', () => { sfx.unlock(); pause(); });
$('resumeBtn').addEventListener('click', resume);
$('quitBtn').addEventListener('click', () => { $('pause').classList.add('hidden'); g.mode = 'dying'; g.integrity = 0; gameOver(); });
const muteBtn = $('muteBtn');
muteBtn.textContent = sfx.muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => { sfx.unlock(); sfx.setMuted(!sfx.muted); muteBtn.textContent = sfx.muted ? '🔇' : '🔊'; });
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (g.mode === 'play') trace(); else if (g.mode === 'card' && card?.answered) closeCard(); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (g.mode === 'play') pause(); else if (g.mode === 'paused') resume(); }
  if (g.mode === 'card' && card && !card.answered) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyB') answerCard(true);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') answerCard(false);
  } else if (g.mode === 'card' && card?.answered && (e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'ArrowLeft')) closeCard();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* =====================================================================
   Simulation
   ===================================================================== */
function bossAttack(s) {
  const kind = pick(g.boss.patterns);
  taunt(s, 'idle', g.boss.lines[kind]);
  s.hitFlash = 1;
  ring(s.mouth, COL.phish, 3.5, 0.5);
  const from = () => s.mouth.clone().add(new THREE.Vector3(rand(-0.5, 0.5), rand(-0.3, 0.3), rand(-0.5, 0.5)));
  const ok = () => g.mode === 'play' && !s.dead;
  if (kind === 'volley') houses.forEach((h, k) => later(k * 0.08, () => { if (ok()) spawnPacket('phish', from(), h.i, { src: s.i }); }));
  if (kind === 'rain') { const n = 9 + Math.min(6, g.wave / 3 | 0); for (let k = 0; k < n; k++) later(k * 0.09, () => { if (ok()) spawnPacket('ddos', from(), pickTarget(), { src: s.i }); }); }
  if (kind === 'spoofs') for (let k = 0; k < 4; k++) later(k * 0.2, () => { if (ok()) spawnPacket('spoof', from(), pickTarget(), { src: s.i }); });
  if (kind === 'ransom') for (let k = 0; k < 3; k++) later(k * 0.3, () => { if (ok()) spawnPacket('ransom', from(), pickTarget(), { src: s.i }); });
}

function sim(dt, rdt) {
  g.simTime += dt;
  // spawning
  if (g.mode === 'play' || g.mode === 'menu') {
    const active = servers.filter(s => s.active && !s.dead && s.rise > 0.9);
    const total = servers.filter(s => s.active).length || 1;
    const desperation = g.mode === 'menu' ? 1 : Math.sqrt(Math.max(1, active.length) / total); // fewer servers fire faster
    for (const s of active) {
      s.timer -= dt;
      if (s.timer <= 0) {
        const w = g.mode === 'menu' ? 1 : g.wave;
        const base = Math.max(0.85, 1.9 - 0.08 * w) * (1 + 0.16 * (total - 1));
        s.timer = base * desperation * rand(0.7, 1.3) * (s.boss ? (s.hp === 1 ? 0.55 : 0.75) : 1);
        if (g.mode === 'menu') { spawnPacket('phish', s.mouth, pickTarget(), { src: s.i }).autoKill = rand(0.3, 0.7); }
        else serverFire(s);
      }
    }
    g.legitTimer -= dt;
    if (g.legitTimer <= 0) {
      const w = g.mode === 'menu' ? 1 : g.wave;
      g.legitTimer = Math.max(1.0, 2.3 - 0.08 * w) * rand(0.6, 1.4);
      const r = pick(relays);
      spawnPacket('legit', r.mouth, pickTarget(), { src: -1 });
    }
    if (g.mode === 'play') {
      // boss signature attacks
      const bs = active.find(x => x.boss);
      if (bs) {
        g.bossT -= dt;
        if (g.bossT <= 0) { g.bossT = bs.hp === 1 ? rand(4, 5) : rand(6, 7.5); bossAttack(bs); }
      }
      // gold power-up stars from friendly relays
      g.lootTimer -= dt;
      if (g.lootTimer <= 0) {
        g.lootTimer = rand(13, 20);
        const r = pick(relays);
        const lp = spawnPacket('loot', r.mouth, pickTarget(), { src: -1 });
        lp.spin.set(0, 4, 0);
      }
      // trash talk
      g.tauntTimer -= dt;
      if (g.tauntTimer <= 0) { g.tauntTimer = rand(8, 13); taunt(null, 'idle'); }
      // timed powers
      for (const k in g.powers) if (g.powers[k] > 0) g.powers[k] = Math.max(0, g.powers[k] - rdt * Math.max(g.timeScale, 0.5));
      if (g.overdrive > 0) { g.overdrive -= rdt * Math.max(g.timeScale, 0.5); if (g.overdrive <= 0) floatText(W / 2, H * 0.24, 'overdrive ended', '#ffcf5a', 14); }
      g.cardTimer -= dt;
      if (g.cardTimer <= 0 && !swipes.size) openCard();
      if (g.wave >= 6) {
        g.surgeTimer -= dt;
        if (g.surgeTimer <= 0) {
          g.surgeTimer = rand(18, 26);
          banner('<div class="b1" style="color:#ff3d5e">BOTNET SURGE</div>', 1200);
          active.forEach((s, k) => later(k * 0.15, () => { if (g.mode === 'play' && !s.dead) serverFire(s); }));
        }
      }
    }
  }
  // packets
  for (const p of g.packets) {
    if (!p.alive) continue;
    p.t += (g.powers.slow > 0 && isThreat(p) ? dt * 0.4 : dt) / p.dur;
    if (p.t >= 1) { landPacket(p); continue; }
    bez(p, p.t, p.pos);
    p.obj.position.copy(p.pos);
    const sc = Math.min(1, p.t * 12) * p.baseScale;
    p.obj.scale.setScalar(sc);
    p.obj.rotation.x += p.spin.x * dt; p.obj.rotation.y += p.spin.y * dt; p.obj.rotation.z += p.spin.z * dt;
    if (p.type === 'spoof' && !p.revealed) {
      if (p.t > 0.62) reveal(p);
      else {
        // the tell: a brief red flicker every ~1s
        p.flick -= dt;
        const evil = p.obj.getObjectByName('evil'), good = p.obj.getObjectByName('good');
        const on = p.flick < 0.07;
        evil.visible = on; good.visible = !on;
        if (p.flick <= 0) p.flick = rand(0.7, 1.2);
      }
    }
    if (p.autoKill && p.t > p.autoKill) { killPacket(p, null, 'demo'); continue; }
    // glowing trail
    p.emitAcc += dt;
    while (p.emitAcc > 0.03) {
      p.emitAcc -= 0.03;
      const c = p.type === 'spoof' && !p.revealed ? PCOL.legit : PCOL[p.type];
      parts.emit(p.pos.x, p.pos.y, p.pos.z, rand(-.2, .2), rand(-.2, .2), rand(-.2, .2), c, p.info.size * 0.75 * p.baseScale, 0.4, 1);
    }
  }
  if (g.packets.length > 60 || Math.random() < 0.05) g.packets = g.packets.filter(p => p.alive);
  // combo decay
  if (g.combo > 0 && g.mode === 'play') { g.comboT -= dt; if (g.comboT <= 0) { g.combo = 0; } }
}

const GRID_COL = colorOf(0x2f7dff), OD_COL = colorOf(0xffa21f), SLOW_COL = colorOf(0x19e3ff);
function animate(rdt, dt) {
  const t = performance.now() / 1000;
  groundMat.uniforms.uTime.value = t;
  // EMP pulse
  if (g.pulseAmp > 0) { g.pulse += rdt * 18; g.pulseAmp = Math.max(0, 1 - g.pulse / 22); groundMat.uniforms.uPulse.value = g.pulse; }
  groundMat.uniforms.uPulseAmp.value = g.pulseAmp;
  const danger = g.mode === 'dying' || g.mode === 'over' ? 1 : (g.mode === 'play' || g.mode === 'card') && g.integrity / g.maxIntegrity < 0.3 ? 0.45 : 0;
  groundMat.uniforms.uDanger.value = lerp(groundMat.uniforms.uDanger.value, danger, rdt * 3);
  // hat
  hatPivot.rotation.y += rdt * 0.6;
  hatPivot.position.y = 1.9 + Math.sin(t * 1.6) * 0.12;
  orbitA.rotation.set(t * 0.9, t * 0.5, 0);
  orbitB.rotation.set(-t * 0.6, 0, t * 0.8);
  const ready = g.meter >= 1 && g.mode === 'play';
  hubLight.color.set(ready ? 0xffcf5a : 0x5ee7ff);
  hubLight.intensity = ready ? 8 + Math.sin(t * 12) * 3 : 5;
  // houses
  houses.forEach(h => {
    h.flash = Math.max(0, h.flash - rdt * 2.5);
    h.shake = Math.max(0, h.shake - rdt);
    h.bodyMat.emissive.setRGB(h.flash * 1.6, h.flash * 0.1, h.flash * 0.25);
    const dark = g.mode === 'dying' || g.mode === 'over';
    const lit = dark ? 0.15 : 1 - h.hurt * 0.5;
    h.winMat.emissiveIntensity = lerp(h.winMat.emissiveIntensity, (2.2 + Math.sin(t * 3 + h.i) * 0.2) * lit, rdt * 4);
    h.winMat.emissive.setRGB(1, lerp(0.7, 0.2, h.hurt), lerp(0.28, 0.1, h.hurt));
    h.grp.position.x = h.pos.x + (h.shake > 0 ? rand(-1, 1) * h.shake * 0.25 : 0);
    const u = h.shield.material.uniforms;
    u.uTime.value = t;
    u.uO.value = lerp(u.uO.value, h.shieldTarget || 0, rdt * 6);
    h.shield.visible = u.uO.value > 0.01;
    h.shield.rotation.y += rdt * 0.4;
  });
  // servers
  servers.forEach(s => {
    if (!s.active) return;
    s.rise = Math.min(1, s.rise + rdt * 0.8);
    const e = 1 - Math.pow(1 - s.rise, 3);
    s.eye.rotation.y += rdt * 2; s.eye.rotation.x += rdt * 1.3;
    s.ringM.rotation.z += rdt * 1.5;
    s.hitFlash = Math.max(0, s.hitFlash - rdt * 2);
    s.eyeMat.emissiveIntensity = 3 + s.hitFlash * 6;
    s.pips.rotation.y += rdt;
    if (s.dead) {
      s.deadT += rdt;
      s.grp.position.y = lerp(s.grp.position.y, -2.0, rdt * 1.5);
      s.grp.rotation.z = lerp(s.grp.rotation.z, 0.5, rdt * 2);
      s.eyeMat.emissiveIntensity = Math.max(0, 3 - s.deadT * 4);
      s.slitMat.emissiveIntensity = Math.max(0, 3 - s.deadT * 3);
      s.edgeMat.color.setRGB(Math.max(0.15, 2 - s.deadT * 2), 0.05, 0.1);
      if (Math.random() < 0.3 && s.deadT < 3) parts.emit(s.pos.x + rand(-.4, .4), rand(0.5, 2), s.pos.z + rand(-.4, .4), 0, rand(1, 2), 0, colorOf(0x553344), 0.5, 1.2, 0.5);
    } else {
      s.grp.position.y = -2.6 + 2.6 * e;
      s.slitMat.emissiveIntensity = 2 + Math.sin(t * 6 + s.i) * 1;
      s.edgeMat.color.setRGB(2, 0.18, 0.35);
    }
  });
  relays.forEach(r => { r.r.rotation.z += rdt * 0.5; r.orb.rotation.y += rdt * 2; r.orb.position.y = 1.35 + Math.sin(t * 2 + r.i) * 0.06; });
  // rings & beams
  for (const r of rings) {
    if (!r.visible) continue;
    r.userData.t += rdt;
    const k = r.userData.t / r.userData.life;
    if (k >= 1) { r.visible = false; continue; }
    r.scale.setScalar(0.2 + r.userData.max * (1 - Math.pow(1 - k, 3)));
    r.material.opacity = 1 - k;
    r.quaternion.copy(camera.quaternion);
  }
  for (const b of beams) {
    if (!b.visible) continue;
    b.userData.t += rdt;
    const k = b.userData.t / b.userData.life;
    if (k >= 1) { b.visible = false; continue; }
    b.material.opacity = 1 - k;
    const w = b.userData.w * (1 - k * 0.7);
    b.scale.x = w; b.scale.z = w;
  }
  updateDrones(dt, rdt);
  updateDebris(rdt);
  // overdrive turns the grid gold
  groundMat.uniforms.uColor.value.lerp(g.overdrive > 0 ? OD_COL : g.powers.slow > 0 ? SLOW_COL : GRID_COL, Math.min(1, rdt * 4));
  for (const b of g.bubbles) b.t += rdt;
  g.bubbles = g.bubbles.filter(b => b.t < b.life);
  parts.update(dt > 0 ? Math.max(dt, rdt * 0.25) : rdt * 0.25);
  // camera shake
  g.shake = Math.max(0, g.shake - rdt * 1.6);
  const s = g.shake * g.shake * 0.6;
  camera.position.set(camBase.x + rand(-s, s), camBase.y + rand(-s, s), camBase.z + rand(-s, s));
  camera.lookAt(camLook);
  // music
  const threats = g.packets.reduce((a, p) => a + (p.alive && isThreat(p) ? 1 : 0), 0);
  sfx.intensity = g.mode === 'menu' ? 0.1 : g.overdrive > 0 || g.boss ? 1 : clamp((g.wave - 1) / 8 + threats / 25, 0, 1);
}

function drawFx(rdt) {
  fctx.setTransform(fxScale, 0, 0, fxScale, 0, 0);
  fctx.clearRect(0, 0, W, H);
  // swipe trails
  const now = performance.now();
  while (trail.length && now - trail[0].t > 180) trail.shift();
  const bySwipe = new Map();
  for (const p of trail) { if (!bySwipe.has(p.sid)) bySwipe.set(p.sid, []); bySwipe.get(p.sid).push(p); }
  fctx.lineCap = 'round'; fctx.lineJoin = 'round';
  for (const pts of bySwipe.values()) {
    if (pts.length < 2) continue;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const k = 1 - (now - b.t) / 180;
      if (k <= 0) continue;
      fctx.strokeStyle = b.bad ? `rgba(255,80,110,${0.35 * k})` : g.overdrive > 0 ? `hsla(${(now / 3 + i * 12) % 360},100%,60%,${0.5 * k})` : g.powers.blade > 0 ? `rgba(255,207,90,${0.4 * k})` : `rgba(94,231,255,${0.35 * k})`;
      fctx.lineWidth = (g.powers.blade > 0 ? 34 : g.overdrive > 0 ? 22 : 16) * k;
      fctx.beginPath(); fctx.moveTo(a.x, a.y); fctx.lineTo(b.x, b.y); fctx.stroke();
      fctx.strokeStyle = `rgba(255,255,255,${0.95 * k})`;
      fctx.lineWidth = 4.5 * k;
      fctx.beginPath(); fctx.moveTo(a.x, a.y); fctx.lineTo(b.x, b.y); fctx.stroke();
    }
  }
  for (const sw of swipes.values()) sw.bad = Math.max(0, sw.bad - rdt);
  // hacker speech bubbles
  for (const b of g.bubbles) drawBubble(b);
  // floating text
  fctx.textAlign = 'center';
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.t += rdt;
    const k = f.t / f.life;
    if (k >= 1) { floats.splice(i, 1); continue; }
    const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15));
    fctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    fctx.font = `${f.bold ? 900 : 700} ${f.size * pop}px ui-monospace, Menlo, monospace`;
    const y = f.y - k * 34;
    fctx.lineWidth = 4; fctx.strokeStyle = 'rgba(5,8,20,0.85)';
    fctx.strokeText(f.text, f.x, y);
    fctx.fillStyle = f.color;
    fctx.fillText(f.text, f.x, y);
  }
  fctx.globalAlpha = 1;
}

function wrap(text, maxW) {
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (fctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawBubble(b) {
  const p = project(b.srv.mouth);
  if (p.z > 1) return;
  const k = b.t / b.life;
  const a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
  const pop = k < 0.1 ? 0.7 + 3 * k : 1;
  fctx.save();
  fctx.globalAlpha = a;
  fctx.font = '700 12px ui-monospace, Menlo, monospace';
  const maxW = Math.min(170, W * 0.42);
  const lines = wrap(b.text, maxW);
  const tw = Math.max(...lines.map(l => fctx.measureText(l).width), fctx.measureText('@' + b.handle).width * 0.85);
  const bw = tw + 18, bh = lines.length * 15 + 26;
  let x = clamp(p.x - bw / 2, 6, W - bw - 6), y = p.y - bh - 34 * (b.srv.k || 1);
  y = Math.max(y, 112);
  fctx.translate(x + bw / 2, y + bh); fctx.scale(pop, pop); fctx.translate(-(x + bw / 2), -(y + bh));
  fctx.fillStyle = 'rgba(28,6,18,0.92)';
  fctx.strokeStyle = b.srv.boss ? (g.boss?.color || '#ff3d5e') : '#ff3d5e';
  fctx.lineWidth = 1.5;
  fctx.beginPath();
  if (fctx.roundRect) fctx.roundRect(x, y, bw, bh, 10); else fctx.rect(x, y, bw, bh);
  fctx.fill(); fctx.stroke();
  const tx = clamp(p.x, x + 12, x + bw - 12);
  fctx.beginPath(); fctx.moveTo(tx - 6, y + bh); fctx.lineTo(tx, y + bh + 9); fctx.lineTo(tx + 6, y + bh); fctx.closePath(); fctx.fill();
  fctx.textAlign = 'left';
  fctx.fillStyle = '#ff7a95'; fctx.font = '700 10px ui-monospace, Menlo, monospace';
  fctx.fillText('@' + b.handle, x + 9, y + 15);
  fctx.fillStyle = '#fff'; fctx.font = '700 12px ui-monospace, Menlo, monospace';
  lines.forEach((l, i) => fctx.fillText(l, x + 9, y + 31 + i * 15));
  fctx.restore();
}

/* =====================================================================
   Resize & adaptive quality
   ===================================================================== */
let fxScale = 1;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(W, H);
  fxScale = Math.min(devicePixelRatio || 1, 2);
  fx.width = W * fxScale; fx.height = H * fxScale;
  fitCamera();
  parts.mat.uniforms.uScale.value = (H * pixelRatio / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
}
addEventListener('resize', resize);
let perfAcc = 0, perfN = 0, perfCool = 3;

/* =====================================================================
   Main loop
   ===================================================================== */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // adaptive resolution: drop pixel ratio if we can't hold ~45fps
  perfCool -= rdt;
  if (perfCool < 0) {
    perfAcc += rdt; perfN++;
    if (perfN >= 90) {
      const avg = perfAcc / perfN;
      if (avg > 1 / 45 && pixelRatio > 0.8) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); resize(); perfCool = 2; }
      perfAcc = 0; perfN = 0;
    }
  }
  const running = ['play', 'card', 'clearing', 'dying', 'menu'].includes(g.mode);
  let target = 1;
  if (g.mode === 'card') target = 0.04;
  else if (g.mode === 'clearing' || g.mode === 'dying') target = 0.3;
  if (g.hitStop > 0) { g.hitStop -= rdt; target = Math.min(target, 0.12); }
  if (g.slowmo > 0) { g.slowmo -= rdt; target = Math.min(target, 0.35); }
  g.timeScale = lerp(g.timeScale, target, Math.min(1, rdt * 12));
  if (g.hitStop > 0) g.timeScale = target;
  const dt = running ? rdt * g.timeScale : 0;
  if (running && g.mode !== 'menu') {
    if (g.mode !== 'card') g.clock += rdt;
    for (let i = g.timers.length - 1; i >= 0; i--) {
      const tm = g.timers[i];
      if (g.clock >= tm.at) { g.timers.splice(i, 1); tm.fn(); }
    }
  }
  if (running) sim(dt, rdt);
  if (card && !card.answered && g.mode === 'card') {
    card.left -= rdt;
    $('cardTimer').style.width = `${clamp(card.left / card.time, 0, 1) * 100}%`;
    if (card.left <= 0) answerCard(null);
  }
  animate(rdt, dt);
  composer.render();
  drawFx(rdt);
  updateHud();
}

// boot
resize();
toMenu();
$('loading').classList.add('hidden');
requestAnimationFrame(frame);

// debug hooks for automated testing
window.__wh = { g, newRun, trace, openCard, answerCard, closeCard, showUpgrades, startWave, project, houses, servers };
