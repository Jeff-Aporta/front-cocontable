// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * sin-rutas.ts — el guardián: ningún cliente escribe una ruta, un método HTTP ni un `fetch` a un API.
 *
 * Revisa `src/` y `view/` (sin comentarios) y avisa de:
 *   - `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` o `sendBeacon` fuera de la lista cerrada de abajo;
 *   - un método HTTP escrito como texto (`'GET'`, `"POST"`…) fuera del transporte de los controllers;
 *   - las llamadas viejas (`pedir(`, `api.get/post/put/del/lista/objeto(`, `rutaLista`, `rutaUno`);
 *   - `baseApi(` fuera de `core/api.ts` (solo ese fichero sabe dónde está el API).
 *
 * LISTA CERRADA: el único `fetch` a un API es el que pide el manifiesto en `core/controladores.ts`, y la demo pide sus
 * propios assets (`manifest.json` y sus fichas) en `view/demo`. Todo lo demás pide los datos con las operaciones y los
 * controllers que sirve el API.
 */
import { join, relative } from 'node:path';

export type Hallazgo = { archivo: string; linea: number; regla: string; texto: string };

/** Los únicos ficheros que pueden llamar a `fetch`, con el motivo. */
export const FETCH_PERMITIDO: Record<string, string> = {
  'src/js/core/controladores.ts': 'pide el manifiesto de public-controllers y es el transporte de los controllers (repite una lectura con 503)',
  'view/demo/components/coco-galeria.ts': 'pide los assets de la demo (manifest.json y sus fichas), no un API',
};

/** El transporte de los controllers: el único que mira el método, para no repetir nunca una escritura. */
const TRANSPORTE = 'src/js/core/controladores.ts';

const REGLAS: { nombre: string; patron: RegExp; permitido?: (archivo: string) => boolean }[] = [
  { nombre: 'fetch a mano', patron: /\b(fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\bnew\s+(WebSocket|EventSource|XMLHttpRequest)\b|\bsendBeacon\s*\(/, permitido: (a) => a in FETCH_PERMITIDO },
  { nombre: 'método HTTP escrito', patron: /['"`](GET|POST|PUT|PATCH|DELETE)['"`]/, permitido: (a) => a === TRANSPORTE },
  { nombre: 'llamada vieja al API', patron: /\bpedir\s*\(|\bapi\.(get|post|put|del|lista|objeto)\s*\(|\brutaLista\b|\brutaUno\b/ },
  { nombre: 'dirección del API fuera de core/api.ts', patron: /\bbaseApi\s*\(/, permitido: (a) => a === 'src/js/core/api.ts' },
];

/** El código sin comentarios (las líneas se conservan para dar el número correcto). */
export function sinComentarios(codigo: string): string {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1'))
    .join('\n');
}

/** Revisa un texto de código con su ruta relativa a la raíz. */
export function revisarCodigo(archivo: string, codigo: string): Hallazgo[] {
  const limpio = sinComentarios(codigo).split('\n');
  const hallazgos: Hallazgo[] = [];
  limpio.forEach((texto, i) => {
    for (const regla of REGLAS) {
      if (regla.patron.test(texto) && !regla.permitido?.(archivo)) hallazgos.push({ archivo, linea: i + 1, regla: regla.nombre, texto: texto.trim().slice(0, 140) });
    }
  });
  return hallazgos;
}

async function* ficheros(dir: string): AsyncGenerator<string> {
  for await (const e of Deno.readDir(dir)) {
    const ruta = join(dir, e.name);
    if (e.isDirectory) {
      if (!['node_modules', 'dist', 'vendor'].includes(e.name)) yield* ficheros(ruta);
    } else if (/\.(ts|js|mjs)$/.test(e.name) && !e.name.endsWith('.d.ts')) yield ruta;
  }
}

/** Revisa `src/` y `view/` de una raíz. */
export async function revisarRaiz(raiz: string): Promise<Hallazgo[]> {
  const hallazgos: Hallazgo[] = [];
  for (const base of ['src', 'view']) {
    for await (const ruta of ficheros(join(raiz, base))) {
      const archivo = relative(raiz, ruta).replaceAll('\\', '/');
      hallazgos.push(...revisarCodigo(archivo, await Deno.readTextFile(ruta)));
    }
  }
  return hallazgos;
}
