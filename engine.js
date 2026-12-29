'use strict';
const G = (() => {
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = id => document.getElementById(id);
const SAVE = 'sector7', NAMES = {1: 'МОНТИРОВКА', 2: 'ПИСТОЛЕТ', 3: 'ВИНТОВКА', 4: 'ДРОБОВИК', 0: 'ГРАВИ-МАНИПУЛЯТОР'};
const keys = {}, G = {T, V};
let scene, cam, ren, lamp, actx, last = 0, yaw = 0, pitch = 0, cool = 0, subT = 0, playing = false;
let P, W;

G.sound = (f, d = .1, type = 'square', v = .3) => {
  if (!actx) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 3, t + d);
  g.gain.setValueAtTime(v * $('vol').value + .0001, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d);
};
G.say = (who, text, color = '#6af') => {
  $('sub').innerHTML = `<b style="color:${color}">${who}:</b> ${text}`; subT = 5;
};
const TEX = {}, KIND = {0x3b3d3a:'asphalt',0x59524a:'brick',0x6b5340:'brick',0x55584f:'concrete',0x666a66:'concrete',0x3a4240:'concrete',0x2f4a48:'metal',0x35566a:'metal',0x886611:'metal',0x70757a:'metal',0x8a3b22:'metal',0x222222:'metal',0x9a7038:'wood',0x6e4c2c:'wood',0x17333a:'water',0x1d5360:'water',0x4a4f52:'window',0x5c5248:'window'};
function tex(k) {
  if (TEX[k]) return TEX[k];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), R = n => Math.random() * n;
  const rect = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  rect({asphalt:'#444',concrete:'#85877f',brick:'#8a503c',metal:'#66777a',wood:'#a47a45',red:'#b82a1e',water:'#24606a',window:'#4a4e52'}[k], 0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) rect(i % 2 ? '#0003' : '#fff2', R(128), R(128), 2, 2);
  if (k === 'brick') for (let y = 0; y < 128; y += 16) { rect('#bbab', 0, y, 128, 2); for (let i = y % 32; i < 128; i += 32) rect('#bbab', i, y, 2, 16); }
  if (k === 'concrete') for (let i = 0; i < 14; i++) rect('#221f1230', R(128), R(60), 2 + R(5), 30 + R(70));
  if (k === 'metal' || k === 'red') { for (let i = 0; i < 40; i++) rect('#7a3a1266', R(128), R(128), R(12), R(12)); rect('#0006', 0, 20, 128, 5); rect('#0006', 0, 100, 128, 5); }
  if (k === 'wood') { for (let y = 0; y < 128; y += 26) rect('#3a230daa', 0, y, 128, 2); x.strokeStyle = '#5a3a18'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 116); }
  if (k === 'water') for (let i = 0; i < 30; i++) rect('#9ee3', R(128), R(128), 20 + R(30), 1);
  if (k === 'window') for (let a = 8; a < 128; a += 32) for (let b = 8; b < 128; b += 32) rect(R(1) < .12 ? '#ffc466' : '#141a20', a, b, 16, 20);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return TEX[k] = t;
}
const mat = (color, kind, o = {}) => new T.MeshStandardMaterial(Object.assign(kind ? {map: tex(kind), bumpMap: tex(kind), bumpScale: .05, roughness: .85} : {color, roughness: .6, metalness: .3}, o));
const mesh = (geo, color, x, y, z, parent = W.group, kind) => {
  const m = new T.Mesh(geo, mat(color, kind)); m.position.set(x, y, z); parent.add(m); return m;
};
const cube = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, l, r2 = r) => new T.CylinderGeometry(r, r2, l, 10), ball = r => new T.SphereGeometry(r, 12, 10);
const glow = c => ({color: 0, emissive: c});
const lit = (geo, c, x, y, z, parent) => { const m = mesh(geo, 0, x, y, z, parent); m.material = mat(0, null, glow(c)); return m; };
const bits = [], bitGeo = new T.BoxGeometry(1, 1, 1);
G.burst = (p, color, n = 8, speed = 3, grav = 9, size = .06, life = .6) => {
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(bitGeo, new T.MeshBasicMaterial({color, transparent: true, opacity: .85}));
    m.position.copy(p); m.scale.setScalar(size); scene.add(m);
    bits.push({m, grav, life, v: V(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(speed)});
  }
};
G.noise = (d, f, v = .4) => {
  if (!actx) return;
  const b = actx.createBuffer(1, actx.sampleRate * d, actx.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2;
  const s = actx.createBufferSource(), l = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = b; l.frequency.value = f; g.gain.value = v * $('vol').value; s.connect(l).connect(g).connect(actx.destination); s.start();
};
const vmScene = new T.Scene(), vm = new T.Group(); let vmKey, kick = 0, walk = 0, stepD = 0, hum = 0, vmFlash, slide, claws = [];
vmScene.add(vm, new T.HemisphereLight(0xffffff, 0x333322, 1.1));
function viewModel(w) {
  vm.clear(); claws = []; slide = vmFlash = null;
  if (w === null) return;
  const add = (g, c, x, y, z, rx = 0, p = vm) => { const m = mesh(g, c, x, y, z, p); m.rotation.x = rx; return m; };
  const R = Math.PI / 2;
  add(cyl(.055, .35), 0xc96a12, .06, -.17, .24, 1.1); add(cube(.09, .1, .12), 0x222426, .02, -.08, .06);
  for (let i = 0; i < 3; i++) add(cube(.1, .025, .035), 0x34373a, 0, -.05 - i * .03, .02);
  let tip = -.45;
  if (w === 1) {
    add(cyl(.018, .6), 0xb01810, 0, .12, -.05, -.45); const h = add(new T.TorusGeometry(.06, .018, 8, 14, Math.PI * 1.2), 0xb01810, 0, .38, -.24); h.rotation.y = R; add(cube(.04, .08, .015), 0x999999, 0, -.17, .1, -.45);
  } else if (w === 2) {
    slide = add(cube(.07, .065, .3), 0x3d4044, 0, .035, -.1); add(cube(.06, .04, .24), 0x222222, 0, -.015, -.08); add(cube(.055, .15, .08), 0x1b1b1b, 0, -.09, .03, -.25); add(cyl(.016, .05), 0x777777, 0, .04, -.27, R); tip = -.32;
  } else if (w === 3) {
    add(cube(.1, .12, .45), 0x33404a, 0, 0, -.1); add(cyl(.03, .3), 0x22272c, 0, .02, -.45, R); add(cube(.06, .18, .09), 0x222a30, 0, -.13, -.14, .3); add(cube(.05, .05, .18), 0x111111, 0, .09, -.05); lit(cube(.104, .018, .3), 0x1188ff, 0, .02, -.12, vm); tip = -.62;
  } else if (w === 4) {
    add(cyl(.028, .6), 0x26282a, 0, .04, -.3, R); add(cyl(.024, .5), 0x35383a, 0, -.02, -.25, R); slide = add(cyl(.045, .16), 0x6e4c2c, 0, -.02, -.32, R); add(cube(.09, .11, .22), 0x3a3d40, 0, 0, .02); tip = -.62;
  } else {
    add(cyl(.09, .22, .07), 0xd9780f, 0, 0, -.06, R); add(cyl(.05, .14), 0x333333, 0, 0, .1, R); lit(ball(.05), 0xff8a00, 0, 0, -.22, vm);
    for (let i = 0; i < 3; i++) {
      const g = new T.Group(); g.rotation.z = i * Math.PI * 2 / 3; vm.add(g);
      const a = new T.Group(); a.position.set(0, .085, -.15); g.add(a); claws.push(a);
      add(cube(.03, .035, .2), 0x9aa0a4, 0, .01, -.09, 0, a); add(cube(.025, .08, .03), 0x222222, 0, -.02, -.19, 0, a);
    }
    tip = -.3;
  }
  vmFlash = lit(ball(.05), w === 3 ? 0x44bbff : 0xffcc55, 0, .03, tip, vm); vmFlash.visible = false;
}
function animate(dt, moving) {
  if (vmKey !== W.weapon) { vmKey = W.weapon; viewModel(vmKey); kick = 0; }
  if (moving) walk += dt * moving * 1.9;
  kick = Math.max(0, kick - dt * 4);
  const reloading = W.reload > 0 ? Math.sin((W.reload -= dt) * Math.PI) : 0;
  vm.position.set(.24 + Math.sin(walk) * .012, -.22 - Math.abs(Math.cos(walk)) * .012 - reloading * .15, -.55 + kick * .08);
  vm.rotation.set(vmKey === 1 ? -kick * 1.4 : kick * .25 - reloading * .8, .06, vmKey === 1 ? kick * .6 : 0);
  if (slide) slide.position.z = vmKey === 2 ? -.1 + kick * .09 : -.32 + (cool > .3 && cool < .65 ? .13 : 0);
  claws.forEach(c => c.rotation.x += ((W.held ? .05 : .5) - c.rotation.x) * dt * 10);
  if (vmFlash) vmFlash.visible = kick > .8 && vmKey > 1;
}
function soldier(g) {
  g.userData.legs = [-.17, .17].map(x => { const l = new T.Group(); l.position.set(x, -.15, 0); g.add(l); mesh(cyl(.11, .72, .085), 0x222a30, 0, -.36, 0, l); mesh(cube(.2, .12, .3), 0x0c0c0c, 0, -.69, .05, l); return l; });
  mesh(cyl(.3, .65, .21), 0x2b383f, 0, .17, 0, g).scale.z = .7; mesh(cube(.4, .3, .1), 0x14191d, 0, .25, .2, g);
  [-.36, .36].forEach(x => { mesh(ball(.14), 0x3c4a52, x, .43, 0, g); mesh(cyl(.075, .6), 0x222a30, x * 1.05, .15, .06, g).rotation.x = -.5; });
  mesh(ball(.19), 0x394248, 0, .7, 0, g); mesh(cyl(.07, .14), 0x111111, 0, .62, .18, g).rotation.x = 1.57;
  const eye = Math.random() < .5 ? 0xff2200 : 0x22aaff; [-.07, .07].forEach(x => lit(ball(.035), eye, x, .73, .17, g));
  mesh(cube(.09, .12, .7), 0x101214, .15, .1, .38, g);
}
function drone(g) {
  mesh(ball(.28), 0x7d868d, 0, 0, 0, g); mesh(cyl(.13, .14), 0x22272c, 0, 0, .27, g).rotation.x = 1.57; lit(ball(.07), 0x00eeff, 0, 0, .34, g);
  g.userData.petals = [0, 1, 2, 3].map(i => { const a = new T.Group(); a.rotation.z = i * 1.57; g.add(a); const p = mesh(cube(.22, .04, .4), 0x4a545c, 0, .34, -.05, a); p.rotation.x = .35; return p; });
  const c = mesh(new T.ConeGeometry(.9, 3, 12, 1, true), 0, 0, 0, 1.8, g); c.rotation.x = -1.57; c.raycast = () => {};
  c.material = new T.MeshBasicMaterial({color: 0xbbeeff, transparent: true, opacity: .1, depthWrite: false, side: 2});
}
function turret(g) {
  [0, 2.1, 4.2].forEach(a => { const l = mesh(cyl(.03, .75), 0x222222, Math.sin(a) * .2, -.27, Math.cos(a) * .2, g); l.rotation.set(-Math.cos(a) * .5, 0, Math.sin(a) * .5); });
  mesh(cube(.36, .4, .6), 0x59636a, 0, .25, 0, g); [-.1, .1].forEach(x => mesh(cyl(.04, .5), 0x111111, x, .25, .5, g).rotation.x = 1.57);
  lit(cube(.01, .01, 8), 0xff0000, 0, .42, 4.3, g).raycast = () => {};
}
function kill(e) {
  if (e.type === 'drone') { G.burst(e.p, 0xffaa33, 25, 6); return G.remove(e); }
  W.enemies.splice(W.enemies.indexOf(e), 1); W.dead.push(e);
  if (e.type === 'turret') { G.burst(e.p, 0xffee66, 30, 5); G.noise(.5, 5000); }
}
// x,z: центр; y: низ
G.box = (x, y, z, w, h, d, color = 0x666a66) => {
  const s = {p: V(x, y + h / 2, z), h: V(w / 2, h / 2, d / 2)};
  const geo = cube(w, h, d), uv = geo.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const f = dim[i >> 2]; uv.setXY(i, uv.getX(i) * f[0] / 3, uv.getY(i) * f[1] / 3); }
  s.mesh = mesh(geo, color, x, y + h / 2, z, W.group, KIND[color]); s.mesh.userData.ent = s;
  W.solids.push(s); return s;
};
const remove = (list, e) => {
  const i = list.indexOf(e); if (i < 0) return;
  list.splice(i, 1); W.group.remove(e.mesh); if (W.held === e) W.held = null;
};
G.remove = e => [W.solids, W.props, W.items, W.enemies].forEach(l => remove(l, e));
G.prop = (type, x, z, y = 0) => {
  const half = type === 'crate' ? V(.45, .45, .45) : type === 'cell' ? V(.25, .35, .25) : V(.4, .6, .4);
  const e = {type, h: half, p: V(x, y + half.y, z), v: V(), hp: 30};
  e.mesh = mesh(type === 'crate' ? cube(.9, .9, .9) : new T.CylinderGeometry(half.x, half.x, half.y * 2, 12),
    0x22ddff, x, e.p.y, z, W.group, {crate: 'wood', barrel: 'metal', red: 'red'}[type]);
  if (type === 'cell') e.mesh.material = mat(0, null, glow(0x1199cc));
  e.mesh.userData.ent = e; W.props.push(e); return e;
};
G.item = (label, x, y, z, color, use) => {
  const e = {label, use}; e.mesh = mesh(cube(.5, .35, .5), color, x, y, z);
  e.mesh.userData.ent = e; W.items.push(e); return e;
};
G.enemy = (type, x, z) => {
  const e = {type, p: V(x, type === 'drone' ? 2.6 : type === 'turret' ? .6 : .9, z), v: V(),
    h: type === 'soldier' ? V(.4, .9, .4) : V(.4, type === 'turret' ? .6 : .3, .4),
    hp: type === 'soldier' ? 60 : type === 'drone' ? 30 : 100, t: 1, shots: 0, seen: false, cover: null};
  e.mesh = new T.Group(); e.mesh.position.copy(e.p); e.mesh.userData.ent = e; W.group.add(e.mesh);
  ({soldier, drone, turret})[type](e.mesh);
  W.enemies.push(e); return e;
};

