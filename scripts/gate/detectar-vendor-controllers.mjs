// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
// vendor-detector.mjs — guardián del FRONT: no puede vendorizar los controllers de DER ni importarlos directamente.
//
//   deno run -A scripts/gate/detectar-vendor-controllers.mjs --front . [--contrato <manifiesto|url>]
//
// Con `public-controllers` el front consume los MÓDULOS que sirve su API (`GET public-controllers`), así que en el front
// NO debe quedar:
//
//   vendor-der          un archivo bajo `vendor/der/`;
//   vendor-cliente      un archivo bajo `vendor/` que use el cliente de DER (`createClient` / `ClientController`);
//   import-der          un import directo del paquete de DER o de su CDN de jsDelivr;
//   schemas-duplicados  un `*.schemas.ts` que redeclare entidades del contrato (con `--contrato`: el manifiesto).
//
// Sin `--contrato` la regla de schemas duplicados no se evalúa. Sale con código 1 si encuentra algo (0 si el front está
// limpio). El mismo detector está en DER (`tools/detectar-vendor-controllers.ts`): este es el que corre el gate del front.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import process from 'node:process';

/** Carpetas que no se recorren. */
const IGNORAR = new Set(['node_modules', '.git', 'dist', 'build', '.wrangler', '.tmp']);
/** Extensiones de código que se revisan. */
const CODIGO = /\.(ts|tsx|js|jsx|mjs|vue|svelte|html)$/;
/** Import directo de DER (el especificador del paquete o su CDN de jsDelivr). */
const IMPORT_DER = /from\s+["'](@Jeff-Aporta\/DER\/|https:\/\/cdn\.jsdelivr\.net\/gh\/Jeff-Aporta\/DER@)/;
/** El cliente de DER (la fábrica de clientes y el controlador de cliente). */
const USA_CLIENTE_DER = /\b(createClient|ClientController)\b/;

/** Los archivos de un directorio, recursivo, con su ruta relativa (con `/`). */
async function archivos(raiz, rel = '') {
  const out = [];
  const entradas = await readdir(join(raiz, rel), { withFileTypes: true });
  for (const e of entradas) {
    if (IGNORAR.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await archivos(raiz, r));
    else if (e.isFile()) out.push(r);
  }
  return out;
}

/** Los nombres de entidad del contrato (singular y plural) de un manifiesto de archivo o URL. */
async function entidadesDe(contrato) {
  const texto = /^https?:/.test(contrato) ? await (await fetch(contrato)).text() : await readFile(contrato, 'utf8');
  const datos = JSON.parse(texto);
  const entidades = Array.isArray(datos.entidades) ? datos.entidades : [];
  const out = new Set();
  for (const e of entidades) {
    for (const n of [e.nombre, e.singular, e.plural]) if (typeof n === 'string' && n) out.add(n);
  }
  return out;
}

/**
 * Lo que el detector encuentra en un front (vacío = limpio).
 * @param {string} front la carpeta del front
 * @param {string | null} contrato el manifiesto (ruta o URL); sin él no se evalúa `schemas-duplicados`
 * @returns {Promise<Array<{ tipo: string, archivo: string, detalle: string }>>} los hallazgos
 */
export async function detectarVendor(front, contrato = null) {
  const entidades = contrato ? await entidadesDe(contrato) : new Set();
  const hallazgos = [];
  for (const rel of await archivos(front)) {
    const enVendor = /(^|\/)vendor\//.test(rel);
    if (/(^|\/)vendor\/der\//.test(rel)) {
      hallazgos.push({ tipo: 'vendor-der', archivo: rel, detalle: 'copia de DER en vendor/der' });
      continue;
    }
    if (!CODIGO.test(rel)) continue;
    const texto = await readFile(join(front, rel), 'utf8');
    if (enVendor && USA_CLIENTE_DER.test(texto)) {
      hallazgos.push({ tipo: 'vendor-cliente', archivo: rel, detalle: 'cliente de DER vendorizado' });
    } else if (!enVendor && IMPORT_DER.test(texto)) {
      hallazgos.push({ tipo: 'import-der', archivo: rel, detalle: 'import directo de DER: use los módulos de GET public-controllers' });
    }
    if (rel.endsWith('.schemas.ts') && entidades.size) {
      const repetidas = [...entidades].filter((n) => new RegExp(`["'\`]${n}["'\`]`).test(texto));
      if (repetidas.length) hallazgos.push({ tipo: 'schemas-duplicados', archivo: rel, detalle: `redeclara ${repetidas.join(', ')}` });
    }
  }
  return hallazgos;
}

/** El valor de una opción `--nombre valor` (o `--nombre=valor`). */
function opcion(nombre) {
  const i = process.argv.findIndex((a) => a === `--${nombre}` || a.startsWith(`--${nombre}=`));
  if (i < 0) return null;
  const a = process.argv[i];
  return a.includes('=') ? a.slice(a.indexOf('=') + 1) : (process.argv[i + 1] ?? null);
}

if (import.meta.main) {
  const front = opcion('front') ?? '.';
  const hallazgos = await detectarVendor(front, opcion('contrato'));
  for (const h of hallazgos) console.log(`${h.tipo}\t${h.archivo}\t${h.detalle}`);
  console.log(hallazgos.length ? `detectar-vendor-controllers: ${hallazgos.length} hallazgo(s)` : 'detectar-vendor-controllers: limpio');
  process.exit(hallazgos.length ? 1 : 0);
}
