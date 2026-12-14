import * as T from "three";
import { part, oval, bake, group, turn } from "./art.js";
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function layout(seed) {
  let r = random(seed),
    phase = r() * 6,
    len = 94 + Math.floor(r() * 22),
    river = Math.floor(len * 0.65);
  let road = (d) =>
    Math.sin(d * 0.14 + phase) *
    Math.min(4, Math.max(0, d * 0.23)) *
    Math.min(1, Math.max(0, Math.abs(d - river) - 2) / 6);
  let nodes = [0, 12, 25, 40, 55, river + 9, len - 11, len].map((d, i) => [
    road(d),
    -d,
    i,
  ]);
  let enemies = [];
  for (let [x, z, i] of nodes.slice(1)) {
    let types = [
      [0, 6, 0],
      [1, 2, 3],
      [8, 6, 6],
      [4, 7, 5, 0],
      [9, 1, 3],
      [7, 2, 4],
      [10],
    ][i - 1];
    types.forEach((t, j) =>
      enemies.push([
        x + (j ? (j % 2 ? 1 : -1) * (2 + r() * 2) : 0),
        z - r() * 2,
        t,
      ]),
    );
  }
  return { road, river, len, enemies, nodes };
}
const bark = 0x824626,
  cream = 0xffe6a3,
  gold = 0xffba24,
  red = 0xc23a22;
