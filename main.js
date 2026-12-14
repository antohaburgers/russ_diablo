import "./style.css";
import { terrain, dress, render, effects, settings, size } from "./view";
import { Battle, start, dist } from "./battle";
import {
  classes,
  skills,
  foes,
  gods,
  fresh,
  stats,
  loot,
  slot,
  slots,
  weapons,
  names,
  runes,
  words,
  colors,
  tiers,
} from "./data";
import { audio, volume, sound, clash } from "./audio";
import { controls, keys } from "./input";
import { save, restore, download } from "./save";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  hud = $("#hud");
let s = restore(),
  b,
  preview = true,
  mode = 0,
  look = s?.look || {
    name: "Ратибор",
    job: 0,
    face: 0,
    hair: "#7c3418",
    color: "#ca2920",
    beard: true,
  },
  actions = [],
  stop = 0,
  slow = 0,
  noticeTimer;
let input = controls(action, pause, () => !hud.hidden);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => notify("Офлайн-кэш недоступен"));
document.addEventListener("pointerdown", () => audio(() => mode), {
  once: true,
});
function escape(v) {
  return String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}
function btn(label, fn, style = "", disabled = false) {
  return (
    '<button class="' +
    style +
    '" data-id="' +
    (actions.push(fn) - 1) +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
main.onclick = (e) => {
  let el = e.target.closest("[data-id]");
  if (el) {
    audio(() => mode);
    sound(430, 0.086, 0.05);
    actions[el.dataset.id]();
  }
};
function panel(html, side = false) {
  hud.hidden = true;
  input.clear();
  main.className = side ? "preview" : "";
  preview = side;
  main.innerHTML = "<section>" + html + "</section>";
  save(s);
}
function title() {
  b = null;
  mode = 0;
  terrain(31);
  dress(stats(s || fresh(look)));
  panel(
    "<small>От ящеров до звёзд</small><h1>РУСЫ</h1><h2>◇ ВЕЧНАЯ БИТВА ◇</h2><p>Глава I · Похищение кваса</p>" +
      (s
        ? btn(
            s.run ? "Продолжить поход" : "В деревню",
            () => (s.run ? play() : village()),
            "primary",
          ) + "<br>"
        : "") +
      btn(
        s ? "Новый герой" : "Создать героя",
        () => editor(),
        s ? "" : "primary",
      ) +
      "<br>" +
      btn("Настройки", () => options(title)) +
      btn("Сохранения", () => files(title)),
    true,
  );
}
function editor() {
  look = { ...look };
  dress(stats(fresh(look)));
  panel(
    '<small>Сотворение героя</small><p><input maxlength="18" id="name" value="' +
      escape(look.name) +
      '"><select id="job">' +
      classes
        .map(
          (c, i) =>
            "<option " +
            (i === look.job ? "selected" : "") +
            ">" +
            c +
            "</option>",
        )
        .join("") +
      "</select></p><p>" +
      skills[look.job].join(" · ") +
      "</p>" +
      btn(look.female ? "Женщина" : "Мужчина", () => {
        look.female = !look.female;
        editor();
      }) +
      btn("Лицо", () => {
        look.face = (look.face + 1) % 3;
        editor();
      }) +
      btn("Коса", () => {
        look.braid = !look.braid;
        editor();
      }) +
      btn("Борода", () => {
        look.beard = !look.beard;
        editor();
      }) +
      '<p>Волосы <input type="color" id="hair" value="' +
      look.hair +
      '"> Кафтан <input type="color" id="color" value="' +
      look.color +
      '"></p>' +
      btn("Назад", title) +
      btn(
        "В путь",
        () => {
          if (s && !confirm("Заменить текущего героя и его вещи?")) return;
          s = fresh(look);
          village();
        },
        "primary",
      ),
    true,
  );
  $("#name").oninput = (e) => (look.name = e.target.value);
  $("#job").onchange = (e) => {
    look.job = e.target.selectedIndex;
    editor();
  };
  for (let id of ["hair", "color"])
    $("#" + id).oninput = (e) => {
      look[id] = e.target.value;
      dress(stats(fresh(look)));
    };
}
function village() {
  mode = 1;
  b = null;
  terrain(31);
  dress(stats(s));
  panel(
    "<small>Деревня Доброброд</small><h2>" +
      escape(s.look.name) +
      " · ур. " +
      s.level +
      "</h2><p>Серебро " +
      s.cash +
      " · Победы " +
      s.wins +
      "</p><p>«Всё вынесли, батюшка. Даже закваску. Бочки катят к мосту!»</p>" +
      btn("Отбить квас", () => play(true), "primary") +
      "<br>" +
      btn("Сума и руны", () => bag(village)) +
      btn("Кузница и лавка", shop) +
      btn("Главное меню", title),
    true,
  );
}
function shop() {
  panel(
    "<h2>Торжище · " +
      s.cash +
      " серебра</h2><p>Квасоварня · " +
      (3 + s.brew) +
      " порций на поход</p>" +
      btn(
        "Ещё порция · 45",
        () => {
          s.cash -= 45;
          s.brew++;
          shop();
        },
        "",
        s.cash < 45,
      ) +
      "<p>Кузница</p>" +
      btn(
        "Усилить оружие +2 · 32",
        () => {
          s.cash -= 32;
          s.gear.weapon.v += 2;
          shop();
        },
        "",
        s.cash < 32,
      ) +
      btn(
        "Купить вещь · 12",
        () => {
          s.cash -= 12;
          s.bag.push(
            loot(Math.floor(Math.random() * 11), Math.floor(Math.random() * 4)),
          );
          shop();
        },
        "",
        s.cash < 12,
      ) +
      btn(
        "Случайная руна · 18",
        () => {
          s.cash -= 18;
          s.stones.push(Math.floor(Math.random() * 4));
          shop();
        },
        "",
        s.cash < 18,
      ) +
      "<br>" +
      btn("Домой", village),
  );
}
function item(o) {
  return (
    '<span style="color:' +
    colors[o.t] +
    '">' +
    (weapons[o.i] || names[o.i - 5]) +
    " · " +
    tiers[o.t] +
    " +" +
    o.v +
    "<br>" +
    (words[o.r.join("")] || o.r.map((i) => runes[i]).join(" + ")) +
    "</span>"
  );
}
function bag(back) {
  let a = stats(s);
  dress(a);
  b?.update();
  panel(
    "<small>Урон " +
      a.damage +
      " · Броня " +
      a.def +
      " · Жизнь " +
      a.hp +
      "</small><br>" +
      btn("Готово", back, "primary") +
      "<p>Надето · " +
      s.cash +
      " серебра</p>" +
      Object.entries(s.gear)
        .map(
          ([k, o]) =>
            '<div class="row">' +
            item(o) +
            btn("Руны " + o.r.length + "/2", () => socket(o, back)) +
            "</div>",
        )
        .join("") +
      "<p>В суме</p>" +
      s.bag
        .map((o, i) => {
          let k = slot(o),
            old = s.gear[k],
            diff = o.v - (old?.v || 0);
          return (
            '<div class="row">' +
            item(o) +
            btn((diff >= 0 ? "+" : "") + diff + " Надеть", () => {
              s.bag.splice(i, 1);
              if (old) s.bag.push(old);
              s.gear[k] = o;
              bag(back);
            }) +
            btn("Продать " + (o.t + 2), () => {
              s.cash += o.t + 2;
              s.bag.splice(i, 1);
              bag(back);
            }) +
            "</div>"
          );
        })
        .join(""),
    !b,
  );
}
function socket(o, back) {
  panel(
    "<h2>Рунный круг</h2>" +
      item(o) +
      "<p>Гром + Жар — цепь молний<br>Лёд + Кровь — лечение за убийство<br>Жар + Лёд — дополнительный урон</p>" +
      s.stones
        .map((v, i) =>
          btn(
            runes[v],
            () => {
              o.r.push(...s.stones.splice(i, 1));
              socket(o, back);
            },
            "",
            o.r.length >= 2,
          ),
        )
        .join("") +
      "<br>" +
      btn(
        "Вынуть",
        () => {
          s.stones.push(...o.r.splice(0));
          socket(o, back);
        },
        "",
        !o.r.length,
      ) +
      btn("Назад", () => bag(back)),
  );
}
function options(back) {
  let controls = [
    ["Музыка", volume, 0],
    ["Эффекты", volume, 1],
    ["Птицы", volume, 2],
    ["Кровь", settings, "blood"],
    ["Частицы", settings, "particles"],
    ["Тряска", settings, "shake"],
    ["Кнопки", settings, "scale", 0.72, 1.19],
    ["Видимость", settings, "opacity", 0.28],
    ["Графика  0–2", settings, "quality", 0, 2],
  ];
  panel(
    "<h2>Настройки</h2>" +
      controls
        .map(
          ([name, o, k, min = 0, max = 1], i) =>
            "<label>" +
            name +
            '<input id="opt' +
            i +
            '" type="range" min="' +
            min +
            '" max="' +
            max +
            '" step="' +
            (max === 2 ? 1 : 0.01) +
            '" value="' +
            o[k] +
            '"></label>',
        )
        .join("") +
      btn("Готово", back),
  );
  controls.forEach(
    ([, o, k], i) =>
      ($("#opt" + i).oninput = (e) => {
        o[k] = +e.target.value;
        localStorage.rusView = JSON.stringify(settings);
        localStorage.rusSound = JSON.stringify(volume);
        size();
      }),
  );
}
function files(back) {
  panel(
    "<h2>Летопись</h2>" +
      btn("Экспорт JSON", () => download(s), "", !s) +
      '<label>Восстановить<input type="file" accept=".json" id="file"></label>' +
      btn("Назад", back),
  );
  $("#file").onchange = async (e) => {
    try {
      let v = restore(await e.target.files[0].text());
      if (v && confirm("Заменить сохранение?")) {
        s = v;
        title();
      }
    } catch {
      alert("Файл не прочитан");
    }
  };
}
function pause() {
  panel(
    "<h2>Привал</h2><p>WASD — идти · F — бить · G — мощный удар<br>1–4 — умения · Пробел — рывок · Q — квас</p><p>" +
      s.run.bless.map((i) => gods[i][0]).join(" · ") +
      "</p>" +
      btn("Продолжить", resume, "primary") +
      "<br>" +
      btn("Сума", () => bag(pause)) +
      btn("Настройки", () => options(pause)) +
      btn("Сохранения", () => files(pause)) +
      btn("В меню", title) +
      btn("Отступить", () => {
        if (confirm("Завершить поход с потерей части серебра?")) end(false);
      }),
  );
}
function notify(msg) {
  $("#notice").innerHTML = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#notice").innerHTML = ""), 2100);
}
function event(k, o, c, n) {
  effects(k, o, c, n);
  if (k === "hit") {
    if (n) stop = 0.055;
    clash();
  }
  if (k === "fall") {
    slow = 0.57;
    notify(foes[o.t] + " повержен");
  }
  if (k === "loot") notify("В суме · " + item(o.item));
}
function play(newRun = false) {
  let seed = newRun ? Math.floor(Math.random() * 2 ** 31) : s.run.seed,
    w = terrain(seed);
  if (newRun) s.run = start(seed, w, s);
  b = new Battle(s, w, event);
  dress(b.a);
  $("#skills").innerHTML = skills[s.look.job]
    .map((v, i) => '<button data-key="' + (i + 1) + '">' + v + "</button>")
    .join("");
  resume();
  notify("Иди вверх по дороге · Удерживай удар");
}
function resume() {
  if (b.p.picks > 0) return blessing();
  preview = false;
  main.innerHTML = "";
  hud.hidden = false;
  b.p.hp = Math.min(b.p.hp, b.a.hp);
  save(s);
  status();
}
function blessing() {
  let choices = gods
    .map((_, i) => i)
    .filter((i) => !b.has(i) && (i !== 7 || (b.has(0) && b.has(1))))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  if (!choices.length) {
    b.p.picks = 0;
    resume();
    return;
  }
  panel(
    "<small>Капище · Выбери дар</small><h2>Боги услышали тебя</h2>" +
      choices
        .map(
          (i) =>
            '<div class="row"><span>' +
            gods[i][1] +
            "</span>" +
            btn(gods[i][0], () => {
              b.p.bless.push(i);
              b.p.picks--;
              resume();
            }) +
            "</div>",
        )
        .join(""),
  );
}
function end(win) {
  mode = win ? 4 : 5;
  let p = b.p,
    loss = win ? 0 : Math.min(s.cash, Math.floor(p.coins / 3));
  s.cash -= loss;
  if (win) {
    s.wins++;
    s.bag.push(loot(Math.floor(Math.random() * 6), 4));
    s.stones.push(3);
  }
  s.run = null;
  b = null;
  panel(
    "<small>Глава I · Доброброд</small><h2>" +
      (win ? "Квас возвращён!" : "Поход окончен") +
      "</h2><p>" +
      (win
        ? "В бочке нашли печенежскую таможенную декларацию. Староста велел пока молчать.<br>В суме — солнечное оружие и руна Крови."
        : "Потеряно серебра · " + loss + "<br>Снаряжение и опыт сохранены.") +
      "</p><p>Повержено " +
      p.kills +
      " · Уровень " +
      s.level +
      "</p>" +
      btn("В деревню", village, "primary"),
  );
}
function action(k) {
  if (hud.hidden) return;
  if (k === "escape") pause();
  else if (k === "i") bag(resume);
  else b.action(k);
}
function meter(n, c) {
  return (
    '<b class="meter"><i style="width:' +
    Math.max(0, 100 * n) +
    "%;background:" +
    c +
    '"></i></b>'
  );
}
function status() {
  let { p, a } = b,
    near = b.area(p, 12)[0],
    goal = near || p.enemies.find((e) => e.hp > 0);
  const radar = $("#radar").getContext("2d");
  radar.clearRect(0, 0, 100, 100);
  function dot(o, c, r) {
    radar.fillStyle = c;
    radar.beginPath();
    radar.arc(50 + (o.x - p.x) * 2, 50 + (o.z - p.z) * 2, r, 0, Math.PI * 2);
    radar.fill();
  }
  radar.fillStyle = "#279bae";
  radar.fillRect(0, 45 + (-b.w.river - p.z) * 2, 100, 10);
  for (let i = -25; i <= 25; i++)
    dot({ x: b.w.road(i - p.z), z: p.z - i }, "#99743a", 3);
  for (let e of p.enemies)
    if (e.hp > 0) dot(e, e.t >= 8 ? "#fa66fa" : "#ff663c", e.t >= 8 ? 5 : 3);
  for (let d of [...p.chests, ...(p.drops || [])])
    if (!d.used) dot(d, "#ffdf4a", 3);
  dot(p, "white", 4);
  mode = near ? (near.t >= 8 ? 3 : 2) : 1;
  $("#status").innerHTML =
    escape(s.look.name) +
    " · " +
    Math.ceil(p.hp) +
    " / " +
    a.hp +
    meter(p.hp / a.hp, "#ed4d35") +
    meter(p.mp / 100, "#43cce2") +
    meter(s.xp / 8, "#ffb438");
  $("#task").innerHTML = goal
    ? near
      ? foes[goal.t] + meter(goal.hp / goal.max, "#ec5331")
      : (goal.z < p.z ? "↑ " : "↓ ") +
        (p.kills < 3
          ? "Защити деревню"
          : p.z > -b.w.river
            ? "К переправе"
            : "К крепости") +
        " · " +
        Math.round(dist(p, goal)) +
        " м"
    : "Победа";
  for (let el of document.querySelectorAll("[data-key]")) {
    let k = el.dataset.key;
    el.style.filter = b.cd[k] > 0 ? "brightness(.54)" : "";
    if (k === "q") el.textContent = "Квас " + p.pots;
    if (+k > 0)
      el.textContent = b.cd[k] > 0 ? Math.ceil(b.cd[k]) : skills[a.job][k - 1];
  }
}
let last = 0,
  acc = 0,
  auto = 0,
  ui = 0;
function frame(now) {
  let dt = Math.min(0.09, (now - last) / 1000);
  last = now;
  stop -= dt;
  slow -= dt;
  if (!hud.hidden && stop <= 0) {
    let [x, z] = input.move();
    acc += dt * (slow > 0 ? 0.36 : 1);
    while (acc >= 1 / 60 && !hud.hidden) {
      if (keys.has("f")) b.action("f");
      b.tick(1 / 60, x, z);
      acc -= 1 / 60;
      if (b.won) end(true);
      else if (b.p.hp <= 0) end(false);
      else if (b.p.picks) blessing();
    }
    if (!hud.hidden && now > ui) {
      ui = now + 96;
      status();
    }
    if (now > auto) {
      save(s);
      auto = now + 2500;
    }
  }
  render(now / 1000, dt, b, preview);
  requestAnimationFrame(frame);
}
window.addEventListener("pagehide", () => save(s));
title();
requestAnimationFrame(frame);
