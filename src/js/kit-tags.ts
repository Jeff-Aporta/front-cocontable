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
 * Shell crítico: tags del kit que se ven en el primer pintado (barra y toaster). El build lee su cierre de módulos en
 * `src/vendor/iswc-base/deps.json` (`tags[tag]`) y emite un `<link rel="modulepreload">` por ruta en cada HTML.
 */
export const SHELL_CRITICO = ['iswc-icon', 'iswc-split-panel', 'iswc-toast'] as const satisfies readonly (typeof KIT_TAGS)[number][];

/**
 * Hijos que piden los componentes del kit (`static deps`) y que la copia local del ag-grid crea al vuelo.
 *
 * El LOTE (un solo módulo con todo el kit que usa la página) tiene que ser CERRADO bajo esos hijos: si un hijo
 * falta, el loader lo pide al kit y entra OTRA copia del core (el aviso del kit: «un hijo que falte se pide al kit y
 * trae otra copia del core»). Con estos cuatro, la grilla local (checkbox, botón de check, calendario y menú
 * contextual) queda servida por el lote y no por el CDN.
 */
export const HIJOS_KIT = [
  'iswc-checkbox',
  'iswc-check-icon-button',
  'iswc-context-menu',
  'iswc-date-picker',
] as const;

/**
 * Tags del kit que van en el LOTE (`dist/cdn/kit-lote.min.mjs`): KIT_TAGS más sus hijos. El build lo arma desde el
 * PIN publicado (`construirLoteKit` del kit) y el registrador lo publica con `registerApp`: `load()` y `ensure()`
 * piden el lote en vez de un módulo por tag (una ráfaga en vez de ~40 peticiones).
 *
 * ORDEN TOPOLÓGICO (hijos antes que padres). En un módulo único, si un padre se registra antes que su hijo, el
 * `connectedCallback` del padre pide al loader ese hijo (`static deps` + `ensure`) y el loader lo baja OTRA vez al
 * kit: peticiones duplicadas y una segunda copia del core. Por eso el lote entra en este orden:
 *
 *   iswc-icon, iswc-bar-chart, iswc-callout, iswc-card, iswc-context-menu, iswc-split-panel,
 *   iswc-stat, iswc-tab-group, iswc-textarea, iswc-toast   → sin hijos
 *   iswc-button, iswc-checkbox, iswc-check-icon-button, iswc-empty-state, iswc-input, iswc-palette-selector,
 *   iswc-switch                                             → dependen de iswc-icon
 *   iswc-tag                                                → depende de iswc-icon y iswc-button
 *   iswc-date-picker, iswc-dialog, iswc-drawer, iswc-select  → dependen de lo de arriba
 */
export const LOTE_TAGS = [
  'iswc-icon',
  'iswc-bar-chart',
  'iswc-callout',
  'iswc-card',
  'iswc-context-menu',
  'iswc-split-panel',
  'iswc-stat',
  'iswc-tab-group',
  'iswc-textarea',
  'iswc-toast',
  'iswc-button',
  'iswc-checkbox',
  'iswc-check-icon-button',
  'iswc-empty-state',
  'iswc-input',
  'iswc-palette-selector',
  'iswc-switch',
  'iswc-tag',
  'iswc-date-picker',
  'iswc-dialog',
  'iswc-drawer',
  'iswc-select',
] as const;

export const PREFIJO = 'coco';

/**
 * Copias LOCALES de componentes del kit (`src/kit-local/`, ver su README): mientras estén aquí la app usa ESTAS
 * versiones y no las del CDN. El registrador carga el módulo local cuando aparece el tag, así que la del kit nunca
 * llega a ejecutarse. Cuando la corrección esté firme se sube al iswc-base, se borra la copia y esta entrada.
 */
export const OVERRIDES_KIT: Record<string, string> = {
  'iswc-ag-grid': 'kit-local/data/ag-grid.js',
};

export const APP_TAGS = ['coco-app', 'coco-acceso', 'coco-tabla', 'coco-ficha', 'coco-catalogo'] as const;

export const VIEW_TAGS = {
  inicio: ['coco-inicio'],
  ventas: ['coco-factura', 'coco-documentos'],
  cartera: ['coco-cartera', 'coco-caja'],
  informes: ['coco-informes'],
  contabilidad: ['coco-comprobantes'],
  ajustes: ['coco-ajustes'],
} as const satisfies Record<string, readonly `coco-${string}`[]>;

export type AppTag = (typeof APP_TAGS)[number] | (typeof VIEW_TAGS)[keyof typeof VIEW_TAGS][number];
export type Vista = keyof typeof VIEW_TAGS;

/** Carpeta publicada (relativa a `dist/cdn/`) de un componente propio; `null` si no es de la app. */
export function rutaComponente(tag: string): string | null {
  if ((APP_TAGS as readonly string[]).includes(tag)) return `js/components/${PREFIJO}/`;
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
  return { ...mapa, ...OVERRIDES_KIT };
}

/** Tags que el shell pide al arrancar (transversales + todas las vistas). */
export const tagsArranque = (): string[] => [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
