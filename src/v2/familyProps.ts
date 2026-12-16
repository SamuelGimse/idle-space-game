import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';

import type {
  LifePose,
} from './family.ts';

// Small stage props are made once per ship view. The saved ship clock drives every movement.
export function familyProps() {
  const group = new Group();
  group.name = 'Family activities';
  const box = new BoxGeometry(),
    ball = new SphereGeometry(0.5, 14, 10),
    disc = new CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2),
    ring = new TorusGeometry(0.44, 0.06, 6, 20),
    cone = new ConeGeometry(0.5, 1, 4).rotateZ(-Math.PI / 2);
  const paints = new Map<number, MeshStandardMaterial | MeshBasicMaterial>();
  function part(
    parent: Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    geo: BufferGeometry = box,
    lit = false,
  ) {
    const key = lit ? -color : color;
    let m = paints.get(key);
    if (!m) {
      m = lit
        ? new MeshBasicMaterial({ color })
        : new MeshStandardMaterial({ color, roughness: 0.67 });
      paints.set(key, m);
    }
    const item = new Mesh(geo, m);
    item.scale.set(w, d, h);
    item.position.set(x, y, z);
    item.castShadow = !lit;
    parent.add(item);
    return item;
  }
  const stage = () => {
    const g = new Group();
    group.add(g);
    return g;
  };
  const tea = stage(),
    book = stage(),
    football = stage(),
    flight = stage(),
    mat = stage(),
    toys = stage(),
    garden = stage(),
    pencil = stage(),
    soap = stage(),
    show = stage(),
    yarn = stage(),
    tub = stage(),
    notes = stage(),
    bun = stage(),
    medals = stage(),
    recording = stage(),
    friend = stage();
  medals.name = 'First delivery medals';
  recording.name = 'Ellie’s flight recorder';
  for (let j = 0; j < 6; j++) {
    const token = new Group();
    medals.add(token);
    part(token, 0xc58c44, 0, 0, 0, 4.5, 4.5, 1.2, disc);
    part(token, 0xffdd84, 0, 0, 0.7, 3.7, 3.7, 0.5, ring);
    part(token, 0x2b5669, 0, 0, 0.65, 1.6, 1.6, 0.5, disc);
    token.position.set(22 + (j % 3) * 5, 2 - 5 * Math.floor(j / 3), 3);
  }
  part(recording, 0x122c3d, 142, -21, 17, 2, 15, 10);
  part(recording, 0x22617a, 140.8, -21, 17, 0.5, 13, 8, box, true);
  for (let j = 0; j < 5; j++)
    part(recording, 0x9ef6ef, 140.4, -25 + 2 * j, 17, 0.4, 1, 2, disc, true);
  const cream = 0xe7cda1,
    navy = 0x293444,
    honey = 0xe3a443,
    sage = 0x509982,
    red = 0xa34731;
  const cups = [stage(), stage()];
  for (const [i, cup] of cups.entries()) {
    part(cup, i ? honey : 0x241e1e, 0, 0, 0, 4, 4, 4, disc);
    part(cup, 0x663e2c, 0, 0, 2.04, 3.4, 3.4, 0.22, disc);
    part(cup, i ? honey : 0x171717, 2, 0, 0, 3, 3, 3, ring).rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    const page = part(book, cream, s * 3, 0, 0, 6, 8, 0.77);
    page.rotation.y = -s * 0.24;
    for (let n = 0; n < 4; n++)
      part(book, navy, s * 3, 2.6 - n * 1.62, 0.5, 3.8, 0.32, 0.24).rotation.y = -s * 0.24;
    part(bun, cream, s * 1.52, 0, 9, 1.6, 1.43, 5.81, ball).rotation.y = s * 0.17;
    part(bun, 0x291a19, s * 1.21, -1.93, 6.2, 0.66, 0.6, 0.72, ball);
    part(friend, 0x85ddbd, s, 0, 3.4, 0.53, 0.52, 4, disc);
    part(friend, 0xd2ffad, s, -0.2, 5.6, 1.4, 1.4, 1.4, ball, true);
  }
  part(bun, cream, 0, 0, 5.7, 5, 4.4, 4.3, ball);
  part(bun, 0xb38c64, 0, 0, 2, 4.7, 4.3, 5, ball);
  part(friend, sage, 0, 0, 0, 5, 4, 5, ball);
  part(tea, 0x805437, 75, -1, 10, 13, 17, 2.2);
  for (const x of [65, 85]) {
    part(tea, 0x75432a, x, -2, 8, 8, 9, 2, disc);
    part(tea, navy, x, -2, 4, 3, 3, 8, disc);
  }
  for (const x of [71.6, 78.4]) {
    part(tea, cream, x, -1, 12.5, 5.8, 5.8, 2.1, disc);
    part(tea, 0xb64c2e, x, -1, 13.62, 4.7, 4.7, 0.35, disc);
    part(tea, honey, x, -1, 14, 3, 2, 0.6).rotation.z = 0.53;
  }
  part(tea, 0x414b4c, 75, -1, 5, 3, 4, 9, disc);
  part(football, cream, 0, 0, 0, 6.4, 6.4, 6.4, ball);
  for (const s of [-1, 1]) {
    part(football, navy, 0, 0, s * 2.83, 3, 3, 1.32, ball);
    part(football, navy, s * 2.83, 0, 0, 1.32, 3, 3, ball);
  }
  for (const s of [-1, 1])
    part(flight, cream, 0, s * 1.41, 0, 10, 4, 1.6, cone).rotation.z = -s * 0.35;
  for (let n = 0; n < 5; n++)
    part(mat, n % 2 ? sage : honey, 14 + n * 8, 1, 2.48, 6, 7, 0.23, ring);
  for (let i = 0; i < 3; i++) {
    part(toys, [red, sage, honey][i] ?? navy, 5 * i, 0, 2, 4.55, 4.6, 4, box).rotation.z = 0.08 * i;
    part(soap, 0xb5e8eb, 0, 0, 0, 3, 3, 3, ring, true);
    part(notes, 0xffd880, 0, 0, 0, 2.4, 2.4, 2.4, ball, true);
    part(notes, cream, 0.95, 0, 2, 0.48, 0.48, 4, disc, true);
  }
  part(toys, navy, 0, 0, 5.7, 3.5, 3.6, 3.43, box);
  part(toys, honey, 0, 0, 9, 3.4, 3.6, 3.19, box);
  part(pencil, cream, 0, 0, 0, 10, 7, 0.42);
  for (let i = 0; i < 4; i++)
    part(
      pencil,
      [red, sage, navy, honey][i] ?? red,
      i * 1.8 - 3,
      0,
      0.5,
      0.75,
      4,
      0.48,
    ).rotation.z = 0.39 * i;
  part(garden, sage, 0, 0, 0, 5.73, 5.72, 6, disc);
  part(garden, 0x78ab91, 3.7, 0, 1, 1.6, 1.67, 6, disc).rotation.y = 0.92;
  part(tub, 0x8b9894, -22, -9, 9, 11, 7, 8);
  part(tub, 0x477981, -22, -9, 13.1, 9.6, 5.88, 0.4);
  part(show, navy, 105, -25, 13, 20, 5, 17);
  part(show, 0x477aa2, 105, -23, 17, 17, 8, 1, box, true).rotation.x = -0.82;
  const star = part(show, 0xffda86, 105, -21.8, 18, 4, 3.7, 3.7, ball, true);
  part(yarn, 0xb35a58, 0, 0, 0, 5.2, 5.2, 5.2, ball);
  const visible = (p: LifePose) => p.act !== 'walk';
  return {
    group,
    update(f: LifePose, e: LifePose, time: number, adult: Group, child: Group, trips = 0) {
      const t = e.phase,
        a = e.act;
      for (const g of group.children) g.visible = false;
      function at(g: Group, x: number, y: number, z: number) {
        g.visible = true;
        g.position.set(x, y, z);
      }
      function held(g: Group, p: LifePose, z: number, r = 6) {
        at(g, p.x + Math.sin(p.heading) * r, p.y - Math.cos(p.heading) * r, p.z + z);
        g.rotation.z = p.heading;
      }
      function hand(prop: Group, who: Group, pose: LifePose) {
        const grip = who.getObjectByName('Grip');
        if (!grip) return;
        const pos = group.worldToLocal(grip.getWorldPosition(new Vector3()));
        at(prop, pos.x, pos.y, pos.z);
        prop.rotation.z = pose.heading;
      }
      for (const [i, cup] of cups.entries()) {
        const q = i ? e : f;
        if (q.act === 'drink' || q.act === 'teddy-tea') hand(cup, i ? child : adult, q);
      }
      tea.visible = f.place === 'table' || e.place === 'stool';
      if (f.act === 'read') held(book, f, 22, 10.5);
      else if (a === 'read') held(book, e, 9);
      if (a === 'football') {
        const k = (t % 3) / 3;
        at(
          football,
          21 + 18 * Math.sin(Math.PI * k),
          2,
          5.28 + Math.abs(Math.sin(4 * Math.PI * k)) * 2,
        );
        football.rotation.y = 6 * Math.sin(Math.PI * k);
      }
      if (a === 'paper-plane') {
        const k = (t % 3.3) / 3.3;
        at(
          flight,
          e.x + 34 * Math.sin(Math.PI * k),
          -4 + 10 * Math.sin(k * Math.PI * 2),
          14 + 14 * Math.sin(Math.PI * k),
        );
        flight.rotation.z = Math.PI * k;
      }
      if (a === 'draw') {
        at(pencil, -34, 31, 15.1);
        pencil.rotation.z = 0.2 * Math.sin(t * 3);
      }
      mat.visible = a === 'hopscotch';
      if (a === 'teddy-tea' || e.at === 410 || e.at === 318 || e.at === 1452)
        at(bun, e.x + 7, e.y - 4, e.z + 1);
      if (a === 'bubbles') {
        soap.visible = true;
        soap.children.forEach((bubble, i) => {
          const k = (t * 0.48 + i / 3) % 1;
          bubble.position.set(e.x + Math.sin(k * 6 + i) * 5, e.y - 6 - k * 8, 16 + k * 23);
          bubble.scale.setScalar(1 + k * 4);
        });
      }
      if (a === 'sing' || a === 'dance' || e.at === 1329) {
        notes.visible = true;
        notes.children.forEach((n, i) => {
          const k = (t * 0.7 + Math.floor(i / 2) / 3) % 1;
          n.position.set(
            e.x + 7 + 6 * k + (i % 2),
            e.y + 5 * Math.sin(k * 5),
            18 + 13 * k + 2 * (i % 2),
          );
        });
      }
      if (e.at === 940 && a === 'inspect' && trips) {
        medals.visible = true;
        medals.children.forEach((token, i) => {
          token.visible = i < trips;
          token.rotation.y = 0.32 * Math.sin(time * 2 + i);
        });
      }
      if (e.at === 410 && a === 'point') {
        recording.visible = true;
        recording.children
          .slice(2)
          .forEach((bar, i) => (bar.scale.z = 2 + 4 * Math.abs(Math.sin(time * 2 + i))));
      }
      if (a === 'build' || f.at === 990 || f.at === 1018) {
        at(toys, 28, -1, 2.7);
        toys.children.forEach((b, i) => (b.visible = i < 3 || i < 3 + (t % 5)));
      }
      if (a === 'water' || a === 'plant' || a === 'pick' || e.at === 524) {
        hand(garden, child, e);
        garden.rotation.y = 0.63 + 0.5 * Math.sin(time * 2);
      }
      if (e.at === 1288 || e.at === 1307 || e.at === 1329 || (e.day > 1 && e.at === 205))
        held(friend, e, 9.6 + Math.sin(time * 4), 4.5);
      if (f.act === 'knit' || e.at === 1200)
        at(yarn, -31 + (e.day === 1 ? 42 : 19) * Math.abs(Math.sin(t * 0.3)), 5, 5);
      if (e.at === 430 && visible(e)) at(yarn, e.x + 8, e.y, 3);
      tub.visible = f.act === 'wash' || a === 'wash';
      show.visible = f.act === 'film' || a === 'film';
      star.position.x = 105 + 5 * Math.sin(time * 1.8);
    },
    dispose() {
      for (const g of [box, ball, disc, ring, cone]) g.dispose();
      for (const m of paints.values()) m.dispose();
    },
  };
}
