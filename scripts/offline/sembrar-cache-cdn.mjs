// @contexto agents/specs/foundation/10-plataforma.md
// sembrar-cache-cdn.mjs — siembra la caché HTTP de Deno con los módulos que la app consume del CDN y del API,
// para que `deno check`/`deno task check` funcione SIN RED (en el VPS el túnel a jsDelivr, a raw.githubusercontent.com
// y a api-cocontable.jeffaporta.workers.dev devuelve 403 y el check muere antes de tipar).
//
// POR QUÉ EXISTE: el estándar de tipado fuerte (agents/specs/TIPADO-FUERTE.md) exige 0 errores del check de tipos,
// pero con la red caída `deno check` muere al resolver el import y el medidor de tipado (`check-tipado.mjs`) marca
// `err=1` sin un solo error de TypeScript. Este script deja el cache listo.
//
// CÓMO FUNCIONA: Deno guarda cada módulo remoto en `${DENO_DIR}/remote/<esquema>/<host>/<sha256(ruta de la URL)>`
// y el fichero lleva al final el rastro `// denoCacheMetadata={...}` con las cabeceras y la hora. Con ese rastro
// Deno usa el fichero sin pedir nada por la red. Aquí se escribe ese mismo formato con las cabeceras del CDN
// (`cache-control: public, max-age=31536000, immutable`), así que el módulo queda cacheado un año.
// OJO: el rastro va SIN salto de línea final (así lo escribe Deno); con el salto de más, Deno ignora la entrada.
//
// DE DÓNDE SACAN LOS MÓDULOS (todo desde el checkout local, sin red):
//   · El KIT (`is-webcomponents`): se leen del checkout local con `git show <sha>:<ruta>` — los bytes EXACTOS del
//     SHA pineado en `deno.json`. Se recorre el GRAFO de imports (ficheros propios + alias del import map +
//     imports relativos dentro del propio kit).
//   · El API (`api-cocontable`): los `.d.ts` que sirve el Worker salen del artefacto `public-controllers.gen.json`
//     del checkout del API (los mismos bytes que publica el Worker, con su hash en el nombre).
//
// USO:
//   deno run -A scripts/offline/sembrar-cache-cdn.mjs [--raiz=<repo>] [--kit=<ruta>] [--api=<ruta>] [--repo=<dueño/nombre>]
//                                                   [--dry-run]
//   node scripts/offline/sembrar-cache-cdn.mjs --kit=/root/work/transversales/iswc-full/base/is-webcomponents
//
// RUTAS: el checkout del kit en el VPS es `/root/work/transversales/iswc-full/base/is-webcomponents`; el del API,
// `/root/work/projs/cocontable/api-cocontable`. Se pueden forzar con `--kit=`/`--api=` o con `KIT_REPO=`/`API_REPO=`.
//
// QUÉ HACE SI FALLA: si el SHA pedido no está en el checkout local del kit, el módulo se avisa como «no está» (no se
// inventa contenido) y el script sale con código 1; el check seguirá pidiendo red para ese módulo.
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
const API_POR_DEFECTO = platform() === 'win32'
  ? 'D:/VPS/projs/cocontable/api-cocontable'
  : '/root/work/projs/cocontable/api-cocontable';
const KIT = resolve(op('--kit', process.env.KIT_REPO ?? KIT_POR_DEFECTO));
const API = resolve(op('--api', process.env.API_REPO ?? API_POR_DEFECTO));
const REPO = op('--repo', 'Jeff-Aporta/is-webcomponents');
const RAIZ = resolve(op('--raiz', process.cwd()));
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

const RE_KIT = new RegExp(`^https://(?:cdn\\.jsdelivr\\.net/gh|raw\\.githubusercontent\\.com)/${REPO}[@/]([0-9a-f]{40})/(.+)$`);
/** @param {string} sha @param {string} rel */
function delKit(sha, rel) {
  try {
    return execFileSync('git', ['show', `${sha}:${rel}`], { cwd: KIT, maxBuffer: 64 << 20, encoding: 'buffer' });
  } catch {
    return null;
  }
}

