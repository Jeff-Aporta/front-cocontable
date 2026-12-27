// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * arranque.ts — el arranque de TODAS las páginas de la app (la app entera y cada vista suelta de QA).
 *
 * Pide al loader los tags del kit (los enruta cada LIB) y el bundle de la app (ya precargado por el HTML). La lista
 * de tags la deja `boot.js` en `globalThis.__COCO_TAGS__`, así que no hay que esperar a ningún módulo extra.
 * La página se revela (`data-app-ready`) cuando los componentes están listos, o a los 6 s pase lo que pase.
 */
type Cargador = { load(...tags: string[]): Promise<unknown> };
type Etiquetas = { kit: string[]; app: string[] };

const raiz = document.documentElement;
const revelar = () => raiz.setAttribute('data-app-ready', '');
const limite = setTimeout(() => {
  console.warn('[coco] el arranque excedió 6 s; se revela la página');
  revelar();
}, 6000);

try {
  const cargador = (globalThis as { iswcLoader?: Cargador }).iswcLoader;
  if (!cargador) throw new Error('falta iswcLoader');
  const tags = (globalThis as { __COCO_TAGS__?: Etiquetas }).__COCO_TAGS__;
  if (!tags) throw new Error('falta la lista de tags (boot.js)');
  await cargador.load(...tags.kit, ...tags.app);
} catch (e) {
  console.warn('[coco] arranque', e);
} finally {
  clearTimeout(limite);
  revelar();
}
