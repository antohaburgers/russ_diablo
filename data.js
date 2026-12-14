export const classes = ["Дружинник", "Волхв", "Следопыт", "Навник"],
  weapons = ["Меч", "Копьё", "Лук", "Посох", "Секира", "Молот"],
  slots = ["weapon", "shield", "helm", "armor", "boot", "glove"],
  names = ["", "Щит", "Шелом", "Кольчуга", "Сапоги", "Рукавицы"];
export const skills = [
  ["Вихрь", "Натиск", "Клич", "Раскол"],
  ["Цепь", "Пламя", "Стужа", "Барьер"],
  ["Залп", "Яд", "Отскок", "Град"],
  ["Пиявка", "Дух", "Мор", "Жатва"],
];
export const foes = [
  "Ратник",
  "Копейщик",
  "Щитоносец",
  "Лучник",
  "Шаман",
  "Берсерк",
  "Лазутчик",
  "Латник",
  "Грызимир",
  "Вещий Хвост",
  "Великий Ящерослав",
];
export const gods = [
  ["Перун", "Пятый удар бьёт молнией по округе"],
  ["Морана", "Критический удар замораживает"],
  ["Велес", "Павшие возвращают 8 здоровья"],
  ["Сварог", "Перекат обжигает врагов рядом"],
  ["Дажьбог", "Квас восполняет и силу"],
  ["Стрибог", "Удвоенная частота перекатов"],
  ["Макошь", "Вдвое больше серебра"],
  ["Перун и Морана", "Лёд взрывается при следующем ударе"],
];
export const tiers = [
    "Дубовый",
    "Воронёный",
    "Княжий",
    "Звёздный",
    "Солнечный",
  ],
  colors = ["#becbd2", "#57baff", "#ffd253", "#d98aff", "#ff8939"];
export const runes = ["Гром", "Жар", "Лёд", "Кровь"],
  words = { "01": "Гнев Перуна", 23: "Волчья кровь", 12: "Паровой удар" };
export function loot(i, t = 0) {
  return { i, t, v: 1 + t * 2 + Math.floor(Math.random() * 3), r: [] };
}
export function stats(s) {
  let a = {
    ...s.look,
    damage: 12 + 2 * s.level,
    hp: [144, 98, 112, 106][s.look.job] + s.level * 6,
    runes: [],
    words: [],
    def: 0,
  };
  for (let [k, o] of Object.entries(s.gear)) {
    if (k === "weapon") {
      a.weapon = o.i;
      a.edge = colors[o.t];
      a.damage += o.v;
    } else {
      a[k] = colors[o.t];
      a.def += o.v;
      a.hp += o.v * 2;
    }
    a.runes.push(...o.r);
    if (words[o.r.join("")]) a.words.push(o.r.join(""));
  }
  return a;
}
export const slot = (o) => slots[Math.max(0, o.i - 5)];
export function fresh(look) {
  return {
    look,
    level: 1,
    xp: 0,
    wins: 0,
    cash: 15,
    brew: 0,
    run: null,
    bag: [loot(4), loot(8)],
    gear: {
      weapon: loot([0, 3, 2, 3][look.job]),
      ...(look.job === 0 ? { shield: loot(6) } : {}),
    },
    stones: [0, 1],
  };
}