let sembrados = 0;
let ya = 0;
/** @type {string[]} */
const faltan = [];

/**
 * Escribe un módulo en la caché de Deno (cuerpo + el rastro que Deno usa para no volver a pedirlo).
 * @param {string} url @param {Buffer | string} cuerpo
 */
function sembrar(url, cuerpo) {
  const destino = rutaCache(url);
  const ahora = Math.floor(Date.now() / 1000);
  const meta = {
    headers: {
      'content-type': url.endsWith('.ts') ? 'text/typescript' : url.endsWith('.css') ? 'text/css' : 'text/javascript',
      'cache-control': 'public, max-age=31536000, immutable',
      date: new Date(ahora * 1000).toUTCString(),
    },
    url,
    time: ahora,
  };
  const contenido = `${cuerpo.toString('utf8')}\n// denoCacheMetadata=${JSON.stringify(meta)}`;
  if (SECO) {
    console.log(`[dry-run] ${url}`);
    return;
  }
  if (existsSync(destino) && readFileSync(destino, 'utf8') === contenido) {
    ya++;
    return;
  }
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, contenido);
  sembrados++;
  console.log(`[sembrar-cache-cdn] ${url}`);
}

// 1) El KIT: grafo de imports del repo, leídos del checkout local con los bytes del SHA pineado.
if (!existsSync(join(KIT, '.git'))) {
  console.error(`[sembrar-cache-cdn] no hay checkout del kit en ${KIT} (usa --kit= o KIT_REPO=)`);
  process.exit(2);
}
/** @type {Map<string, {sha: string, rel: string}>} */
const modulos = new Map();
/** @type {string[]} */
const cola = [];
/** @type {Set<string>} */
const vistos = new Set();
for (const f of ficheros(RAIZ, [])) {
  if (statSync(f).size > 4e6) continue;
  for (const esp of importsDe(readFileSync(f, 'utf8'))) {
    const url = resolver(esp, '');
    if (url && !vistos.has(url)) {
      vistos.add(url);
      cola.push(url);
    }
  }
}
while (cola.length) {
  const url = /** @type {string} */ (cola.shift());
  const info = RE_KIT.exec(url);
  if (!info) continue;
  const sha = info[1];
  const rel = info[2];
  if (modulos.has(url)) continue;
  modulos.set(url, { sha, rel });
  const cuerpo = delKit(sha, rel);
  if (!cuerpo) {
    faltan.push(`${rel} (sha ${sha.slice(0, 8)})`);
    continue;
  }
  sembrar(url, cuerpo);
  // El módulo sembrado puede importar otros (chunks, etc.): se siguen.
  for (const esp of importsDe(cuerpo.toString('utf8'))) {
    const siguiente = resolver(esp, url);
    if (siguiente && !vistos.has(siguiente)) {
      vistos.add(siguiente);
      cola.push(siguiente);
    }
  }
}

// 2) El API: los `.d.ts` que sirve el Worker salen del artefacto del checkout del API.
const artefacto = join(API, 'public-controllers.gen.json');
if (existsSync(artefacto)) {
  const gen = JSON.parse(readFileSync(artefacto, 'utf8'));
  const base = basePublicControllers();
  if (base) {
    for (const [clave, contenido] of Object.entries(gen.archivos ?? {})) {
      sembrar(`${base}${clave}`, contenido);
    }
  }
}

/** La URL base donde el API publica los artefactos (sale del import map de la app). */
function basePublicControllers() {
  for (const [alias, destino] of Object.entries(denoJson.imports ?? {})) {
    if (!alias.startsWith('@cocontable/')) continue;
    if (!destino.startsWith('http')) continue;
    const corte = destino.lastIndexOf('/');
    return destino.slice(0, corte + 1);
  }
  return null;
}

console.log(
  `[sembrar-cache-cdn] módulos del kit: ${modulos.size} · sembrados: ${sembrados} · ya en caché: ${ya} · sin origen local: ${faltan.length}`,
);
if (faltan.length) {
  for (const f of faltan) console.error(`  · falta en el kit: ${f}`);
}
process.exit(faltan.length ? 1 : 0);
