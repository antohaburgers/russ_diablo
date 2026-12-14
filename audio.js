import { samples } from "./samples.js";
let ctx,
  buffers = [],
  beat = 0;
export let volume = JSON.parse(localStorage.rusSound || "[0.55,0.65,0.45]");
export function sound(
  f = 180,
  d = 0.12,
  g = 0.12,
  bus = 1,
  type = "sine",
  end = f * 0.65,
) {
  if (!ctx || !volume[bus]) return;
  let n = ctx.createGain(),
    o = ctx.createOscillator(),
    t = ctx.currentTime;
  o.type = type;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  n.gain.value = g * volume[bus];
  n.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(n).connect(ctx.destination);
  o.start();
  o.stop(t + d);
}
export function clash() {
  let b = buffers[Math.floor(Math.random() * 3)];
  if (!b) return sound();
  let o = ctx.createBufferSource(),
    g = ctx.createGain();
  g.gain.value = 0.5 * volume[1];
  o.buffer = b;
  o.connect(g).connect(ctx.destination);
  o.start();
}
export function audio(state) {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  samples.forEach(
    async (v, i) =>
      (buffers[i] = await ctx.decodeAudioData(
        Uint8Array.from(atob(v), (c) => c.charCodeAt(0)).buffer,
      )),
  );
  let tension = 0;
  setInterval(() => {
    if (document.hidden) return;
    let mode = state(),
      danger = mode >= 2;
    tension += ((danger ? 1 : 0) - tension) * 0.18;
    let notes = [
      [0, 7, 12, 10, 7, 5, 3, 5],
      [0, 3, 7, 12, 10, 7, 5, 7, 0, 3, 5, 7, 3, 2, 0, -5],
      [0, 7, 0, 3, 5, 3, 0, -2],
      [0, 0, 6, 7, 3, 2, 0, -5],
      [0, 4, 7, 12, 16, 14, 12, 7],
      [7, 3, 2, 0, 3, 0, -2, -5],
    ][mode];
    let f = 146.83 * 2 ** (notes[beat % notes.length] / 12);
    if (beat % 2 === 0 || danger)
      sound(f * 2, 0.79, 0.087, 0, "triangle", f * 2);
    if (beat % 4 === 0) sound(f * 0.5, 1.36, 0.138, 0, "sine", f * 0.5);
    if (beat % 2 === 0) sound(133, 0.27, 0.25 * tension + 0.001, 0, "sine", 42);
    if (!danger && beat % 41 < 2)
      sound(1800 + (beat % 3) * 160, 0.12, 0.02, 2, "sine", 2560);
    beat++;
  }, 205);
}
