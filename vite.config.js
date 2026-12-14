import fs from "node:fs";
fs.writeFileSync(
  "public/icon.png",
  Buffer.from(fs.readFileSync("icon.base64", "utf8"), "base64"),
);
export default {
  plugins: [
    {
      name: "offline",
      closeBundle() {
        if (!fs.existsSync("dist/index.html")) return;
        let list = [
          "./",
          ...fs
            .readdirSync("dist", { recursive: true })
            .filter((x) => !["sw.js", "assets"].includes(x))
            .map((x) => "./" + x),
        ];
        fs.writeFileSync(
          "dist/sw.js",
          `const key='rusy-${Date.now()}'
oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(list)})).then(()=>skipWaiting()))
onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rusy-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
onfetch=e=>e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))`,
        );
      },
    },
  ],
};
