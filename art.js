import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const group = (p, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
};
const box = new T.BoxGeometry(),
  stone = new T.DodecahedronGeometry(0.5),
  cache = new Map(),
  mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    flatShading: true,
  });
export function part(p, c, x, y, z, w, h, d, shape = box, r = 0) {
  let m = new T.Mesh(shape);
  m.userData.color = c;
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.z = r;
  p.add(m);
  return m;
}
export const oval = (...a) => part(...a.slice(0, 8), stone, a[8]);
export function turn(p, c, x, y, z, profile, n = 12) {
  let k = profile + "_" + n;
  if (!cache.has(k))
    cache.set(
      k,
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        n,
      ),
    );
  return part(p, c, x, y, z, 1, 1, 1, cache.get(k));
}
export function bake(g) {
  let list = [];
  g.updateWorldMatrix(true, true);
  let inv = g.matrixWorld.clone().invert();
  g.traverse((m) => {
    if (!m.isMesh) return;
    let a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    a.deleteAttribute("uv");
    let col = new T.Color(m.userData.color),
      v = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < v.length; i += 3) col.toArray(v, i);
    a.setAttribute("color", new T.BufferAttribute(v, 3));
    list.push(a);
  });
  g.clear();
  let mesh = new T.Mesh(mergeGeometries(list), mat);
  g.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const gold = 0xffbb39,
  iron = 0x46516a,
  light = 0xdce9ee,
  dark = 0x342034,
  wood = 0x794329;
