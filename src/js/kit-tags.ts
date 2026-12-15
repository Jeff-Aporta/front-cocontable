// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * kit-tags.ts — REGISTRO ÚNICO de tags de la app (estándar iswc-foundation).
 *
 * Todo lo demás se deriva de aquí: el registrador (`cocoLoader.min.mjs`, vía `registerApp`, lo escribe
 * `construirApp`), la galería de demos y los guardianes. Un componente nuevo se declara UNA vez, en la lista que le toca:
 *
 *   KIT_TAGS   → tags `iswc-*` del kit que la app pide al loader (solo padres registrables).
 *   SHELL_CRITICO → los de KIT_TAGS del primer pintado: su cierre se precarga desde el HTML (modulepreload).
 *   APP_TAGS   → componentes transversales → `dist/cdn/js/components/coco/<tag>.min.mjs`.
 *   VIEW_TAGS  → componentes de cada vista → `dist/cdn/view/<vista>/components/<tag>.min.mjs`.
 *   TAG_GALERIA → la galería de la vista de demo → `dist/cdn/view/demo/components/coco-galeria.min.mjs`.
 *
 * APP_TAGS y la unión de VIEW_TAGS son disjuntos: una vista no importa componentes de otra; lo
 * compartido sube a APP_TAGS. Se publica en `dist/cdn/js/kit-tags.min.mjs` para los hosts.
 */
export const KIT_TAGS = [
  'iswc-bar-chart',
  'iswc-button',
  'iswc-callout',
  'iswc-card',
  'iswc-dialog',
  'iswc-drawer',
  'iswc-empty-state',
  'iswc-icon',
  'iswc-input',
  'iswc-palette-selector',
  'iswc-select',
  'iswc-split-panel',
  'iswc-stat',
  'iswc-switch',
  'iswc-tab-group',
  'iswc-tag',
  'iswc-textarea',
  'iswc-toast',
] as const;

/**
 * Shell crítico: tags del kit que se ven en el primer pintado (barra y toaster). El build lee el cierre de módulos del
 * GRAFO DEL PIN (el `deps.json` publicado, que `construirApp` baja del CDN del pin) y emite un
 * `<link rel="modulepreload">` por ruta en cada HTML.
 */
export const SHELL_CRITICO = ['iswc-icon', 'iswc-split-panel', 'iswc-toast'] as const satisfies readonly (typeof KIT_TAGS)[number][];

export const PREFIJO = 'coco';

export const APP_TAGS = ['coco-app', 'coco-acceso', 'coco-tabla', 'coco-ficha', 'coco-catalogo'] as const;

export const VIEW_TAGS = {
  inicio: ['coco-inicio'],
  ventas: ['coco-factura', 'coco-documentos'],
  cartera: ['coco-cartera', 'coco-caja'],
  informes: ['coco-informes'],
  contabilidad: ['coco-comprobantes'],
  ajustes: ['coco-ajustes'],
} as const satisfies Record<string, readonly `coco-${string}`[]>;

/**
 * El tag de la galería de componentes (la vista de demo): su módulo va suelto (`view/demo/components/`), no
 * en el bundle de la app, y lo publica la página de la galería. Lo declara el plugin entre sus tags.
 */
export const TAG_GALERIA = 'coco-galeria';

/** Carpeta publicada (relativa a `dist/cdn/`) de un componente propio; `null` si no es de la app. */
export function rutaComponente(tag: string): string | null {
  if ((APP_TAGS as readonly string[]).includes(tag)) return `js/components/${PREFIJO}/`;
  if (tag === TAG_GALERIA) return 'view/demo/components/';
  for (const [vista, tags] of Object.entries(VIEW_TAGS)) {
    if ((tags as readonly string[]).includes(tag)) return `view/${vista}/components/`;
  }
  return null;
}

/** tag → ruta del módulo relativa a `dist/cdn/` (exige el prefijo de la app). */
export function mapaRutas(): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const tag of [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()]) {
    if (!tag.startsWith(`${PREFIJO}-`)) throw new Error(`kit-tags: ${tag} no lleva el prefijo ${PREFIJO}-`);
    mapa[tag] = `${rutaComponente(tag)}${tag}.js`;
  }
  return mapa;
}

/** Tags que el shell pide al arrancar (transversales + todas las vistas). */
export const tagsArranque = (): string[] => [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
