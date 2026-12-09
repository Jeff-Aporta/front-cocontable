// @contexto agents/specs/foundation/20-componentes-y-vistas.md
// mover-schemas.mjs — mueve los ficheros de schemas a la convención `schemas.ts` (uno por área) y reescribe
// los imports de TODO el repo. Es la parte MECÁNICA del estándar de tipado fuerte (TIPADO-FUERTE.md §2):
// los tipos viven en ficheros `schemas.ts` (basename literal), nunca en ficheros de lógica.
//
// USO: node scripts/offline/mover-schemas.mjs [--dry-run] [--repo <raíz>]
//
// QUÉ HACE: por cada pareja `<origen> → <destino>` de la tabla, mueve el fichero (si el origen existe) y
// reescribe en todos los `.ts`/`.mjs` del repo los imports que apuntaban al origen (con la extensión `.js` de
// los sloppy imports o sin ella). Es idempotente: si el origen ya no está, solo reescribe los imports.
//
// QUÉ HACE SI FALLA: si un import apunta a un destino que no existe, avisa y sale con código 1 (nunca deja
// imports rotos). Con `--dry-run` no toca nada.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const args = process.argv.slice(2);
const SECO = args.includes('--dry-run');
const RAIZ = resolve(args.includes('--repo') ? args[args.indexOf('--repo') + 1] : join(import.meta.dirname, '..', '..'));

/** Tabla de movimientos: origen → destino (relativos a la raíz del repo). */
const MOVIMIENTOS = [
  ['src/js/consts/schemas/api.schemas.ts', 'src/js/consts/api/schemas.ts'],
  ['src/js/consts/schemas/componentes.schemas.ts', 'src/js/consts/componentes/schemas.ts'],
  ['src/js/consts/schemas/demo.schemas.ts', 'src/js/consts/demo/schemas.ts'],
  ['src/js/consts/schemas/loader.schemas.ts', 'src/js/consts/loader/schemas.ts'],
];

/** @param {string} dir @param {string[]} acc @returns {string[]} */
function ficheros(dir, acc) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'dist' || e.name === '.tmp') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) ficheros(p, acc);
    else if (/\.(ts|mts|mjs)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const RE_SPEC = /(['"])((?:\.{1,2}\/)[^'"\n]+)\1/g;

/** Ruta normalizada (sin extensión) de un import relativo desde un fichero. */
function rutaDe(especificador, desde) {
  const base = join(dirname(desde), especificador);
  const rel = relative(RAIZ, base).split('\\').join('/');
  return rel.replace(/\.(js|ts|mts|mjs)$/, '');
}

/** Reescribe un import relativo para que apunte al destino. */
function reescribir(especificador, desde, origenSinExt, destinoSinExt) {
  const actual = rutaDe(especificador, desde);
  if (actual !== origenSinExt) return especificador;
  const relativo = relative(dirname(desde), fromRepo(destinoSinExt)).split('\\').join('/');
  return relativo + (especificador.endsWith('.js') ? '.js' : '');
}

/** Convierte una ruta de repo en absoluta. */
function fromRepo(rel) {
  return join(RAIZ, rel);
}

for (const [origenRel, destinoRel] of MOVIMIENTOS) {
  const origen = join(RAIZ, origenRel);
  const destino = join(RAIZ, destinoRel);
  const origenSinExt = origenRel.replace(/\.(ts|mts)$/, '');
  const destinoSinExt = destinoRel.replace(/\.(ts|mts)$/, '');
  if (!existsSync(origen) && !existsSync(destino)) {
    console.error(`[mover-schemas] no existe ni el origen ni el destino: ${origenRel}`);
    process.exit(1);
  }
  let tocados = 0;
  for (const f of ficheros(RAIZ, [])) {
    if (statSync(f).size > 4e6) continue;
    const texto = readFileSync(f, 'utf8');
    if (!texto.includes(origenSinExt.split('/').pop())) continue;
    const nuevo = texto.replace(RE_SPEC, (_todo, q, esp) => {
      const reescrito = reescribir(esp, f, origenSinExt, destinoSinExt);
      if (reescrito !== esp) tocados++;
      return q + reescrito + q;
    });
    if (nuevo !== texto && !SECO) writeFileSync(f, nuevo);
  }
  if (existsSync(origen) && !SECO) {
    mkdirSync(dirname(destino), { recursive: true });
    renameSync(origen, destino);
  }
  console.log(`[mover-schemas] ${origenRel} → ${destinoRel} · ${tocados} imports reescritos`);
}

console.log(SECO ? '[mover-schemas] dry-run: no se tocó nada' : '[mover-schemas] listo');
