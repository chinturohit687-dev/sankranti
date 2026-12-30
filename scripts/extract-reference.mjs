// Splits the reference single-page experience into assets consumed by the Next.js app.
// Source: https://sankranti-village.vercel.app/ (downloaded to ../sankranti-ref by the build step)
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const refDir = resolve(process.env.SANKRANTI_REF || resolve(root, "..", "sankranti-ref"));
const html = readFileSync(resolve(refDir, "index.html"), "utf8");

const styleStart = html.indexOf("<style>");
const styleEnd = html.indexOf("</style>");
const bodyStart = html.indexOf("<body>") + "<body>".length;
const threeStart = html.indexOf('<script src="./three.min.js"></script>');
const bootstrapStart = html.indexOf("<script>", bodyStart);
const bootstrapEnd = html.indexOf("</script>", bootstrapStart) + "</script>".length;
const engineStart = html.indexOf("<script>", threeStart);
const engineEnd = html.indexOf("</script>", engineStart);
const bodyEnd = html.indexOf("</body>");

if ([styleStart, styleEnd, bodyStart, threeStart, bootstrapStart, engineStart, engineEnd, bodyEnd].some((i) => i < 0)) {
  throw new Error("Unexpected reference document structure");
}

const referenceCss = html.slice(styleStart + "<style>".length, styleEnd);
const bootstrap = html.slice(bootstrapStart + "<script>".length, bootstrapEnd - "</script>".length);
// Body shell without any <script> tags (the bootstrap is injected separately).
const bodyMarkup = html
  .slice(bodyStart, threeStart)
  .replace(html.slice(bootstrapStart, bootstrapEnd), "\n");
const engine = html.slice(engineStart + "<script>".length, engineEnd);

mkdirSync(resolve(root, "public"), { recursive: true });
mkdirSync(resolve(root, "app"), { recursive: true });
mkdirSync(resolve(root, "lib"), { recursive: true });

writeFileSync(resolve(root, "app", "reference.css"), `/* Reference stylesheet — traditional Indian festive UI, loader, HUD */\n${referenceCss}\n`);
writeFileSync(resolve(root, "public", "village-markup.html"), bodyMarkup);
// App-hosted additions (non-visual hooks only, used by public/temple-mantra.js):
//  - window.__templeIn   engine's own "inside the sanctum" factor (0..1)
//  - window.__templeU    temple walk parameter (>=0 while walking the temple path)
//  - window.__sndCtx / __sndOut  the engine's shared AudioContext + master gain
//  - Snd.ctx / Snd.out    same nodes as getters
const ENGINE_PATCHES = [
  ["Snd.update(dt,s,E[12],mv);shoot(s,t)", "window.__templeIn=inT;Snd.update(dt,s,E[12],mv);shoot(s,t)"],
  ["}else inT=0;", ";window.__templeU=u}else{inT=0;window.__templeU=-1}"],
  ["out.connect(c).connect(A.destination)}A.resume();", "out.connect(c).connect(A.destination);window.__sndCtx=A;window.__sndOut=out}A.resume();"],
  ["get on(){return on},state:", "get ctx(){return A},get out(){return out},get on(){return on},state:"],
];
let patchedEngine = engine;
for (const [src, dst] of ENGINE_PATCHES) {
  if (patchedEngine.split(src).length !== 2) throw new Error("Engine hook target not unique/found: " + src);
  patchedEngine = patchedEngine.replace(src, () => dst);
}
writeFileSync(resolve(root, "public", "village-engine.js"), patchedEngine);
writeFileSync(
  resolve(root, "lib", "bootstrap.ts"),
  `// Reference loader bootstrap (window.__open / window.__fail).\nconst BOOTSTRAP_JS = String.raw\`${bootstrap.replace(/`/g, "\\`").replace(/\$\{/g, "\\${")}\`;\n\nexport default BOOTSTRAP_JS;\n`,
);
if (existsSync(resolve(root, "lib", "bootstrap.js"))) rmSync(resolve(root, "lib", "bootstrap.js"));
copyFileSync(resolve(refDir, "three.min.js"), resolve(root, "public", "three.min.js"));

console.log("reference.css:", referenceCss.length, "bytes");
console.log("village-markup.html:", bodyMarkup.length, "bytes");
console.log("village-engine.js:", engine.length, "bytes");
console.log("bootstrap.js:", bootstrap.length, "bytes");