function hut(g, c) {
  for (let i = 0; i < 8; i++)
    part(g, i % 2 ? 0xa35b2d : 0xc57939, 0, 0.2 + i * 0.34, 0, 4.2, 0.33, 3.8);
  for (let s of [-1, 1]) {
    part(g, c, 1.26 * s, 3.38, 0, 3.28, 0.27, 4.83, undefined, -s * 0.595);
    for (let i = 0; i < 8; i++)
      part(
        g,
        0x793620,
        s * 1.28,
        3.48,
        i * 0.6 - 2.1,
        3.2,
        0.07,
        0.07,
        undefined,
        -s * 0.595,
      );
    part(
      g,
      cream,
      1.27 * s,
      3.4,
      2.44,
      3.65,
      0.21,
      0.17,
      undefined,
      -s * 0.595,
    );
    part(g, 0x174854, 1.29 * s, 1.55, 1.93, 0.84, 1.18, 0.11);
    for (let i of [-1, 0, 1]) {
      part(g, cream, 1.29 * s + i * 0.41, 1.55, 2, 0.079, 1.24, 0.12);
      part(g, cream, 1.29 * s, 1.55 + i * 0.57, 2, 1.01, 0.1, 0.12);
    }
    part(g, red, s * 1.29, 2.33, 2, 0.4, 0.4, 0.11, undefined, 0.785);
  }
  for (let i = 0; i < 6; i++)
    part(g, bark, 0, 2.8 + i * 0.25, 0, 4 - i * 0.64, 0.26, 4);
  part(g, 0x53302a, 0, 1, 2, 1, 2, 0.12);
  part(g, gold, 0.3, 1, 2.1, 0.14, 0.14, 0.14);
  part(g, cream, 1.37, 4, -0.78, 0.6, 1.72, 0.6);
  part(g, bark, 1.37, 4.9, -0.78, 0.8, 0.24, 0.8);
}
export function world(scene, seed) {
  let w = layout(seed),
    r = random(seed),
    root = group(scene),
    { road, len, river } = w;
  let map = new T.PlaneGeometry(60, len + 44, 100, (len + 44) * 2);
  map.rotateX(-Math.PI / 2);
  map.translate(0, 0, -len / 2);
  let pos = map.attributes.position,
    cols = [];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      d = -pos.getZ(i),
      a = Math.abs(x),
      v = Math.abs(x - road(d)),
      bank = Math.abs(d - river);
    let path =
      v < 1.6 + 0.32 * Math.sin(d) + r() * 0.36 ||
      (Math.abs(x + road(d) * 1.6) < 1 && d > 15 && d < 55);
    pos.setY(
      i,
      bank < 2.8
        ? -0.67
        : Math.max(0, a - 10) * (0.29 + 0.15 * Math.sin(0.53 * d + x)) - 0.035,
    );
    let c = new T.Color(
      bank < 3.4 ? 0xe4bc69 : path ? 0xe5ab60 : a > 10 ? 0x619343 : 0x91bd39,
    );
    c.multiplyScalar(
      0.94 +
        0.09 * r() +
        0.085 * Math.sin(x * 1.4 + d * 0.8) +
        0.065 * Math.cos(d * 0.4),
    );
    cols.push(c.r, c.g, c.b);
  }
  map.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  map.computeVertexNormals();
  let ground = new T.Mesh(
    map,
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  ground.receiveShadow = true;
  root.add(ground);
  let geo = group(root);
  part(geo, 0x20bbcb, 0, -0.21, -river, 57, 0.16, 5.6);
  for (let i = 0; i < 110; i++)
    part(
      geo,
      0x97eee1,
      r() * 32 - 16,
      -0.122,
      -river + r() * 5 - 2.5,
      r() * 1.7,
      0.01,
      0.055,
    );
  for (let i = -6; i <= 6; i++)
    part(
      geo,
      i % 2 ? bark : 0xb76f32,
      0,
      0.01,
      -river + i * 0.5,
      4 + r() * 0.2,
      0.14,
      0.47,
    );
  for (let s of [-1, 1]) {
    for (let i = -3; i <= 3; i += 2)
      part(geo, bark, s * 2, 0.48, -river + i, 0.18, 1, 0.18);
    part(geo, cream, s * 2, 0.82, -river, 0.13, 0.14, 6.6);
    for (let i = 0; i < 3; i++) {
      let h = group(geo, s * (i === 2 ? 9 : 7), 0, [1, -7, -len - 3][i]);
      h.rotation.y = -s * 0.48;
      hut(h, [red, 0x237879, red][i]);
    }
    for (let i = 3; i < 15; i++)
      turn(
        geo,
        bark,
        s * i * 0.69,
        0,
        -len - 5,
        [
          [0.35, 0],
          [0.35, 2 + r()],
          [0, 3.3],
        ],
        7,
      );
    for (let i of [6, len + 4]) {
      part(geo, bark, s * 3, 1.9, -i, 0.21, 4, 0.21);
      part(geo, red, s * 3, 3, -i, 0.98, 1.67, 0.1);
      part(geo, gold, s * 3, 3, -i, 0.55, 0.55, 0.14, undefined, 0.785);
    }
  }
  bake(geo);
  function scatter(n, model, loc, shadow = true) {
    let tmp = new T.Group();
    model(tmp);
    let base = bake(tmp),
      chunks = new Map(),
      o = new T.Object3D();

    for (let i = 0; i < n; i++) {
      let [x, d, k, y = 0] = loc(i);
      if (!k || Math.abs(d - river) < 3) continue;
      o.position.set(x, y, -d);
      o.scale.setScalar(k);
      o.rotation.y = r() * 6;
      o.updateMatrix();
      let zone = Math.floor(d / 16);
      if (!chunks.has(zone)) chunks.set(zone, []);
      chunks.get(zone).push(o.matrix.clone());
    }
    return Array.from(chunks, ([zone, transforms]) => {
      let mesh = new T.InstancedMesh(
        base.geometry,
        base.material,
        transforms.length,
      );
      transforms.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.userData.center = zone * 16 + 8;
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    });
  }
  for (let j = 0; j < 3; j++)
    scatter(
      80,
      (g) => {
        turn(
          g,
          j ? 0xfff2d5 : bark,
          0,
          0,
          0,
          [
            [0.26, 0],
            [0.13, 3],
            [0.08, 4],
          ],
          7,
        );
        for (let i = 0; i < 7; i++)
          part(
            g,
            0x57413a,
            0,
            0.36 + i * 0.39,
            0,
            0.38 - i * 0.02,
            0.09,
            0.28,
          ).rotation.y = i;
        for (let s of [-1, 1])
          part(
            g,
            bark,
            0.52 * s,
            2.6,
            0,
            0.114,
            1.8,
            0.14,
            undefined,
            -s * 0.71,
          );
        for (let i = 0; i < 11; i++)
          oval(
            g,
            [0x397936, 0x68a520, 0x97c932, 0xc0db37, 0xf2bc24][
              Math.min(4, Math.floor(i / 3) + (j === 2 ? 1 : 0))
            ],
            Math.cos(i * 2.4) * (1.55 - i * 0.116),
            3 + i * 0.24,
            Math.sin(i * 2.4) * (1.55 - i * 0.116),
            2.6,
            2.45,
            2.56,
          );
      },
      () => {
        let x = (r() < 0.5 ? -1 : 1) * (9.8 + r() * 10),
          d = r() * (len + 23) - 9;
        return [x, d, 0.64 + r() * 0.68, (Math.abs(x) - 10) * 0.24];
      },
    );
  function meadow() {
    let x = r() * 21 - 10.5,
      d = r() * (len + 14) - 7;
    return [x, d, Math.abs(x - road(d)) < 2 ? 0 : 0.46 + r()];
  }
  let grass = scatter(
    3200,
    (g) => {
      for (let i = -1; i <= 1; i++)
        part(
          g,
          i ? 0x6da51c : 0xc2dc3a,
          i * 0.095,
          0.14,
          0,
          0.062,
          0.36,
          0.045,
          undefined,
          -i * 0.45,
        );
    },
    meadow,
    false,
  );
  scatter(
    850,
    (g) => {
      for (let i = 0; i < 4; i++)
        part(g, 0xfffcec, 0, 0.22, 0, 0.29, 0.03, 0.066).rotation.y = i * 0.785;
      oval(g, gold, 0, 0.27, 0, 0.12, 0.1, 0.12);
    },
    meadow,
    false,
  );
  scatter(
    260,
    (g) => oval(g, 0x978983, 0, 0.14, 0, 0.7, 0.66, 0.86),
    () => [Math.sign(r() - 0.5) * (8 + r() * 4), r() * len, r() + 0.47],
  );

  let tower = group(root, -10, 0, -34);
  turn(
    tower,
    cream,
    0,
    0,
    0,
    [
      [2.1, 0],
      [1.27, 5.3],
    ],
    10,
  );
  turn(
    tower,
    red,
    0,
    5.1,
    0,
    [
      [1.81, 0],
      [0, 2.1],
    ],
    10,
  );
  for (let i = 0; i < 4; i++)
    turn(
      tower,
      bark,
      0,
      i * 1.41,
      0,
      [
        [2.16 - i * 0.22, 0],
        [2.16 - i * 0.22, 0.15],
      ],
      10,
    );
  part(tower, bark, 0, 1, 1.97, 1.17, 2, 0.19);
  bake(tower);
  let sails = group(root, -10, 4.52, -31.97);
  for (let i = 0; i < 4; i++) {
    let blade = group(sails);
    blade.rotation.z = (i * Math.PI) / 2;
    part(blade, bark, 0, 1.84, 0, 0.19, 3.8, 0.18);
    part(blade, cream, 0.52, 2.36, 0, 0.89, 2.59, 0.08);
    for (let j = 0; j < 5; j++)
      part(blade, bark, 0.52, 1.1 + j * 0.63, 0.06, 1, 0.087, 0.07);
  }
  oval(sails, gold, 0, 0, 0, 0.77, 0.77, 0.77);
  bake(sails);
  scatter(
    690,
    (g) => {
      part(g, 0xe8a537, 0, 0.48, 0, 0.04, 0.96, 0.04);
      oval(g, 0xffd24b, 0, 1, 0, 0.17, 0.48, 0.16, 0.17);
    },
    () => [5.7 + r() * 4, 31 + r() * 14, 0.67 + r() * 0.49],
    false,
  );
  return { ...w, root, grass, sails };
}
