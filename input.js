export const keys = new Set(),
  stick = { x: 0, z: 0 };
export function controls(action, pause, active) {
  let id,
    start,
    knob = document.querySelector("#stick i"),
    held = new Map();
  function clear() {
    id = null;
    held.clear();
    keys.clear();
    stick.x = stick.z = 0;
    knob.style.transform = "";
  }
  function up(e) {
    if (id === e.pointerId) {
      id = null;
      stick.x = stick.z = 0;
      knob.style.transform = "";
    }
    let k = held.get(e.pointerId);
    held.delete(e.pointerId);
    if (k && ![...held.values()].includes(k)) keys.delete(k);
  }
  window.addEventListener("pointerdown", (e) => {
    if (!active()) return;
    let el = e.target.closest("[data-key],#stick");
    if (!el && e.pointerType === "mouse" && e.target.tagName === "CANVAS")
      el = e.target;
    if (!el) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    if (el.id === "stick") {
      if (id != null) return;
      id = e.pointerId;
      start = e;
      return;
    }
    let k = el.dataset.key || "f";
    held.set(e.pointerId, k);
    keys.add(k);
    action(k);
  });
  window.addEventListener("pointermove", (e) => {
    if (id !== e.pointerId) return;
    let x = e.clientX - start.clientX,
      z = e.clientY - start.clientY,
      n = Math.max(32, Math.hypot(x, z));
    stick.x = x / n;
    stick.z = z / n;
    knob.style.transform =
      "translate(" + stick.x * 32 + "px," + stick.z * 32 + "px)";
  });
  for (let name of ["pointercancel", "pointerup", "lostpointercapture"])
    window.addEventListener(name, up);
  onkeydown = (e) => {
    if (e.repeat || !active()) return;
    let k = e.key.toLowerCase();
    keys.add(k);
    action(k);
  };
  onkeyup = (e) => keys.delete(e.key.toLowerCase());
  onblur = () => {
    clear();
    if (active()) pause();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) onblur();
  };
  for (let n of [
    "contextmenu",
    "dragstart",
    "selectstart",
    "gesturestart",
    "gesturechange",
    "dblclick",
  ])
    document.addEventListener(
      n,
      (e) => {
        if (!e.target.closest("input")) e.preventDefault();
      },
      { passive: false },
    );
  let prev = [];
  return {
    clear,
    move() {
      let pad = navigator.getGamepads?.()[0],
        x = stick.x + keys.has("d") - keys.has("a"),
        z = stick.z + keys.has("s") - keys.has("w");
      if (pad) {
        x += pad.axes[0];
        z += pad.axes[1];
        ["f", " ", "g", "q", "1", "2", "3", "4", "i", "escape"].forEach(
          (k, i) => {
            let b = pad.buttons[i]?.pressed;
            if (b && (!prev[i] || !i)) action(k);
            prev[i] = b;
          },
        );
      }
      let n = Math.hypot(x, z);
      return n < 0.12 ? [0, 0] : [x / Math.max(1, n), z / Math.max(1, n)];
    },
  };
}
