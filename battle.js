import { foes, stats, loot, colors } from "./data.js";
import { sound, clash } from "./audio.js";
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export function start(seed, w, s) {
  let enemies = w.enemies.map(([x, z, t], id) => {
    let max = [39, 44, 74, 32, 41, 61, 28, 95, 215, 266, 510][t];
    return { x, z, t, id, hp: max, max, cd: 1, angle: 0 };
  });
  return {
    seed,
    enemies,
    x: 0,
    z: 0,
    hp: stats(s).hp,
    mp: 100,
    pots: 3 + s.brew,
    bless: [],
    coins: 0,
    kills: 0,
    chests: [
      { x: 6, z: -29 },
      { x: -6, z: -51 },
    ],
    picks: 0,
  };
}
export class Battle {
  constructor(s, w, event) {
    this.s = s;
    this.w = w;
    this.event = event;
    this.p = s.run;
    this.cd = {};
    this.combo = 0;
    this.hits = 0;
    this.fx = [];
    this.time = 0;
    this.angle = Math.PI;
    this.dx = 0;
    this.dz = -1;
    this.update();
  }
  update() {
    this.a = stats(this.s);
  }
  has(i) {
    return this.p.bless.includes(i);
  }
  move(o, x, z) {
    let { river, len } = this.w;
    let next = Math.min(4, Math.max(-len - 4, o.z + z));
    if (Math.abs(next + river) < 2.78 && Math.abs(o.x) > 1.77) {
      if (o !== this.p) o.x -= Math.sign(o.x) * Math.abs(z);
    } else o.z = next;
    if (o === this.p) {
      let gate = this.p.enemies.find((e) => e.hp > 0 && e.t >= 8);
      if (gate?.t === 8) o.z = Math.max(o.z, -48);
      if (gate?.t === 9) o.z = Math.max(o.z, -river - 12);
    }
    let limit =
      Math.abs(o.z + river) < 2.78
        ? 1.77
        : o.z > -10 || o.z < -len + 5
          ? 3.7
          : 8.7;
    o.x = Math.max(-limit, Math.min(limit, o.x + x));
  }
  heal(n) {
    this.p.hp = Math.min(this.a.hp, this.p.hp + n);
  }
  area(o, r) {
    return this.p.enemies
      .filter((e) => e.hp > 0 && dist(e, o) < r)
      .sort((a, b) => dist(a, o) - dist(b, o));
  }
  burst(o, c, r) {
    this.event("burst", o, c, r);
  }
  hit(e, n, status = "", proc = true) {
    if (!e || e.hp <= 0) return;
    let { a, p, s } = this,
      crit = proc && Math.random() < 0.19;
    if (proc) {
      this.hits++;
      if (a.runes.includes(1)) e.burn = 3;
      if (a.runes.includes(2)) e.slow = 2;
      if (a.runes.includes(3)) this.heal(1.5);
      if (a.runes.includes(0)) n += 3;
      if (this.has(7) && e.freeze > 0) {
        e.freeze = 0;
        this.chain(e, 20);
      }
      if ((this.has(0) || a.words.includes("01")) && this.hits % 5 === 0)
        this.chain(e, 26);
      if (crit && this.has(1)) status = "freeze";
      if (a.words.includes("12") && e.burn && e.slow) n += 7;
      if (e.hp <= 0) return;
    }
    if (status) e[status] = status === "freeze" ? 1.5 : 3;
    if (crit) n *= 1.87;
    if (e.t === 2 && e.hp > 40) n *= 0.68;
    e.hp -= n;
    e.flash = 0.13;
    this.event("hit", e, Math.round(n), crit || n > 36);
    if (e.hp > 0) {
      let f = face(p, e);
      this.move(e, Math.sin(f) * 0.29, Math.cos(f) * 0.29);
      return;
    }
    let boss = e.t >= 8;
    e.dead = 1.1;
    e.wind = 0;
    p.kills++;
    let money = (boss ? 22 : 4) * (this.has(6) ? 2 : 1);
    s.cash += money;
    p.coins += money;
    if (this.has(2) || a.words.includes("23")) this.heal(8);
    s.xp += boss ? 4 : 1;
    if (s.xp >= 8) {
      s.level++;
      s.xp -= 8;
      this.update();
      this.heal(28);
      p.picks++;
    }
    if (boss || Math.random() < 0.38) this.drop(e, boss);
    if (boss) {
      p.picks++;
      this.event("fall", e);
    }
    if (e.t === 10) this.won = true;
  }
  drop(o, boss) {
    let item = loot(
      Math.floor(Math.random() * 11),
      Math.min(4, (boss ? 2 : 0) + Math.floor(Math.random() ** 2 * 3)),
    );
    (this.p.drops ??= []).push({
      x: o.x,
      z: o.z,
      item,
      stone: boss ? Math.floor(Math.random() * 4) : null,
    });
    sound(item.t > 1 ? 1190 : 690, 0.36);
  }
  chain(o, n) {
    this.burst(o, "#76faff", 3.6);
    for (let e of this.area(o, 3.8)) this.hit(e, n, "", false);
  }
  shot(o, target, damage, color, status = "", enemy = false, tracking = false) {
    let f = face(o, target);
    this.fx.push({
      x: o.x,
      z: o.z,
      f,
      damage,
      color,
      status,
      enemy,
      tracking: tracking ? target : null,
      life: 1.55,
    });
  }
  action(k) {
    if (this.cd[k] > 0) return;
    let { p, a } = this,
      job = p && a.job,
      near = this.area(p, 12),
      e = near[0],
      dir = e ? face(p, e) : this.angle;
    if (k === "q" && p.pots && p.hp < a.hp) {
      p.pots--;
      this.heal(55 + this.s.brew * 8);
      if (this.has(4)) p.mp = 100;
      this.cd.q = 0.45;
      this.burst(p, "#71ff89", 1);
      sound(430, 0.4, 0.2, 1, "sine", 900);
      return;
    }
    if (k === " ") {
      this.roll = 0.26;
      this.inv = 0.37;
      this.cd[k] = this.has(5) ? 0.59 : 1.18;
      if (this.has(3)) {
        this.burst(p, "orange", 3);
        for (let o of this.area(p, 3)) this.hit(o, 14, "burn");
      }
      return;
    }
    if (this.attack || this.roll > 0) return;
    if (k === "f" || k === "g") {
      let heavy = k === "g",
        speed =
          [0.42, 0.51, 0.34, 0.52, 0.56, 0.67][a.weapon] * (heavy ? 1.69 : 1);
      if (this.time - (this.last || 0) > 1.2) this.combo = 0;
      this.last = this.time;
      this.combo = (this.combo + 1) % 3;
      this.angle = dir;
      this.attack = { speed, age: 0, heavy, dir };
      this.cd.f = this.cd.g = speed;
      return;
    }
    if (!"1234".includes(k) || k.length !== 1 || p.mp < 22) return;
    let id = job * 4 + Number(k) - 1,
      n = a.damage;
    if (!e && ![2, 7, 10, 13].includes(id)) return;
    p.mp -= 22;
    this.cd[k] = [3, 4, 6, 8][Number(k) - 1];
    this.angle = dir;
    this.cast = 0.32;
    sound(680, 0.36, 0.15, 1, "triangle", 160);
    let aoe = (o, r, d, c, status) => {
      this.burst(o, c, r);
      for (let m of this.area(o, r)) this.hit(m, n * d, status);
    };
    switch (id) {
      case 0:
        this.spin = 0.53;
        aoe(p, 4, 2, "#fff5b4");
        break;
      case 1:
        this.dx = Math.sin(dir);
        this.dz = Math.cos(dir);
        this.roll = 0.19;
        this.inv = 0.32;
        this.hit(e, dist(p, e) < 5 ? n * 2.7 : n, "freeze");
        break;
      case 2:
        this.rage = 7;
        this.heal(22);
        this.burst(p, "gold", 2);
        break;
      case 3:
        aoe(p, 5, 3, "orange", "freeze");
        break;
      case 4:
        near.slice(0, 4).forEach((o) => {
          this.burst(o, "cyan", 1);
          this.hit(o, n * 1.65);
        });
        break;
      case 5:
        aoe(e, 3, 2, "orange", "burn");
        break;
      case 6:
        aoe(p, 5, 1.3, "cyan", "freeze");
        break;
      case 7:
        this.inv = 4;
        this.burst(p, "cyan", 2);
        break;
      case 8:
        for (let i = 0; i < 4; i++)
          this.shot(p, near[i % near.length], n, "gold", "", false, true);
        break;
      case 9:
        this.shot(p, e, n * 2, "lime", "poison", false, true);
        break;
      case 10:
        this.dx = -Math.sin(dir);
        this.dz = -Math.cos(dir);
        this.roll = 0.29;
        this.inv = 0.7;
        if (e) this.hit(e, n);
        break;
      case 11:
        aoe(e, 4, 3, "gold");
        break;
      case 12:
        this.hit(e, n * 1.8);
        this.heal(22);
        break;
      case 13:
        this.ghost = 8;
        this.burst(p, "violet", 1);
        break;
      case 14:
        aoe(e, 4, 1.6, "lime", "poison");
        break;
      case 15:
        aoe(p, 7, 1.5 + p.kills * 0.085, "violet");
        break;
    }
  }
  tick(dt, x, z) {
    let { p, a } = this;
    this.time += dt;
    for (let k in this.cd) this.cd[k] -= dt;
    for (let k of ["inv", "cast", "roll", "spin", "rage", "ghost"])
      if (this[k] > 0) this[k] -= dt;
    p.mp = Math.min(100, p.mp + dt * 6);
    if (this.roll > 0) this.move(p, this.dx * dt * 15, this.dz * dt * 15);
    else {
      if (x || z) {
        this.dx = x;
        this.dz = z;
        if (!this.attack) this.angle = Math.atan2(x, z);
      }
      let v = dt * (this.attack ? 3 : 5.7);
      this.move(p, x * v, z * v);
    }
    this.walk = !!(x || z);
    let atk = this.attack;
    if (atk) {
      atk.age += dt;
      if (!atk.done && atk.age >= atk.speed * 0.46) {
        atk.done = true;
        sound(290, 0.14, 0.12, 1, "triangle", 49);
        let n =
          a.damage *
          (atk.heavy ? 2.36 : this.combo ? 1 : 1.48) *
          (this.rage > 0 ? 1.5 : 1);
        if ([2, 3].includes(a.weapon)) {
          let target = this.area(p, 12)[0] || {
            x: p.x + Math.sin(atk.dir),
            z: p.z + Math.cos(atk.dir),
          };
          this.shot(
            p,
            target,
            n,
            a.weapon === 2 ? "gold" : "#88ffff",
            atk.heavy ? "burn" : "",
          );
        } else {
          this.event("swing", p, atk.dir);
          for (let e of this.area(
            p,
            [2.64, 3.65, 0, 0, 2.88, 2.75][a.weapon] + 0.43,
          ))
            if (Math.cos(face(p, e) - atk.dir) > (atk.heavy ? -0.48 : 0.05))
              this.hit(e, n, atk.heavy ? "slow" : "");
        }
      }
      if (atk.age >= atk.speed) this.attack = null;
    }
    if (
      this.ghost > 0 &&
      Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)
    ) {
      let e = this.area(p, 10)[0];
      if (e) this.shot(p, e, a.damage * 0.72, "violet", "", false, true);
    }
    for (let e of p.enemies) this.ai(e, dt);
    for (let f of this.fx) {
      if (f.tracking) f.f = face(f, f.tracking);
      let v = dt * (f.enemy ? 6 : 15);
      f.x += Math.sin(f.f) * v;
      f.z += Math.cos(f.f) * v;
      f.life -= dt;
      if (f.enemy) {
        if (dist(p, f) < 0.59) {
          this.hurt(f.damage);
          f.life = 0;
        }
      } else {
        let e = this.area(f, 0.84)[0];
        if (e) {
          this.hit(e, f.damage, f.status);
          f.life = 0;
        }
      }
    }
    this.fx = this.fx.filter((f) => f.life > 0);
    for (let c of p.chests)
      if (!c.used && dist(c, p) < 1.9) {
        c.used = true;
        this.drop(c, true);
        p.picks++;
      }
    for (let d of p.drops || [])
      if (!d.used && dist(d, p) < 2.15) {
        d.used = true;
        this.s.bag.push(d.item);
        if (d.stone != null) this.s.stones.push(d.stone);
        this.event("loot", d);
        sound(870, 0.22);
      }
  }
  hurt(n) {
    if (this.inv > 0 || this.won) return;
    if (this.a.shield && Math.random() < 0.24) {
      clash();
      this.burst(this.p, "white", 1);
      return;
    }
    this.p.hp -= (n * 40) / (40 + this.a.def);
    this.inv = 0.32;
    this.event("pain");
    sound(116, 0.23, 0.3);
  }
  ai(e, dt) {
    let p = this.p,
      t = e.t,
      d = dist(p, e);
    if (e.hp <= 0) {
      e.dead -= dt;
      return;
    }
    e.flash = (e.flash || 0) - dt;
    e.freeze = (e.freeze || 0) - dt;
    e.slow = (e.slow || 0) - dt;
    for (let k of ["burn", "poison"])
      if (e[k] > 0) {
        let v = e[k];
        e[k] -= dt;
        if (Math.floor(v * 2) !== Math.floor(e[k] * 2))
          this.hit(e, 5, "", false);
      }
    if (e.hp <= 0 || d > 15 || e.freeze > 0) return;
    let caster = [3, 4, 9].includes(t),
      boss = t >= 8,
      phase = boss && e.hp < e.max * 0.5;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.cd = phase ? 0.68 : 1.25;
        if (t === 4) {
          for (let m of this.area(e, 4)) m.hp = Math.min(m.max, m.hp + 6);
          this.burst(e, "lime", 2);
        }
        if (boss && (phase || t === 9)) {
          let count = t === 9 ? 9 : t === 8 ? 5 : 13;
          for (let j = 0; j < count; j++)
            this.shot(
              e,
              {
                x: e.x + Math.sin((j * 6.283) / count),
                z: e.z + Math.cos((j * 6.283) / count),
              },
              10,
              t === 9 ? "violet" : "orange",
              "",
              true,
            );
        }
        if (caster) this.shot(e, e.aim, 9, "#ff5533", "", true);
        else {
          this.burst(e, "#ff6234", e.range);
          if (d < e.range) this.hurt(boss ? 23 : t === 5 ? 16 : 10);
        }
      }
      return;
    }
    e.cd -= dt;
    e.angle = face(e, p);
    e.range = boss ? 3.6 : t === 1 ? 2.95 : 2.1;
    let reach = caster ? 8 : e.range - 0.46;
    e.walk = d > reach || (caster && d < 4);
    if (e.walk) {
      let f = e.angle,
        v =
          dt *
          (t === 6 ? 4.4 : t === 7 ? 1.65 : phase || t === 5 ? 3.65 : 2.36) *
          (e.slow > 0 ? 0.48 : 1) *
          (d < reach ? -1 : 1);
      this.move(e, v * Math.sin(f), v * Math.cos(f));
    }
    for (let m of p.enemies)
      if (m !== e && m.hp > 0 && dist(e, m) < 1.23) {
        let f = face(m, e);
        this.move(e, dt * 1.8 * Math.sin(f), dt * 1.8 * Math.cos(f));
      }
    if (d <= reach && e.cd <= 0) {
      e.wind = e.prepare = boss ? 0.98 : 0.58;
      e.aim = { x: p.x, z: p.z };
      e.walk = false;
    }
  }
}