const overlap = (a, ah, b, bh) => Math.abs(a.x - b.x) < ah.x + bh.x && Math.abs(a.y - b.y) < ah.y + bh.y && Math.abs(a.z - b.z) < ah.z + bh.z;
function move(b, dt) {
  b.ground = false;
  const n = Math.ceil(b.v.length() * dt / .3) || 1; // подшаги против пролёта сквозь стены
  for (let i = 0; i < n; i++) for (const a of ['x', 'y', 'z']) {
    b.p[a] += b.v[a] * dt / n;
    for (const s of [...W.solids, ...W.props]) {
      if (s === b || s === W.held || !overlap(b.p, b.h, s.p, s.h)) continue;
      if (s.fragile && b.type && b.v.length() > 8) { G.remove(s); G.sound(120, .3, 'sawtooth'); continue; }
      if (b === P && s.type && a !== 'y') s.v[a] = b.v[a] * .7;
      const dir = b.v[a] > 0 ? -1 : 1;
      b.p[a] = s.p[a] + dir * (s.h[a] + b.h[a] + .001);
      if (a === 'y' && dir > 0) b.ground = true;
      b.v[a] = 0;
    }
  }
  if (b.p.y < b.h.y) { b.p.y = b.h.y; b.v.y = 0; b.ground = true; }
}
function hurtPlayer(n) {
  if (P.hp <= 0) return;
  const a = Math.min(P.armor, n * .6); P.armor -= a; P.hp -= n - a; G.sound(90, .15, 'sawtooth');
  if (P.hp <= 0) { G.say('СИСТЕМА', 'Критические повреждения. Возврат к чекпоинту.', '#fa0'); setTimeout(() => load(), 2000); }
}
function damage(e, n) {
  if (W.enemies.includes(e)) {
    e.hp -= n; e.seen = true;
    if (e.type === 'soldier') e.cover = W.props.find(c => c.p.distanceTo(e.p) < 9) || null;
    G.burst(e.p, 0x771111, 6); if (e.hp <= 0) { kill(e); G.sound(200, .3, 'sawtooth'); }
  } else if (e.type === 'red') explode(e);
  else if (e.type === 'crate' && (W.weapon === 1 || W.weapon === 4) || e.fragile) { G.burst(e.p, 0x9a7038, 5, 4); if ((e.hp -= n) <= 0) { G.burst(e.p, 0x9a7038, 20, 6, 9, .14); G.noise(.3, 1500); G.remove(e); } }
}
function explode(b) {
  if (!W.props.includes(b)) return;
  G.remove(b); G.sound(80, .8, 'sawtooth', .8); G.noise(1.2, 600, 1); G.burst(b.p, 0xff7711, 40, 9, 2, .25, .5); G.burst(b.p, 0x222222, 20, 3, -1, .4, 1.5);
  const near = e => e.p.distanceTo(b.p) < 5;
  W.enemies.filter(near).forEach(e => damage(e, 100));
  W.solids.filter(e => e.fragile && near(e)).forEach(G.remove);
  W.props.filter(near).forEach(e => { if (e.type === 'red') setTimeout(() => explode(e), 150); else e.v.add(e.p.clone().sub(b.p).setLength(9)); });
  if (near(P)) hurtPlayer(40);
}
function tracer(a, b, color) {
  const l = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({color}));
  W.group.add(l); setTimeout(() => { l.parent && l.parent.remove(l); l.geometry.dispose(); l.material.dispose(); }, 60);
}
function aim(range, spread = 0) {
  const j = () => (Math.random() - .5) * spread;
  const r = new T.Raycaster(cam.position, cam.getWorldDirection(V()).add(V(j(), j(), j())).normalize(), 0, range);
  const hit = r.intersectObjects([...W.solids, ...W.props, ...W.items, ...W.enemies].map(e => e.mesh), true)[0];
  if (!hit) return {point: r.ray.at(range, V())};
  let o = hit.object; while (!o.userData.ent) o = o.parent;
  return {ent: o.userData.ent, point: hit.point};
}
function fire() {
  const w = W.weapon;
  if (!playing || cool > 0 || P.hp <= 0 || !w && w !== 0) return;
  if (w === 0) {
    const e = W.held || aim(12).ent;
    if (e && W.props.includes(e)) { W.held = null; e.v.copy(cam.getWorldDirection(V()).multiplyScalar(24)); kick = 1; G.noise(.4, 900, .7); G.sound(300, .3, 'sine', .6); cool = .5; }
    return;
  }
  if (w > 1) {
    if (!P.mag[w]) return reload();
    P.mag[w]--;
  }
  cool = [0, .4, .3, .1, .9][w]; kick = 1;
  G.noise(...[0, [.15, 700, .2], [.2, 3000, .6], [.1, 5000, .4], [.45, 1400, 1]][w]);
  for (let i = 0; i < (w === 4 ? 8 : 1); i++) {
  const h = aim(w === 1 ? 2.4 : 80, w === 4 ? .12 : 0);
  if (h.ent) { G.burst(h.point, 0xffdd88, 3, 2); if (w === 1) G.sound(h.ent.type === 'crate' || h.ent.fragile ? 180 : 1900, .2, 'triangle', .6); }
  if (w > 1) tracer(cam.position.clone().add(V(.2, -.2, -.3).applyQuaternion(cam.quaternion)), h.point, w === 3 ? 0x33aaff : 0xffdd88);
  if (h.ent) damage(h.ent, [0, 35, 22, 14, 12][w]);
  }
}
function reload() {
  const w = W.weapon, max = {2: 18, 3: 30, 4: 8}[w]; if (!max) return;
  const n = Math.min(max - P.mag[w], P.ammo[w]); if (!n) return;
  P.mag[w] += n; P.ammo[w] -= n; cool = 1; W.reload = 1; G.sound(400, .2);
}
function use() {
  if (W.held) { W.held = null; return; }
  const e = aim(3).ent; if (!e) return;
  if (e.use) e.use(e); else if (W.props.includes(e)) W.held = e;
}
G.give = w => { if (!P.have.includes(w)) P.have.push(w); W.weapon = w; if (w > 1) { P.mag[w] = {2: 18, 3: 30, 4: 8}[w]; P.ammo[w] = (P.ammo[w] || 0) + {2: 36, 3: 60, 4: 24}[w]; } };
G.checkpoint = cp => {
  if (cp <= P.cp) return;
  P.cp = cp;
  try { localStorage.setItem(SAVE, JSON.stringify({chapter: 1, cp, hp: Math.max(P.hp, 40), armor: P.armor, have: P.have, mag: P.mag, ammo: P.ammo, weapon: W.weapon})); } catch (e) {}
  $('save').className = 'on'; setTimeout(() => $('save').className = '', 2000);
};
const readSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };
function build(save) {
  if (W) scene.remove(W.group);
  W = G.world = {group: new T.Group(), solids: [], props: [], items: [], enemies: [], dead: [], lasers: [], blink: [], triggers: [], held: null, weapon: null, tick: null};
  scene.add(W.group);
  P = G.player = {p: V(0, .9, 6), v: V(), h: V(.35, .9, .35), hp: 100, armor: 0, energy: 100, suit: false, cp: 0, have: [], mag: {2: 0, 3: 0, 4: 0}, ammo: {2: 0, 3: 0, 4: 0}};
  if (save) { Object.assign(P, {cp: save.cp, hp: save.hp, armor: save.armor, have: save.have, mag: save.mag, ammo: save.ammo, suit: save.cp >= 2}); W.weapon = save.weapon; }
  yaw = pitch = 0; CHAPTER1(G, P.cp); W.triggers = W.triggers.filter(t => P.p.z > t.z);
}
function load(fresh) {
  const s = fresh ? null : readSave();
  if (fresh) try { localStorage.removeItem(SAVE); } catch (e) {}
  build(s); start();
}
function start() {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume();
  playing = true; $('menu').hidden = true; $('hud').hidden = false;
  const r = ren.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {});
}
function ai(e, dt) {
  const to = P.p.clone().sub(e.p), dist = to.length();
  const ray = new T.Raycaster(e.p, to.clone().normalize(), 0, dist);
  const visible = dist < 28 && !ray.intersectObjects(W.solids.map(s => s.mesh)).length;
  if (visible && !e.seen) {
    e.seen = true;
    if (e.type === 'turret') G.sound(1500, .4);
    else G.say('ПАТРУЛЬ', e.type === 'drone' ? 'Сканер: цель обнаружена, передаю координаты.' : 'Нарушитель! Всем постам, вижу его!', '#f44');
  }
  if (!e.seen) { if (e.type === 'turret') e.mesh.rotation.y = Math.sin(last / 800); return; }
  e.mesh.rotation.y = Math.atan2(to.x, to.z); e.t -= dt;
  if (e.type !== 'turret') {
    let dest = dist > (e.type === 'drone' ? 4 : 10) ? P.p : null;
    if (e.cover) dest = e.cover.p.clone().add(e.cover.p.clone().sub(P.p).setY(0).setLength(1.2));
    const y = e.p.y;
    if (dest) { const d = dest.clone().sub(e.p).setY(0); e.v.copy(d.length() > .3 ? d.setLength(2.5) : d.set(0, 0, 0)); move(e, dt); }
    const u = e.mesh.userData, a = e.v.lengthSq() > .1 ? Math.sin(last / 110) * .6 : 0;
    if (u.legs) u.legs.forEach((l, i) => l.rotation.x = i ? a : -a);
    if (u.petals) u.petals.forEach(p => p.position.y = .36 + Math.sin(last / 250) * .06);
    e.p.y = e.type === 'drone' ? 2.4 + Math.sin(last / 300) * .3 : y;
  }
  if (e.t > 0 || !visible) { e.mesh.position.copy(e.p); return; }
  if (e.type === 'drone') {
    $('flash').style.opacity = .85; setTimeout(() => $('flash').style.opacity = 0, 250);
    W.enemies.forEach(o => o.p.distanceTo(e.p) < 20 && (o.seen = true)); e.t = 5; hurtPlayer(5);
  } else {
    tracer(e.p.clone(), P.p.clone().add(V(Math.random() - .5, .3, 0)), 0x66ccff); G.sound(250, .08);
    if (Math.random() < .5) hurtPlayer(e.type === 'turret' ? 4 : 6);
    e.t = e.type === 'turret' ? .25 : ++e.shots % 3 ? .15 : 2;
    if (e.shots % 9 === 0) e.cover = null;
  }
  e.mesh.position.copy(e.p);
}
function update(dt) {
  cool -= dt; if ((subT -= dt) < 0) $('sub').textContent = '';
  if (P.hp <= 0) return;
  const crouch = keys.KeyC, hh = crouch ? .55 : .9;
  if (hh !== P.h.y) {
    const np = P.p.clone(); np.y += hh - P.h.y;
    const nh = V(.35, hh, .35);
    if (hh < P.h.y || !W.solids.some(s => overlap(np, nh, s.p, s.h))) { P.p.copy(np); P.h.copy(nh); }
  }
  const dir = V((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), 0, (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)).normalize().applyAxisAngle(V(0, 1, 0), yaw);
  const run = keys.ShiftLeft && P.energy > 0 && dir.lengthSq() > 0 && !crouch;
  P.energy = Math.max(0, Math.min(100, P.energy + (run ? -20 : lamp.intensity ? -3 : 12) * dt));
  const speed = crouch ? 2 : run ? 7.5 : 4.5;
  P.v.x = dir.x * speed; P.v.z = dir.z * speed; P.v.y -= 16 * dt;
  if (keys.Space && P.ground) P.v.y = 5.8;
  move(P, dt);
  const moving = P.ground && dir.lengthSq() ? speed : 0;
  if ((stepD += moving * dt) > 2.2) { stepD = 0; const wet = P.p.z < -90 && P.p.z > -140; G.noise(wet ? .25 : .09, wet ? 2800 : 450, .35); if (P.p.z > 0) G.sound(220, .08, 'triangle', .15); }
  if (!P.energy) lamp.intensity = 0;
  animate(dt, moving);
  if (W.held) { if ((hum -= dt) < 0) { hum = .18; G.sound(65, .25, 'sawtooth', .2); } if (W.weapon === 0) tracer(cam.position.clone().add(V(.15, -.15, -.6).applyQuaternion(cam.quaternion)), W.held.p.clone(), 0xffaa33); }
  W.lasers = W.lasers.filter(l => {
    const cross = o => Math.abs(o.p.z - l.z) < .5 && o.p.x > l.x1 && o.p.x < l.x2 && o.p.y - o.h.y < .7;
    const hitP = cross(P); if (!hitP && !W.props.some(cross)) return true;
    W.group.remove(l.s.mesh); G.burst(V(P.p.x, .5, l.z), 0xff6611, 30, 7); G.noise(.8, 700, 1); if (hitP) hurtPlayer(35); return false;
  });
  cam.position.copy(P.p); cam.position.y += P.h.y - .15; cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld();
  lamp.position.copy(cam.position); lamp.target.position.copy(cam.position).add(cam.getWorldDirection(V()));
  for (const e of [...W.props]) {
    if (e === W.held) e.v.copy(cam.getWorldDirection(V()).multiplyScalar(2).add(cam.position).sub(e.p).multiplyScalar(12));
    else { e.v.y -= 16 * dt; if (e.ground) { e.v.x *= .85; e.v.z *= .85; } }
    const speed2 = e.v.length();
    if (speed2 > 8 && e !== W.held) {
      const foe = W.enemies.find(o => overlap(e.p, e.h, o.p, o.h));
      if (foe) { damage(foe, foe.type === 'turret' ? 100 : 80); e.v.multiplyScalar(.3); if (e.type === 'red') explode(e); }
    }
    move(e, dt); e.mesh.position.copy(e.p);
  }
  W.enemies.forEach(e => ai(e, dt));
  W.triggers = W.triggers.filter(t => P.p.z > t.z || (t.fn(), false));
  if (W.tick) W.tick(dt);
  if ((keys.fire) && W.weapon === 3) fire();
  const t = aim(3).ent;
  $('hint').textContent = t && t.label ? `[E] ${t.label}` : '';
  $('hp').textContent = Math.ceil(Math.max(0, P.hp)); $('ar').textContent = Math.floor(P.armor);
  const w = W.weapon;
  $('ammo').innerHTML = w === null ? 'БЕЗ ОРУЖИЯ' : NAMES[w] + (w > 1 ? ` <b>${P.mag[w]}</b>/ ${P.ammo[w]}` : '');
  $('vitals').hidden = $('top').hidden = !P.suit;
  $('top').textContent = `ФОНАРИК (F): ${lamp.intensity ? 'ВКЛ' : 'ВЫКЛ'} | ЭНЕРГИЯ ${Math.round(P.energy)}%`;
}
G.init = () => {
  ren = new T.WebGLRenderer({antialias: true}); ren.setSize(innerWidth, innerHeight); document.body.prepend(ren.domElement);
  scene = new T.Scene(); scene.background = new T.Color(0x56605f); scene.fog = new T.Fog(0x56605f, 10, 70);
  cam = new T.PerspectiveCamera(75, innerWidth / innerHeight, .1, 600);
  G.scene = scene; G.hemi = new T.HemisphereLight(0xbbc8cc, 0x222018, .75); scene.add(G.hemi); G.sun = new T.DirectionalLight(0xffd9a8, .6); G.sun.position.set(5, 10, 3); scene.add(G.sun); ren.autoClear = false;
  const vmCam = new T.PerspectiveCamera(60, innerWidth / innerHeight, .05, 5);
  const quality = () => ren.setPixelRatio(+$('quality').value || Math.min(devicePixelRatio, 2));
  lamp = new T.SpotLight(0xfff2cc, 0, 30, .5, .4); scene.add(lamp, lamp.target);
  build(null);
  onresize = () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); vmCam.aspect = cam.aspect; vmCam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); };
  onkeydown = e => {
    keys[e.code] = true; if (!playing || e.repeat) return;
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyF' && P.suit) lamp.intensity = lamp.intensity ? 0 : 1.6;
    if (e.code === 'KeyE') use();
    if (e.code === 'KeyR') reload();
    const w = e.code === 'KeyG' ? 0 : +e.code.replace('Digit', '');
    if (/Digit[0-4]|KeyG/.test(e.code) && P.have.includes(w)) { W.weapon = w; W.held = null; }
  };
  onkeyup = e => keys[e.code] = false;
  onmousemove = e => {
    if (!document.pointerLockElement) return;
    const s = .002 * $('sens').value; yaw -= e.movementX * s;
    pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * s));
  };
  ren.domElement.onmousedown = e => {
    if (!document.pointerLockElement) return start();
    if (e.button === 0) { keys.fire = true; fire(); }
    if (e.button === 2 && W.weapon === 0) { const t = aim(14).ent; W.held = W.held ? null : W.props.includes(t) ? t : null; }
  };
  onmouseup = () => keys.fire = false;
  oncontextmenu = e => e.preventDefault();
  document.onpointerlockchange = () => {
    if (document.pointerLockElement) return;
    playing = false; for (const k in keys) keys[k] = false;
    $('menu').hidden = false; $('resume').hidden = false; $('cont').disabled = !readSave();
  };
  $('new').onclick = $('ch1').onclick = () => load(true);
  $('cont').onclick = () => load(); $('resume').onclick = start; $('cont').disabled = !readSave();
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => $(b.dataset.p).hidden = !$(b.dataset.p).hidden);
  for (const id of ['sens', 'vol', 'quality']) {
    try { const v = localStorage.getItem(SAVE + id); if (v) $(id).value = v; } catch (e) {}
    $(id).oninput = () => { quality(); try { localStorage.setItem(SAVE + id, $(id).value); } catch (e) {} };
  }
  quality();
  const label = () => { const s = readSave(); $('cont').textContent = s ? `ПРОДОЛЖИТЬ: глава ${s.chapter}, чекпоинт ${s.cp}` : 'ПРОДОЛЖИТЬ'; };
  label(); $('menu').onmouseenter = label; setInterval(label, 1000);
  let smoke = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (playing) update(dt);
    else if ($('resume').hidden) { cam.position.set(Math.sin(now / 9000) * 9, 11, 8); cam.lookAt(-6, 11, -50); }
    W.blink.forEach((m, i) => m.visible = Math.sin(now / 300 + i * 2) > -.4);
    if ((smoke -= dt) < 0) { smoke = .25; [-22, 24].forEach(x => G.burst(V(x, 27, -60), 0x777777, 2, 1, -1.2, 1.2, 4)); }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.v.y -= b.grav * dt; b.m.position.addScaledVector(b.v, dt); b.m.material.opacity = Math.min(.85, b.life);
      if ((b.life -= dt) < 0) { scene.remove(b.m); b.m.material.dispose(); bits.splice(i, 1); }
    }
    W.dead.forEach(e => { const r = e.mesh.rotation, k = e.type === 'turret' ? 'z' : 'x'; if (Math.abs(r[k]) < 1.55) { r[k] -= dt * 4; e.mesh.position.y = Math.max(.35, e.mesh.position.y - dt * 1.6); } });
    ren.clear(); ren.render(scene, cam); if (playing) { ren.clearDepth(); ren.render(vmScene, vmCam); } requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
return G;
})();
