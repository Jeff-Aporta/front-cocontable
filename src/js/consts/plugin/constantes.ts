// @contexto AGENTS.md · agents/specs/foundation/80-plugin.md
/**
 * constantes.ts — quién es CoContable como PLUGIN del ecosistema: el nombre de la app, el repo que la
 * publica, el título que la muestra el catálogo y la versión que anuncia el manifiesto.
 *
 * De aquí salen el `dist/cdn/plugin.json` y la entrada del registro del kit (el catálogo aglomerado del
 * ecosistema, `iswc-catalogo/v1`). El prefijo de los tags NO vive aquí: es el de la app (`kit-tags.ts`).
 */

/** El nombre estable de la app (la clave del plugin en el catálogo del ecosistema). */
export const PLUGIN_APP = 'front-cocontable';

/** El repo que publica el plugin (público: jsDelivr lo sirve con el pin SHA dentro). */
export const PLUGIN_REPO = 'Jeff-Aporta/front-cocontable';

/** El repo del kit (el que los plugins consumen por CDN). */
export const PLUGIN_KIT_REPO = 'Jeff-Aporta/is-webcomponents';

/** Título legible del plugin (lo muestra el catálogo del ecosistema). */
export const PLUGIN_TITULO = 'CoContable (contabilidad para Colombia)';

/** Versión del plugin que anuncia el manifiesto (informativa). */
export const PLUGIN_VERSION = '0.1.0';

/** El nombre del único layout de la app: el shell (`<coco-app>`). */
export const LAYOUT_APP = 'app';

/** La página del shell, relativa al repo. */
export const PAGINA_APP = 'index.html';
