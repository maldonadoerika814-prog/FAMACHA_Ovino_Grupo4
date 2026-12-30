// Lo mismo que build.py, para computadoras sin Python. Desde la carpeta del proyecto:  node fuente/build.mjs
import fs from "node:fs"; import path from "node:path";
const P = path.resolve(process.argv[2] || "."), F = path.join(P, "fuente"), S = path.resolve(P, process.argv[3] || "famacha_ovino_grupo4_v8.html");
const falla = m => { console.error("ERROR:", m); process.exit(1); };
const b64 = p => fs.readFileSync(path.join(F, "assets", p)).toString("base64"), leer = p => fs.readFileSync(path.join(F, p), "utf8").replace(/\r\n?/g, "\n");
const css = (leer("css/app.css") + leer("css/agua.css") + leer("css/piezas.css") + leer("css/potrero.css")).replaceAll("@@rubik@@", "data:font/woff2;base64," + b64("fuentes/rubik-latin-wght-normal.woff2")).replaceAll("@@figtree@@", "data:font/woff2;base64," + b64("fuentes/figtree-latin-wght-normal.woff2"));
const js = ["datos","agua","oveja","real","escena","piezas","potrero","juego"].map(n => leer(`js/${n}.js`)).join("\n"), three = leer("js/three.min.js");
if ((js + three).toLowerCase().includes("</script")) falla("hay </script en el codigo");
const MIME = { ".webp":"image/webp", ".mp4":"video/mp4" };
const media = fs.readdirSync(path.join(F, "assets")).filter(n => MIME[path.extname(n)] && !n.startsWith("clip_")).sort().map(n => `<script type="text/plain" id="m-${path.parse(n).name}" data-mime="${MIME[path.extname(n)]}">${b64(n)}</script>`).join("\n");
let h = leer("index.html");
for (const [m, t] of [["/*@@CSS@@*/", css], ["<!--@@MEDIA@@-->", media], ["/*@@THREE@@*/", three], ["/*@@JS@@*/", js]]) { if (h.split(m).length !== 2) falla("marca " + m); h = h.split(m).join(t); }
h = h.replace(/@@([\w./]+\.webp)@@/g, (_, n) => "data:image/webp;base64," + b64(n));
if (h.replace(/base64,[A-Za-z0-9+/=]+/g, "").includes("@@")) falla("quedo una marca sin reemplazar");
const ext = (css + js + leer("index.html")).match(/(?:src|href)=["']https?:|url\(["']?https?:|fetch\(|import\(|XMLHttpRequest/g); if (ext) falla("enlaces externos " + ext);
fs.writeFileSync(S, h); console.log(path.basename(S), (fs.statSync(S).size/1e6).toFixed(2) + " MB, sin enlaces externos");