export function actor(p, a, type = -1) {
  let root = group(p),
    body = group(root),
    l = type >= 0,
    b = type >= 8,
    hat = a.helm,
    skin = l
      ? [
          0x73ad44, 0x68b875, 0x3e9978, 0x96ba40, 0x6889bb, 0xce5834, 0x87ca52,
          0x556b63, 0xbd4937, 0x414fa2, 0x267d65,
        ][type]
      : [0xffac69, 0xb66744, 0xffcb94][a.face],
    cloth = l ? (b ? 0xbf2143 : 0x763831) : a.color,
    hair = a.hair || dark,
    metal = a.armor || iron;
  let torso = group(body);
  turn(torso, cloth, 0, 0, 0, [
    [0, 0.44],
    [0.46, 0.45],
    [0.33, 0.79],
    [a.female ? 0.39 : 0.49, 1.18],
    [0.29, 1.34],
    [0, 1.35],
  ]).scale.z = 0.76;
  oval(torso, metal, 0, 1.06, 0, 0.98, 0.59, 0.72);
  turn(torso, wood, 0, 0.71, 0, [
    [0.35, 0],
    [0.4, 0.02],
    [0.4, 0.14],
    [0.35, 0.15],
  ]).scale.z = 0.82;
  part(torso, gold, 0, 0.79, 0.34, 0.17, 0.17, 0.045, undefined, 0.785);
  oval(torso, cloth, 0, 0.86, -0.33, 1.12, 1.32, 0.29).rotation.x = 0.29;
  oval(torso, skin, 0, 1.61, 0.045, 0.84, 0.83, 0.79);
  for (let s of [-1, 1]) {
    oval(torso, skin, s * 0.39, 1.59, 0, 0.17, 0.26, 0.15);
    oval(torso, light, s * 0.155, 1.68, 0.37, 0.22, 0.16, 0.09);
    oval(torso, dark, s * 0.142, 1.68, 0.416, 0.076, 0.114, 0.046);
    part(
      torso,
      l ? dark : hair,
      s * 0.17,
      1.775,
      0.397,
      0.255,
      0.058,
      0.058,
      undefined,
      s * 0.25,
    );
    oval(torso, b ? gold : metal, s * 0.5, 1.21, 0, 0.48, 0.41, 0.69);
    oval(torso, gold, s * 0.5, 1.22, 0.31, 0.095, 0.095, 0.066);
    if (l || hat || b)
      turn(
        torso,
        b ? gold : light,
        s * 0.34,
        1.88,
        0,
        [
          [0.106, 0],
          [0.074, 0.18],
          [0, b ? 0.55 : 0.32],
        ],
        6,
      ).rotation.z = -s * 0.6;
  }
  if (l) {
    oval(torso, skin, 0, 1.53, 0.47, 0.77, 0.44, 0.72);
    oval(torso, 0xffcd76, 0, 1.39, 0.46, 0.66, 0.19, 0.64);
    for (let s of [-1, 1]) {
      oval(torso, dark, s * 0.15, 1.58, 0.765, 0.068, 0.07, 0.06);
      turn(
        torso,
        light,
        s * 0.23,
        1.5,
        0.71,
        [
          [0, -0.17],
          [0.06, 0],
        ],
        6,
      );
    }
    for (let i = 0; i < 5; i++)
      turn(
        torso,
        0xec6a27,
        0,
        1.91 - i * 0.085,
        0.15 - i * 0.14,
        [
          [0.135, 0],
          [0, 0.34],
        ],
        5,
      );
    turn(torso, skin, 0, 0.65, -0.2, [
      [0.27, 0],
      [0.16, 0.65],
      [0, 1.46],
    ]).rotation.x = -1.85;
  } else {
    oval(torso, skin, 0, 1.58, 0.43, 0.19, 0.21, 0.23);
    oval(torso, hair, 0, 1.89, -0.026, 0.96, 0.49, 0.9);
    for (let s of [-1, 1]) {
      oval(torso, hair, s * 0.34, 1.72, -0.06, 0.23, 0.49, 0.47);
      if (a.beard)
        oval(torso, hair, s * 0.121, 1.49, 0.429, 0.38, 0.16, 0.16, s * 0.38);
    }
    if (a.beard) oval(torso, hair, 0, 1.345, 0.28, 0.7, 0.52, 0.45);
    else oval(torso, 0x963c35, 0, 1.46, 0.364, 0.16, 0.045, 0.04);
    if (a.braid)
      for (let i = 0; i < 5; i++)
        oval(
          torso,
          hair,
          0.28,
          1.8 - i * 0.15,
          -0.34,
          0.31 - i * 0.036,
          0.34,
          0.31,
        );
  }
  if (hat || b || type === 7) {
    turn(torso, b ? gold : hat || iron, 0, 1.79, 0, [
      [0.47, 0],
      [0.45, 0.16],
      [0.27, 0.34],
      [0.11, 0.41],
      [0, 0.63],
    ]);
    turn(torso, gold, 0, 1.79, 0, [
      [0.48, 0],
      [0.48, 0.085],
    ]);
    part(torso, gold, 0, 1.97, 0.45, 0.095, 0.29, 0.05);
  }
  bake(torso);
  let legs = [],
    arms = [];
  for (let s of [-1, 1]) {
    let leg = group(body, s * 0.205, 0.56, 0);
    legs.push(leg);
    oval(leg, dark, 0, -0.17, 0, 0.34, 0.49, 0.34);
    oval(leg, a.boot || wood, 0, -0.42, 0.066, 0.36, 0.33, 0.54);
    part(leg, gold, 0, -0.31, 0.016, 0.3, 0.055, 0.32);
    bake(leg);
    let arm = group(body, s * 0.51, 1.15, 0);
    arms.push(arm);
    oval(arm, cloth, 0, -0.17, 0.03, 0.35, 0.47, 0.39);
    oval(arm, a.glove || wood, 0, -0.359, 0.19, 0.32, 0.34, 0.45);
    oval(arm, skin, 0, -0.395, 0.356, 0.27, 0.25, 0.27);
    if (s === 1 && (l ? [2, 7, 10].includes(type) : a.shield)) {
      let disk = turn(arm, a.shield || wood, 0, -0.29, 0.5, [
        [0, 0],
        [0.43, 0.01],
        [0.43, 0.09],
        [0, 0.1],
      ]);
      disk.rotation.x = 1.57;
      oval(arm, gold, 0, -0.29, 0.61, 0.41, 0.41, 0.18);
      for (let i = 0; i < 10; i++)
        oval(
          arm,
          gold,
          0.36 * Math.sin(i * 0.628),
          -0.29 + 0.36 * Math.cos(i * 0.628),
          0.608,
          0.065,
          0.065,
          0.05,
        );
    }
    if (s === -1) {
      let w = group(arm, 0, -0.4, 0.36),
        kind = l ? [0, 1, 0, 2, 3, 4, 0, 5, 4, 3, 5][type] : a.weapon,
        edge = a.edge || light;
      w.rotation.x = 0.4;
      part(w, wood, 0, 0.21, 0, 0.08, kind === 1 ? 2.36 : 0.97, 0.08);
      if (kind === 2) {
        for (let j of [-1, 1]) {
          part(
            w,
            gold,
            0,
            j * 0.36,
            -0.09,
            0.08,
            0.8,
            0.08,
            undefined,
            0,
          ).rotation.x = -j * 0.42;
        }
        part(w, light, 0, 0, -0.25, 0.018, 1.41, 0.018);
      } else if (kind === 3) {
        oval(w, gold, 0, 0.69, 0, 0.46, 0.41, 0.36);
        oval(w, edge, 0, 0.94, 0, 0.41, 0.63, 0.41);
      } else if (kind >= 4) {
        part(w, edge, 0, 0.63, 0, 0.25, 0.38, 0.54);
        if (kind === 4) oval(w, edge, 0, 0.62, 0.31, 0.31, 0.68, 0.37);
        part(w, gold, 0, 0.63, 0, 0.27, 0.4, 0.12);
      } else {
        part(w, gold, 0, 0.21, 0, 0.13, 0.09, 0.49);
        turn(
          w,
          edge,
          0,
          0.23,
          0,
          [
            [0.115, 0],
            [0.096, 1.02],
            [0, 1.35],
          ],
          4,
        ).scale.x = 0.55;
        part(w, 0x86cddd, 0, 0.69, 0, 0.12, 0.76, 0.026);
      }
    }
    bake(arm);
  }
  root.scale.setScalar(
    b ? 1.55 + 0.25 * (type - 8) : type === 7 ? 1.24 : type === 6 ? 0.79 : 1,
  );
  return Object.assign(root, { body, legs, arms });
}
