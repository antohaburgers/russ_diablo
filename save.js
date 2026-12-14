const key = "rusy.v1";
export function restore(raw = localStorage.getItem(key)) {
  if (!raw) return null;
  let s = JSON.parse(raw);
  if (
    !s?.gear?.weapon ||
    !Array.isArray(s.bag) ||
    !Array.isArray(s.stones) ||
    !Number.isInteger(s.look?.job) ||
    s.look.job < 0 ||
    s.look.job > 3 ||
    !Number.isFinite(s.level) ||
    (s.run && !Array.isArray(s.run.enemies))
  )
    throw Error();
  return s;
}
export function save(s) {
  if (s) localStorage.setItem(key, JSON.stringify(s));
}
export function download(s) {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  link.download = "rusy.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
