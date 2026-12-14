import * as T from "three";
import { actor, group, bake, part, oval } from "./art";
import { world } from "./world";
import { colors } from "./data";
export const settings = JSON.parse(
  localStorage.rusView ||
    '{"blood":1,"shake":0.65,"particles":0.8,"quality":1,"scale":1,"opacity":0.88}',
);
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(43, 1, 0.1, 65);
scene.background = new T.Color(0xffe6a1);
scene.fog = new T.FogExp2(0xffefb5, 0.024);
let sun = new T.DirectionalLight(0xffecd0, 2.1);
scene.add(new T.HemisphereLight(0xfffaff, 0xffcb98, 1.88), sun, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  near: 0.2,
  far: 65,
});
sun.shadow.normalBias = 0.035;
renderer.shadowMap.type = T.PCFShadowMap;
let detail = 1;
export function size() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [0.85, 1.28, 1.8][settings.quality]) * detail,
  );
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = settings.quality > 0;
  document.body.style.setProperty("--s", settings.scale);
  document.body.style.setProperty("--o", settings.opacity);
}
onresize = size;
size();
let land,
  hero,
  models = [],
  items = [],
  particles = [],
  shake = 0;
let ring = new T.RingGeometry(0.9, 1, 44),
  disc = new T.CircleGeometry(1, 20),
  ball = new T.IcosahedronGeometry(1),
  arc = new T.RingGeometry(1.95, 2.32, 28, 1, -1.34, 2.68),
  bar = new T.PlaneGeometry(1, 1);
let shared = [ring, disc, ball, arc, bar];
function mesh(p, geo, color, opacity = 1) {
  let o = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color,
      opacity,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  p.add(o);
  return o;
}
function remove(o) {
  if (!o) return;
  o.removeFromParent();
  o.traverse((m) => {
    if (m.isMesh) {
      if (!shared.includes(m.geometry)) m.geometry.dispose();
      if (m.material.isMeshBasicMaterial) m.material.dispose();
      if (m.isInstancedMesh) m.dispose();
    }
  });
}
function shadow(o) {
  let m = mesh(o, disc, 0x38212a, 0.27);
  m.rotation.x = -1.57;
  m.scale.set(0.74, 0.53, 1);
  m.position.y = 0.105;
}
export function terrain(seed) {
  remove(land?.root);
  models = [];
  items = [];
  particles = [];
  land = world(scene, seed);
  return land;
}
export function dress(a) {
  remove(hero);
  hero = actor(scene, a);
  shadow(hero);
}
export function effects(k, o, c, n) {
  if (k === "pain" || k === "fall" || (k === "hit" && n))
    shake = 0.26 * settings.shake;
  if (!["burst", "swing", "hit"].includes(k)) return;
  let blood = k === "hit";
  if (blood && !settings.blood) return;
  for (
    let i = 0;
    i <
    (k === "swing"
      ? 1
      : 1 + settings.particles * (blood ? 10 * settings.blood : 17));
    i++
  ) {
    let flat = !i,
      swing = k === "swing",
      m = mesh(
        land.root,
        flat ? (swing ? arc : blood ? disc : ring) : ball,
        blood ? (i % 4 ? 0xbb0d23 : 0x830f21) : swing ? "#fff5b4" : c,
        0.86,
      );
    m.position.set(o.x, flat ? (swing ? 1 : 0.13) : 1, o.z);
    let f = Math.random() * 6.28;
    if (flat) {
      m.rotation.x = -1.57;
      if (swing) m.rotation.z = c - 1.57;
      m.scale.setScalar(swing ? 1 : blood ? 0.5 : n);
    } else m.scale.setScalar(0.04 + Math.random() * 0.09);
    let life = flat && blood ? 12 : swing ? 0.16 : 0.43;
    particles.push({
      m,
      life,
      max: life,
      v: flat
        ? null
        : new T.Vector3(Math.sin(f) * 4, Math.random() * 6, Math.cos(f) * 4),
    });
  }
}
function animate(m, o, t, progress = 0) {
  m.position.set(o.x, 0.04, o.z);
  m.rotation.y = o.angle;
  let step = o.walk ? Math.sin(t * 13) : 0;
  m.body.position.y = 0.037 * Math.sin(t * 4) + Math.abs(step) * 0.083;
  m.legs.forEach((v, i) => (v.rotation.x = step * (i ? 1 : -1) * 0.65));
  m.arms[0].rotation.x =
    -0.31 - step * 0.24 - 2.12 * Math.sin(progress * Math.PI);
  m.arms[0].rotation.y = progress ? (progress - 0.46) * 2.65 : 0;
  m.arms[1].rotation.x = -0.22 + step * 0.32;
  m.body.rotation.y = progress ? (progress - 0.5) * 1.44 : 0;
  m.body.rotation.z = o.flash > 0 ? 0.19 : 0;
}
let frames = 0,
  elapsed = 0,
  shots = [];
