'use strict';
// Глава 1 «Прибытие и Карантин». Уровень идёт вдоль оси -Z.
function CHAPTER1(G, cp) {
  const W = G.world, P = G.player, box = G.box;
  const decor = (...a) => { const s = box(...a); W.solids.splice(W.solids.indexOf(s), 1); return s; };
  const wall = (z, x, gap, c = 0x59524a) => {
    const l = x - gap / 2 + 12, r = 12 - x - gap / 2;
    box(-12 + l / 2, 0, z, l, 5, 1, c); box(12 - r / 2, 0, z, r, 5, 1, c);
  };
  const med = (x, z) => G.item('Аптечка', x, .3, z, 0x33cc55, e => { P.hp = Math.min(100, P.hp + 30); G.sound(800, .2, 'sine'); G.remove(e); });
  const bat = (x, z) => G.item('Батарея костюма', x, .3, z, 0xffaa00, e => { P.armor = Math.min(100, P.armor + 25); G.sound(1000, .2, 'sine'); G.remove(e); });
  function gun(label, w, x, z) { if (!P.have.includes(w)) G.item(label, x, .9, z, 0xffdd44, e => { G.give(w); G.sound(600, .2); G.remove(e); }); }
  const zone = (z, n, text) => W.triggers.push({z, fn: () => { G.checkpoint(n); G.say('СВЯЗНОЙ', text); }});

  // Земля, границы и город за ними
  decor(0, -.2, -122, 25, .2, 268, 0x3b3d3a);
  box(-12.5, 0, -122, 1, 5, 268); box(12.5, 0, -122, 1, 5, 268);
  box(0, 0, 11.5, 26, 5, 1); box(0, 0, -256.5, 26, 5, 1);
  for (let i = 0; i < 40; i++) {
    const h = 8 + (i * 7) % 13;
    decor((i % 2 ? 1 : -1) * (19 + i % 5), 0, 10 - i * 7, 8, h, 6, i % 3 ? 0x4a4f52 : 0x5c5248);
  }

  const sky = (geo, color, x, y, z) => { const m = new G.T.Mesh(geo, new G.T.MeshBasicMaterial({color, fog: false})); m.position.set(x, y, z); W.group.add(m); return m; };
  sky(new G.T.CylinderGeometry(3, 20, 190, 6), 0x1d2a33, -55, 95, -340); sky(new G.T.BoxGeometry(1, 180, 1), 0x66ccee, -55, 95, -325);
  [-22, 24].forEach(x => { decor(x, 0, -60, 2.5, 26, 2.5, 0x59524a); W.blink.push(sky(new G.T.SphereGeometry(.4), 0xff3322, x, 27, -60)); });
  [-9, 9].forEach(x => W.blink.push(sky(new G.T.SphereGeometry(.5), 0xffeeaa, x, 7.8, -8)));
  // Зона 1: вагон, площадь, переулок
  box(-2, 0, 5, .3, 3, 10, 0x2f4a48); box(2, 0, 5, .3, 3, 10, 0x2f4a48); box(0, 0, 9.5, 4, 3, .3, 0x2f4a48);
  [-9, 9].forEach(x => { box(x, 0, -8, .4, 7, .4, 0x222222); decor(x, 7, -8, 1.2, .6, .6, 0xffffcc); });
  [[-4, -12], [3, -18], [-7, -24]].forEach(([x, z]) => box(x, 0, z, 3, 1.6, 1.2, 0x55584f));
  wall(-32, -9, 3); box(-7, 0, -41, .5, 4, 17);
  wall(-50, -9, 3, 0x6b5340);
  if (cp < 1) {
    G.enemy('soldier', 7, -26); G.enemy('soldier', 10, -20);
    W.triggers.push({z: -2, fn: () => G.say('СИСТЕМА', 'Внимание, граждане. Объявлен карантин. Оставайтесь на местах.', '#fa0')});
    W.triggers.push({z: -12, fn: () => G.say('СВЯЗНОЙ', 'Не геройствуй, ты без оружия. Переулок слева, беги!')});
  }

  // Зона 2: конспиративная квартира
  zone(-51, 1, 'Ты на месте. Забери костюм и монтировку, потом ломай доски в подвал.');
  box(0, 0, -68, 5, .7, 2, 0x6e4c2c);
  if (cp < 2) G.item('Костюм ХЭВ-7', -2, 1, -68, 0xff8800, e => { P.suit = true; P.armor = 50; [400, 500, 600, 800].forEach((f, i) => setTimeout(() => G.sound(f, .35, 'sine', .5), i * 180)); G.say('СИСТЕМА', 'Костюм ХЭВ-7 активирован. Жизненные показатели в норме.', '#fa0'); G.remove(e); gun('Монтировка', 1, 1.5, -68); }); med(8, -75);
  wall(-90, 0, 3, 0x6b5340);
  if (cp < 2) { const b = box(0, 0, -90, 3, 5, .4, 0x9a7038); b.fragile = true; b.hp = 40; }
  [[-6, -80], [-5, -80], [7, -60]].forEach(([x, z]) => G.prop('crate', x, z));

  // Зона 3: затопленный коллектор
  zone(-92, 2, 'Коллектор обесточен, включай фонарик. Нагрузи плиту двумя ящиками и крути вентиль.');
  decor(0, .01, -115, 24, .02, 49, 0x17333a);
  box(-5, 0, -108, 14, 4, 1, 0x3a4240); box(5, 0, -122, 14, 4, 1, 0x3a4240);
  decor(5, .04, -132, 3, .05, 3, 0xccaa00); med(-10, -115); bat(10, -100);
  wall(-140, 0, 4, 0x3a4240);
  if (cp < 3) {
    const door = box(0, 0, -140, 4, 5, .6, 0x8a3b22);
    [[-9, -100], [9, -126]].forEach(([x, z]) => G.prop('crate', x, z).hp = Infinity);
    G.item('Вентиль', -4, 1.2, -138.8, 0xdd2222, e => {
      const n = W.props.filter(c => c.type === 'crate' && Math.abs(c.p.x - 5) < 1.8 && Math.abs(c.p.z + 132) < 1.8).length;
      if (n < 2) return G.say('СИСТЕМА', `Нет давления. Ящиков на плите: ${n} из 2.`, '#fa0');
      G.remove(door); G.remove(e); G.sound(70, 1.5, 'sawtooth');
      G.say('ПАТРУЛЬ', 'Движение в коллекторе, высылаем сканеры!', '#f44');
      [-6, 6].forEach(x => G.enemy('drone', x, -126).seen = true);
    });
  }

  // Зона 4: сортировочный двор
  zone(-142, 3, 'Бери пистолет и манипулятор. Вставь две энергоячейки в генератор у ворот.');
  gun('Пистолет', 2, -2, -145); gun('Грави-манипулятор', 0, 2, -145);
  [[-6, -158], [5, -168], [-3, -180]].forEach(([x, z]) => box(x, 0, z, 4, 1.5, 1.5, 0x35566a));
  wall(-200, 0, 6);
  if (cp < 4) {
    const gate = box(0, 0, -200, 6, 5, .6, 0x70757a);
    box(4, 0, -195, 2, 1.4, 2, 0x886611);
    G.prop('cell', -10, -175); G.prop('cell', 10, -188);
    [[-8, -176], [6, -184], [0, -190]].forEach(([x, z]) => G.enemy('soldier', x, z));
    G.enemy('turret', -9, -192); G.enemy('turret', 9, -172);
    [[7, -174], [-7, -188], [3, -165]].forEach(([x, z]) => G.prop('red', x, z));
    [[-2, -150], [0, -150], [2, -153]].forEach(([x, z]) => G.prop('crate', x, z));
    G.prop('barrel', 8, -150); med(-11, -165); bat(11, -160);
    let power = 0;
    W.tick = () => {
      const c = W.props.find(o => o.type === 'cell' && Math.hypot(o.p.x - 4, o.p.z + 195) < 2.2);
      if (!c) return;
      G.remove(c); G.sound(900, .5, 'sine', .6);
      G.say('СИСТЕМА', `Генератор: ${++power} из 2.`, '#fa0');
      if (power === 2) G.remove(gate);
    };
  }
  const dark = () => {
    const d = P.p.z < -90 && P.p.z > -140;
    G.hemi.intensity = d ? .25 : 1.1; G.sun.intensity = d ? 0 : .6; G.scene.background.set(d ? 0x050808 : 0x56605f); G.scene.fog.color.copy(G.scene.background);
    requestAnimationFrame(() => G.world === W && dark());
  };
  dark();

  // Зона 5: блокпост и катер
  if (cp < 4) { const s = decor(-5, .45, -154, 14, .02, .02, 0xff0000); s.mesh.material.emissive.set(0xff0000); s.mesh.raycast = () => {}; W.lasers.push({s, z: -154, x1: -12, x2: 2}); G.prop('red', -4, -151); }
  zone(-202, 4, 'Последний блокпост. Возьми винтовку, катер ждёт в канале.');
  gun('Импульсная винтовка', 3, 0, -205); gun('Дробовик Патруля', 4, 2.5, -205); med(-10, -204); bat(10, -204);
  [[-7, -216], [0, -222], [7, -216]].forEach(([x, z]) => box(x, 0, z, 3, 1.5, 1.2, 0x55584f));
  [[-5, -230], [5, -230]].forEach(([x, z]) => G.prop('red', x, z));
  decor(0, .02, -250, 24, .02, 12, 0x1d5360);
  let fought = false;
  W.triggers.push({z: -209, fn: () => {
    fought = true;
    G.say('ПАТРУЛЬ', 'Элитный отряд на позиции. Огонь на поражение!', '#f44');
    [-9, -4, 0, 4, 9].forEach((x, i) => { const s = G.enemy('soldier', x, -234 - i % 2 * 5); s.hp = 90; s.seen = true; });
  }});
  G.item('Катер-глиссер', 0, .4, -248, 0xbbbbaa, e => {
    if (!fought || W.enemies.some(o => o.type === 'soldier')) return G.say('СВЯЗНОЙ', 'Сначала зачисти блокпост!');
    G.remove(e); G.say('СВЯЗНОЙ', 'Уходим! Глава 1 пройдена. Впереди Каналы, Глава 2 (в разработке).');
    setTimeout(() => document.exitPointerLock(), 5000);
  }).mesh.scale.set(5, 1.5, 7);

  const [x, z] = [[0, 6], [-9, -53], [0, -93], [0, -143], [0, -203]][cp];
  P.p.set(x, .9, z);
}
