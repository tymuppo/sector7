'use strict';
const G = (() => {
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = id => document.getElementById(id);
const SAVE = 'sector7', NAMES = {1: 'МОНТИРОВКА', 2: 'ПИСТОЛЕТ', 3: 'ВИНТОВКА', 0: 'ГРАВИ-МАНИПУЛЯТОР'};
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
const mesh = (geo, color, x, y, z, parent = W.group) => {
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({color}));
  m.position.set(x, y, z); parent.add(m); return m;
};
const cube = (w, h, d) => new T.BoxGeometry(w, h, d);
// x,z: центр; y: низ
G.box = (x, y, z, w, h, d, color = 0x666a66) => {
  const s = {p: V(x, y + h / 2, z), h: V(w / 2, h / 2, d / 2)};
  s.mesh = mesh(cube(w, h, d), color, x, y + h / 2, z); s.mesh.userData.ent = s;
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
    {crate: 0x8a6436, barrel: 0x56646c, red: 0xc0281c, cell: 0x22ddff}[type], x, e.p.y, z);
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
  if (type === 'soldier') {
    mesh(cube(.7, 1.3, .45), 0x27333a, 0, -.25, 0, e.mesh); mesh(cube(.4, .4, .4), 0x111111, 0, .65, 0, e.mesh);
    mesh(cube(.3, .07, .05), 0xff2200, 0, .68, .21, e.mesh);
  } else if (type === 'drone') {
    mesh(new T.SphereGeometry(.35, 10, 8), 0x778088, 0, 0, 0, e.mesh); mesh(cube(.15, .15, .1), 0x00eeff, 0, 0, .34, e.mesh);
  } else {
    mesh(cube(.5, .5, .8), 0x444444, 0, .3, 0, e.mesh); mesh(cube(.1, .9, .1), 0x222222, 0, -.15, 0, e.mesh);
  }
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
    if (e.hp <= 0) { G.remove(e); G.sound(200, .3, 'sawtooth'); }
  } else if (e.type === 'red') explode(e);
  else if (e.type === 'crate' && W.weapon === 1 || e.fragile) { if ((e.hp -= n) <= 0) G.remove(e); }
}
function explode(b) {
  if (!W.props.includes(b)) return;
  G.remove(b); G.sound(80, .8, 'sawtooth', .8);
  const near = e => e.p.distanceTo(b.p) < 5;
  W.enemies.filter(near).forEach(e => damage(e, 100));
  W.solids.filter(e => e.fragile && near(e)).forEach(G.remove);
  W.props.filter(near).forEach(e => { if (e.type === 'red') setTimeout(() => explode(e), 150); else e.v.add(e.p.clone().sub(b.p).setLength(9)); });
  if (near(P)) hurtPlayer(40);
}
function tracer(a, b, color) {
  const l = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({color}));
  W.group.add(l); setTimeout(() => l.parent && l.parent.remove(l), 70);
}
function aim(range) {
  const r = new T.Raycaster(cam.position, cam.getWorldDirection(V()), 0, range);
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
    if (e && W.props.includes(e)) { W.held = null; e.v.copy(cam.getWorldDirection(V()).multiplyScalar(24)); G.sound(300, .3, 'sine', .6); cool = .5; }
    return;
  }
  if (w > 1) {
    if (!P.mag[w]) return reload();
    P.mag[w]--;
  }
  cool = [0, .4, .3, .1][w];
  G.sound([0, 700, 300, 500][w], .09, w === 1 ? 'triangle' : 'square');
  const h = aim(w === 1 ? 2.4 : 80);
  if (w > 1) tracer(cam.position.clone().add(V(.2, -.2, -.3).applyQuaternion(cam.quaternion)), h.point, w === 3 ? 0x33aaff : 0xffdd88);
  if (h.ent) damage(h.ent, [0, 35, 22, 14][w]);
}
function reload() {
  const w = W.weapon, max = {2: 18, 3: 30}[w]; if (!max) return;
  const n = Math.min(max - P.mag[w], P.ammo[w]); if (!n) return;
  P.mag[w] += n; P.ammo[w] -= n; cool = 1; G.sound(400, .2);
}
function use() {
  if (W.held) { W.held = null; return; }
  const e = aim(3).ent; if (!e) return;
  if (e.use) e.use(e); else if (W.props.includes(e)) W.held = e;
}
G.give = w => { if (!P.have.includes(w)) P.have.push(w); W.weapon = w; if (w > 1) { P.mag[w] = w === 2 ? 18 : 30; P.ammo[w] += w === 2 ? 36 : 60; } };
G.checkpoint = cp => {
  if (cp <= P.cp) return;
  P.cp = cp;
  try { localStorage.setItem(SAVE, JSON.stringify({chapter: 1, cp, hp: Math.max(P.hp, 40), armor: P.armor, have: P.have, mag: P.mag, ammo: P.ammo, weapon: W.weapon})); } catch (e) {}
  $('save').className = 'on'; setTimeout(() => $('save').className = '', 2000);
};
const readSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };
function build(save) {
  if (W) scene.remove(W.group);
  W = G.world = {group: new T.Group(), solids: [], props: [], items: [], enemies: [], triggers: [], held: null, weapon: null, tick: null};
  scene.add(W.group);
  P = G.player = {p: V(0, .9, 6), v: V(), h: V(.35, .9, .35), hp: 100, armor: 0, energy: 100, suit: false, cp: 0, have: [], mag: {2: 0, 3: 0}, ammo: {2: 0, 3: 0}};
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
  if (!e.seen) return;
  e.mesh.rotation.y = Math.atan2(to.x, to.z); e.t -= dt;
  if (e.type !== 'turret') {
    let dest = dist > (e.type === 'drone' ? 4 : 10) ? P.p : null;
    if (e.cover) dest = e.cover.p.clone().add(e.cover.p.clone().sub(P.p).setY(0).setLength(1.2));
    const y = e.p.y;
    if (dest) { const d = dest.clone().sub(e.p).setY(0); e.v.copy(d.length() > .3 ? d.setLength(2.5) : d.set(0, 0, 0)); move(e, dt); }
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
  P.energy = Math.max(0, Math.min(100, P.energy + (run ? -20 : 12) * dt));
  const speed = crouch ? 2 : run ? 7.5 : 4.5;
  P.v.x = dir.x * speed; P.v.z = dir.z * speed; P.v.y -= 16 * dt;
  if (keys.Space && P.ground) P.v.y = 5.8;
  move(P, dt);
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
  $('top').textContent = `ФОНАРИК (F): ${lamp.intensity ? 'ВКЛ' : 'ВЫКЛ'}${P.suit ? ` | КОСТЮМ ${Math.round(P.energy)}%` : ''}`;
}
G.init = () => {
  ren = new T.WebGLRenderer({antialias: true}); ren.setSize(innerWidth, innerHeight); document.body.prepend(ren.domElement);
  scene = new T.Scene(); scene.background = new T.Color(0x56605f); scene.fog = new T.Fog(0x56605f, 10, 70);
  cam = new T.PerspectiveCamera(75, innerWidth / innerHeight, .1, 200);
  G.scene = scene; G.hemi = new T.HemisphereLight(0xbbc8cc, 0x222018, .75); scene.add(G.hemi);
  lamp = new T.SpotLight(0xfff2cc, 0, 30, .5, .4); scene.add(lamp, lamp.target);
  build(null);
  onresize = () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); };
  onkeydown = e => {
    keys[e.code] = true; if (!playing || e.repeat) return;
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyF') lamp.intensity = lamp.intensity ? 0 : 1.6;
    if (e.code === 'KeyE') use();
    if (e.code === 'KeyR') reload();
    const w = e.code === 'KeyG' ? 0 : +e.code.replace('Digit', '');
    if (/Digit[0-3]|KeyG/.test(e.code) && P.have.includes(w)) { W.weapon = w; W.held = null; }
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
  for (const id of ['sens', 'vol']) {
    try { const v = localStorage.getItem(SAVE + id); if (v) $(id).value = v; } catch (e) {}
    $(id).oninput = () => { try { localStorage.setItem(SAVE + id, $(id).value); } catch (e) {} };
  }
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (playing) update(dt);
    else if ($('resume').hidden) { cam.position.set(Math.sin(now / 9000) * 9, 9, 5); cam.lookAt(0, 2, -35); }
    ren.render(scene, cam); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
return G;
})();
