import { dirname, join } from "node:path";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync("dist/" + p, "utf8");
const url = (p, type) =>
  "data:" + type + ";base64," + readFileSync("dist/" + p).toString("base64");
const images = Object.fromEntries(
  readdirSync("dist/img").map((f) => [
    f.slice(0, -5),
    url("img/" + f, "image/webp"),
  ]),
);
const models = ["data", "maps"].map((n) => JSON.parse(read(n + ".json")));
let doc = read("index.html").replace("./img/DartMonkey.webp", images.DartMonkey);
doc = doc.replace(
  /<link rel="stylesheet"[^>]+href="\.\/([^"]+)">/,
  (_, p) =>
    "<style>" +
    read(p).replace(
      /url\(([^)]+\.woff2)\)/g,
      (_, f) => "url(" + url(join(dirname(p), f), "font/woff2") + ")",
    ) +
    "</style>",
);
doc = doc.replace(
  /<script type="module"[^>]+src="\.\/([^"]+)"><\/script>/,
  (_, p) =>
    '<script type="module">window.popIndex=' +
    JSON.stringify({ images, models }) +
    ";\n" +
    read(p).replaceAll("</script", "<\\/script") +
    "</script>",
);
writeFileSync("dist/PopIndex.html", doc);
