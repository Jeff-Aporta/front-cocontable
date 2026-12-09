// @contexto agents/specs/foundation/10-plataforma.md
// sembrar-cache-cdn.mjs — siembra la caché HTTP de Deno con los módulos del kit (is-webcomponents) desde el
// CHECKOUT LOCAL del kit, para que `deno check`/`deno task check` funcione SIN RED (el túnel del VPS a
// jsDelivr y a raw.githubusercontent.com devuelve 403 y el check muere antes de tipar).
//
// POR QUÉ EXISTE: el estándar de tipado fuerte (agents/specs/TIPADO-FUERTE.md) exige 0 errores del check de
// tipos, pero con la red caída `deno check` muere al resolver el import del CDN y el medidor de tipado
// (`check-tipado.mjs`) marca `err=1` sin un solo error de TypeScript. Este script deja el cache listo.
//
// CÓMO FUNCIONA: Deno guarda cada módulo remoto en `${DENO_DIR}/remote/<host>/<sha256(ruta de la URL)>` y el
// fichero lleva al final el rastro `// denoCacheMetadata={...}` con las cabeceras y la hora. Con ese rastro
// Deno usa el fichero sin pedir nada por la red. Aquí se escribe ese mismo formato con las cabeceras del CDN
// (`cache-control: public, max-age=31536000, immutable`), así que el módulo queda cacheado un año.
//
// Recorre el GRAFO de imports del repo (ficheros propios + alias del import map de `deno.json` + imports
// relativos dentro del propio kit) y siembra cada módulo del kit que aparece, con los bytes EXACTOS del SHA
// pineado, leídos del checkout local del kit (`git show <sha>:<ruta>`).
//
// USO:
//   deno run -A scripts/offline/sembrar-cache-cdn.mjs [--kit=<ruta>] [--repo=<dueño/nombre>] [--dry-run]
//   node scripts/offline/sembrar-cache-cdn.mjs --kit=/root/work/transversales/iswc-full/base/is-webcomponents
//
// RUTAS: el checkout del kit en el VPS es `/root/work/transversales/iswc-full/base/is-webcomponents`; en el PC,
// `D:/VPS/transversales/iswc-full/base/is-webcomponents`. Se puede forzar con `--kit=` o con `KIT_REPO=`.
//
// QUÉ HACE SI FALLA: si el SHA pedido no está en el checkout local del kit, el módulo se avisa como «no está»
// (no se inventa contenido) y el script sale con código 1; el check seguirá pidiendo red para ese módulo.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, platform } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const args = process.argv.slice(2);
/** @param {string} n @param {string} d */
const op = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : d;
};
const flag = (n) => args.includes(n);

const KIT_POR_DEFECTO = platform() === 'win32'
  ? 'D:/VPS/transversales/iswc-full/base/is-webcomponents'
  : '/root/work/transversales/iswc-full/base/is-webcomponents';
const KIT = resolve(op('--kit', process.env.KIT_REPO ?? KIT_POR_DEFECTO));
const REPO = op('--repo', 'Jeff-Aporta/is-webcomponents');
const RAIZ = resolve(import.meta.dirname, '..', '..');
const DENO_DIR = process.env.DENO_DIR ?? join(homedir(), '.cache', 'deno');
const SECO = flag('--dry-run');

