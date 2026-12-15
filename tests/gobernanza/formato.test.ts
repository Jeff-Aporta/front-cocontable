// @contexto AGENTS.md · agents/scripts/README.md
/**
 * formato.test.ts — guardián del FORMATO del código: las TRES reglas del autor (11-dic-2026) que son obligatorias
 * para todo el código del ecosistema.
 *
 *   1. Una sentencia por línea (la más importante): nunca dos sentencias en la misma línea.
 *   2. Un type por línea: cada tipo en su propia línea (no se reparte).
 *   3. `type` en vez de `interface`.
 *
 * El detector es el del repo (`agents/scripts/check-formato.mjs`), sin dependencias: el mismo que corre
 * `deno task test:formato`. Si alguien vuelve a romper una de las reglas, ESTA prueba sale en rojo.
 */
import { definirPruebas } from '@iswc/pruebas';
import { analizarRepo } from '../../agents/scripts/check-formato.mjs';

/** La raíz del front (donde vive el código que se revisa). */
const RAIZ = Deno.cwd();

export default definirPruebas([
  {
    nombre: 'formato: el código del front cumple las tres reglas de formato (una sentencia por línea, un type por línea, type en vez de interface)',
    categoria: 'how',
    correr({ expect }) {
      const resultado = analizarRepo(RAIZ);
      const detalle = resultado.violaciones.map((v) => `${v.archivo}:${v.linea} [${v.regla}] ${v.detalle}`).join(' | ');
      expect('sin violaciones de formato', resultado.violaciones.length === 0, detalle);
    },
  },
]);
