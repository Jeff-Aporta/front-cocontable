// @contexto scripts/perf/medir-carga.ts
/**
 * schemas.ts — los CONTRATOS de la medición de carga: el módulo del kit que trae el navegador (Edge headless),
 * el navegador, el contexto, la página y lo que la página reporta (peticiones, respuestas, marcas).
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): `medir-carga.ts` los importa.
 */

/** El módulo del kit que trae el navegador (`tests/_shared/navegador.ts` del checkout local del kit). */
export interface ModuloNavegador {
  lanzarChromium: (o?: Record<string, unknown>) => Promise<Navegador>;
  cerrarChromium: (b: unknown, ms?: number) => Promise<void>;
  rutaEdge: () => string | null;
}

/** ¿Lo que se ha cargado es el módulo del navegador del kit? (guarda de la frontera). */
export function esModuloNavegador(v: unknown): v is ModuloNavegador {
  if (typeof v !== 'object' || v === null) return false;
  if (!('lanzarChromium' in v)) return false;
  if (typeof v.lanzarChromium !== 'function') return false;
  if (!('cerrarChromium' in v)) return false;
  if (typeof v.cerrarChromium !== 'function') return false;
  if (!('rutaEdge' in v)) return false;
  return typeof v.rutaEdge === 'function';
}

/** El navegador (el de Playwright: contextos y páginas). */
export interface Navegador {
  newContext(o?: { viewport?: { width: number; height: number } }): Promise<Contexto>;
  close(): Promise<void>;
}

/** El contexto del navegador (donde se abren las páginas). */
export interface Contexto {
  newPage(): Promise<Pagina>;
}

/** La petición que originó una respuesta. */
export interface Requisito {
  method(): string;
  resourceType(): string;
}

/** Una petición de la página (la que mide la cronología de red). */
export interface Peticion {
  url(): string;
  request(): Requisito;
  failure(): { errorText: string } | null;
}

/** Una respuesta de la página. */
export interface Respuesta {
  url(): string;
  status(): number;
  headers(): Record<string, string>;
  body(): Promise<Uint8Array>;
  request(): Requisito;
}

/** La página del navegador (lo que usa la medición). */
export interface Pagina {
  on(evento: 'request', fn: (p: Peticion) => void): void;
  on(evento: 'response', fn: (p: Respuesta) => void): void;
  on(evento: 'requestfailed', fn: (p: Peticion) => void): void;
  goto(url: string, o?: { waitUntil?: string; timeout?: number }): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  evaluate<T, A>(fn: (a: A) => T, arg: A): Promise<T>;
  addInitScript(fn: () => void): Promise<void>;
}

/** Una marca de pintado (`performance.getEntriesByType('paint')`). */
export interface Pintado {
  nombre: string;
  inicio: number;
}

/** Lo que la página reporta tras la carga (lo que devuelve el `evaluate` de la medición). */
export interface InformePagina {
  define: Record<string, number>;
  appReady: number | null;
  paints: Pintado[];
  dcl: number | null;
  load: number | null;
  responseEnd: number | null;
  definidos: [string, boolean][];
  cargados: number;
}

declare global {
  /** Los tiempos de `customElements.define` que parchea la medición. */
  var __define: Record<string, number> | undefined;
  /** La marca `data-app-ready` de la app (la que pone el arranque). */
  var __appReady: number | null | undefined;
}