export function render(t, dt, b, preview = false) {
  if (!hero || !land) return;
  let p = b?.p || { x: 0, z: 0 },
    x = p.x,
    z = p.z;
  animate(
    hero,
    {
      x,
      z,
      angle: b ? b.angle : preview ? Math.sin(t * 0.78) * 0.57 : Math.PI,
      walk: b?.walk,
    },
    t,
    b?.attack ? b.attack.age / b.attack.speed : b?.cast > 0 ? 0.5 : 0,
  );
  hero.body.rotation.x = b?.roll > 0 ? (6.28 * b.roll) / 0.26 : 0;
  if (b?.spin > 0) hero.body.rotation.y += 12 * b.spin;
  hero.visible = !(b?.inv > 0 && Math.sin(t * 34) < -0.6);
  for (let m of land.grass) m.rotation.z = 0.006 * Math.sin(t * 2);
  for (let m of land.root.children)
    if (m.isInstancedMesh)
      m.visible = Math.abs(m.userData.center + z) < (preview ? 42 : 27);
  land.sails.rotation.z = t * 0.65;
  if (b) {
    for (let e of p.enemies) {
      let m = models[e.id];
      if (Math.abs(e.z - z) > 22 || e.dead <= 0) {
        if (m) m.visible = false;
        continue;
      }
      if (!m) {
        m = models[e.id] = actor(land.root, {}, e.t);
        shadow(m);
        m.warn = mesh(m, ring, 0xff3322, 0.89);
        m.warn.rotation.x = -1.57;
        m.warn.position.y = 0.15;
        m.hp = mesh(m, bar, 0xee3830);
        m.hp.position.y = 2.61;
        m.bg = mesh(m, bar, 0x321620);
        m.bg.position.y = 2.61;
        m.bg.scale.set(1.36, 0.135, 1);
        m.hp.renderOrder = 2;
      }
      m.visible = true;
      animate(m, e, t, e.wind > 0 ? 0.47 * (1 - e.wind / e.prepare) : 0);
      m.warn.visible = e.wind > 0;
      m.warn.scale.setScalar((e.range || 2) / m.scale.x);
      m.hp.quaternion.copy(camera.quaternion);
      m.hp.rotateY(0);
      m.hp.quaternion.premultiply(
        new T.Quaternion().setFromAxisAngle(
          new T.Vector3(0, 1, 0),
          -m.rotation.y,
        ),
      );
      m.bg.quaternion.copy(m.hp.quaternion);
      m.hp.scale.set(1.32 * Math.max(0, e.hp / e.max), 0.09, 1);
      m.hp.material.color.set(
        e.freeze > 0
          ? "cyan"
          : e.poison > 0
            ? "lime"
            : e.burn > 0
              ? "orange"
              : "#ff3434",
      );
      if (e.hp <= 0) {
        m.body.rotation.x =
          (e.id % 2 ? 1 : -1) * Math.min(1.53, (1.1 - e.dead) * 4);
        m.hp.visible = m.bg.visible = false;
      }
    }
    for (let [i, o] of [...p.chests, ...(p.drops || [])].entries()) {
      let g = items[i];
      if (!g) {
        g = items[i] = group(land.root, o.x, 0, o.z);
        if (o.item) {
          let m = mesh(g, ball, colors[o.item.t]);
          m.scale.set(0.24, 0.57, 0.24);
          m.position.y = 0.8;
          let ray = mesh(g, bar, colors[o.item.t], 0.46);
          ray.scale.set(0.15, 3, 1);
          ray.position.y = 1.5;
        } else {
          part(g, 0x92391a, 0, 0.49, 0, 1.54, 0.87, 1);
          oval(g, 0xbb5c23, 0, 0.87, 0, 1.86, 0.97, 1.29);
          for (let s of [-1, 1])
            part(g, 0xffbd2a, s * 0.51, 0.66, 0, 0.135, 1.17, 1.1);
          bake(g);
        }
      }
      g.visible = !o.used;
      if (o.item) g.position.y = 0.19 * Math.sin(t * 4);
    }
  }
  shots.forEach((m) => (m.visible = false));
  b?.fx.forEach((f, i) => {
    let m = (shots[i] ??= mesh(scene, ball, "white"));
    m.visible = true;
    m.position.set(f.x, 1, f.z);
    m.scale.set(0.16, 0.16, 0.43);
    m.rotation.y = f.f;
    m.material.color.set(f.color);
  });
  particles = particles.filter(({ m, v, max }, i) => {
    let l = (particles[i].life -= dt);
    if (l <= 0) {
      remove(m);
      return false;
    }
    if (v) {
      m.position.addScaledVector(v, dt);
      v.y -= 20 * dt;
    }
    m.material.opacity = Math.min(0.91, (l / max) * 2);
    return true;
  });
  shake = Math.max(0, shake - dt);
  let offset = preview ? 1.52 : 0;
  camera.position.set(
    x - offset + (Math.random() - 0.5) * shake,
    preview ? 2.16 : 10.4,
    z + (preview ? 4.7 : 9.1),
  );
  camera.lookAt(x - offset, preview ? 1.14 : 0, z - (preview ? 0 : 1.75));
  sun.position.set(x - 10, 21, z + 8);
  sun.target.position.set(x, 0, z);
  renderer.render(scene, camera);
  elapsed += dt;
  frames++;
  if (elapsed > 3) {
    let fps = frames / elapsed;
    frames = elapsed = 0;
    let q = Math.min(
      1,
      Math.max(0.63, detail + (fps < 27 ? -0.1 : fps > 52 ? 0.06 : 0)),
    );
    if (detail !== q) {
      detail = q;
      size();
    }
  }
}