/** @param {string} dir @param {string[]} acc @returns {string[]} */
function ficheros(dir, acc) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'dist' || e.name === '.tmp') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) ficheros(p, acc);
    else if (/\.(ts|mts|mjs|js)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

/** Import map de deno.json: prefijo más largo primero. */
const denoJson = JSON.parse(readFileSync(join(RAIZ, 'deno.json'), 'utf8'));
/** @type {[string, string][]} */
const mapa = Object.entries(denoJson.imports ?? {}).sort((a, b) => b[0].length - a[0].length);

/** @param {string} esp @param {string} base @returns {string | null} */
function resolver(esp, base) {
  if (esp.startsWith('http://') || esp.startsWith('https://')) return esp;
  for (const [prefijo, destino] of mapa) {
    if (!esp.startsWith(prefijo)) continue;
    const resto = esp.slice(prefijo.length);
    if (destino.startsWith('http') || destino.startsWith('https')) return destino + resto;
    return null; // módulo local (npm/jsr/relativo): no se siembra
  }
  if (esp.startsWith('.')) {
    if (base.startsWith('http')) return new URL(esp, base).href;
    return null;
  }
  return null;
}

const RE_IMPORT = /(?:^|[\s;])(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g;
/** @param {string} texto @returns {string[]} */
const importsDe = (texto) => {
  const out = [];
  RE_IMPORT.lastIndex = 0;
  let m;
  while ((m = RE_IMPORT.exec(texto))) out.push(m[1]);
  return out;
};

/** @param {string} url @returns {string} */
function rutaCache(url) {
  const u = new URL(url);
  const hash = createHash('sha256').update(u.pathname).digest('hex');
  return join(DENO_DIR, 'remote', u.protocol.replace(':', ''), u.host, hash);
}

/** URL del kit → (sha, ruta dentro del repo del kit). */
const RE_KIT = new RegExp(`^https://(?:cdn\\.jsdelivr\\.net/gh|raw\\.githubusercontent\\.com)/${REPO}[@/]([0-9a-f]{40})/(.+)$`);
/** @param {string} sha @param {string} rel */
function delKit(sha, rel) {
  try {
    return execFileSync('git', ['show', `${sha}:${rel}`], { cwd: KIT, maxBuffer: 64 << 20, encoding: 'buffer' });
  } catch {
    return null;
  }
}

if (!existsSync(join(KIT, '.git'))) {
  console.error(`[sembrar-cache-cdn] no hay checkout del kit en ${KIT} (usa --kit= o KIT_REPO=)`);
  process.exit(2);
}

/** @type {Map<string, {sha: string, rel: string, cuerpo: Buffer | null}>} */
const modulos = new Map();
/** @type {string[]} */
const cola = [];
/** @type {Set<string>} */
const vistos = new Set();

for (const f of ficheros(RAIZ, [])) {
  if (statSync(f).size > 4e6) continue;
  const texto = readFileSync(f, 'utf8');
  for (const esp of importsDe(texto)) {
    const url = resolver(esp, '');
    if (url && !vistos.has(url)) {
      vistos.add(url);
      cola.push(url);
    }
  }
}

let sembrados = 0;
let ya = 0;
/** @type {string[]} */
const faltan = [];
while (cola.length) {
  const url = /** @type {string} */ (cola.shift());
  const info = RE_KIT.exec(url);
  if (!info) continue;
  const sha = info[1];
  const rel = info[2];
  const destino = rutaCache(url);
  if (modulos.has(url)) continue;
  const cuerpo = delKit(sha, rel);
  modulos.set(url, { sha, rel, cuerpo });
  if (!cuerpo) {
    faltan.push(`${rel} (sha ${sha.slice(0, 8)})`);
    continue;
  }
  const ahora = Math.floor(Date.now() / 1000);
  const meta = {
    headers: {
      'content-type': rel.endsWith('.ts') ? 'text/typescript' : rel.endsWith('.css') ? 'text/css' : 'text/javascript',
      'cache-control': 'public, max-age=31536000, immutable',
      date: new Date(ahora * 1000).toUTCString(),
    },
    url,
    time: ahora,
  };
  // OJO: el rastro va SIN salto de línea final (así lo escribe Deno). Con el salto de más, Deno ignora la
  // entrada y vuelve a pedir el módulo por la red (el túnel del VPS a jsDelivr devuelve 403).
  const contenido = `${cuerpo.toString('utf8')}\n// denoCacheMetadata=${JSON.stringify(meta)}`;
  if (SECO) {
    console.log(`[dry-run] ${rel}`);
  } else {
    if (existsSync(destino) && readFileSync(destino, 'utf8') === contenido) {
      ya++;
    } else {
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, contenido);
      sembrados++;
      console.log(`[sembrar-cache-cdn] ${rel}`);
    }
  }
  // El módulo sembrado puede importar otros (chunks, etc.): se siguen.
  for (const esp of importsDe(cuerpo.toString('utf8'))) {
    const siguiente = resolver(esp, url);
    if (siguiente && !vistos.has(siguiente)) {
      vistos.add(siguiente);
      cola.push(siguiente);
    }
  }
}

console.log(
  `[sembrar-cache-cdn] módulos del kit: ${modulos.size} · sembrados: ${sembrados} · ya en caché: ${ya} · sin origen local: ${faltan.length}`,
);
if (faltan.length) {
  for (const f of faltan) console.error(`  · falta en el kit: ${f}`);
}
process.exit(faltan.length ? 1 : 0);
