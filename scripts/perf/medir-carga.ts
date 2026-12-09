/**
 * medir-carga.ts — medicion de la CARGA EN FRIO de la app con Edge headless (el navegador del kit).
 *
 *   deno run -A --config <kit>/deno.json scripts/perf/medir-carga.ts [--url=http://127.0.0.1:8422/] [--etiqueta=base]
 *
 * El navegador es el del kit (`tests/_shared/navegador.ts`): siempre Edge headless del sistema. La ruta del kit se
 * toma de `ISWC_KIT` (por defecto, la del transversales). El `--config` del kit es lo que resuelve `playwright`.
 *
 * Mide y deja en `.tmp/medidas/` (JSON crudo):
 *   - peticiones (URL, estado, bytes, inicio y fin) y totales por origen (app local / CDN del kit);
 *   - ms desde el arranque del documento hasta que cada tag `iswc-*`/`coco-*` queda DEFINIDO (parcheando
 *     `customElements.define`), y si al final cada uno sigue definido (`customElements.get`);
 *   - primer pintado (`paint`), `domContentLoaded`, `load` y la marca `data-app-ready` de la app.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { KIT_TAGS, APP_TAGS, VIEW_TAGS } from '../../src/js/kit-tags.ts';
import type { Contexto, InformePagina, Navegador, Pagina, Peticion, Respuesta } from './schemas.ts';
import { esModuloNavegador } from './schemas.ts';

/** Kit del transversales: solo para el navegador (Edge headless). */
const KIT = (Deno.env.get('ISWC_KIT') ?? 'D:/VPS/transversales/iswc-full/base/is-webcomponents').replace(/\\/g, '/');
const especificador = `file:///${KIT}/tests/_shared/navegador.ts`;
const modulo: unknown = await import(especificador);
if (!esModuloNavegador(modulo)) throw new Error(`el módulo del navegador del kit no es el esperado: ${especificador}`);

const arg = (k: string, def: string): string => Deno.args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? def;
const URL_BASE = arg('url', 'http://127.0.0.1:8422/');
const ETIQUETA = arg('etiqueta', 'medida');
const SALIDA = resolve(arg('out', join('.tmp', 'medidas', `${ETIQUETA}.json`)));

/** Tags que la pagina necesita: los del kit que pide el arranque + los hijos que pide la copia local del ag-grid. */
const HIJOS_AG_GRID = ['iswc-checkbox', 'iswc-check-icon-button', 'iswc-date-picker', 'iswc-context-menu'];
const ESPERADOS = [...KIT_TAGS, ...HIJOS_AG_GRID, ...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];

const navegador: Navegador = await modulo.lanzarChromium();
const contexto: Contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
const pagina: Pagina = await contexto.newPage();

/** Cronologia de red: una fila por peticion (con bytes y tiempos). */
const red: {
  url: string;
  metodo: string;
  tipo: string;
  estado: number | null;
  bytes: number;
  inicio: number;
  fin: number;
  fallo: string | null;
}[] = [];
const marcas = new Map<string, number>();
pagina.on('request', (p: Peticion) => marcas.set(p.url(), Date.now()));
pagina.on('response', async (p: Respuesta) => {
  const u = p.url();
  const req = p.request();
  const inicio = marcas.get(u) ?? Date.now();
  let bytes = 0;
  try {
    const h = p.headers();
    bytes = Number(h['content-length'] ?? 0);
    if (!bytes) bytes = (await p.body()).length;
  } catch {
    /* respuesta ya liberada */
  }
  red.push({
    url: u,
    metodo: req.method(),
    tipo: req.resourceType(),
    estado: p.status(),
    bytes,
    inicio,
    fin: Date.now(),
    fallo: null,
  });
});
pagina.on('requestfailed', (p: Peticion) => {
  const u = p.url();
  const inicio = marcas.get(u) ?? Date.now();
  red.push({
    url: u,
    metodo: p.request().method(),
    tipo: p.request().resourceType(),
    estado: null,
    bytes: 0,
    inicio,
    fin: Date.now(),
    fallo: p.failure()?.errorText ?? 'fallo',
  });
});

/** Parchea `customElements.define` y la marca `data-app-ready`; el reloj es el del documento (`performance.now()`). */
await pagina.addInitScript(() => {
  globalThis.__define = {};
  const orig = customElements.define.bind(customElements);
  customElements.define = (name: string, ctor: CustomElementConstructor, opts?: ElementDefinitionOptions) => {
    const registro = globalThis.__define ?? {};
    registro[name] = performance.now();
    globalThis.__define = registro;
    return orig(name, ctor, opts);
  };
  globalThis.__appReady = null;
  const reloj = setInterval(() => {
    if (globalThis.__appReady === null && document.documentElement?.hasAttribute('data-app-ready')) {
      globalThis.__appReady = performance.now();
      clearInterval(reloj);
    }
  }, 5);
});

const t0 = Date.now();
await pagina.goto(URL_BASE, { waitUntil: 'load', timeout: 120_000 });
await pagina.waitForTimeout(2500);

const enPagina: InformePagina = await pagina.evaluate((esperados: string[]): InformePagina => {
  const paints = performance.getEntriesByType('paint').map((p) => ({ nombre: p.name, inicio: p.startTime }));
  const nav = performance.getEntriesByType('navigation')[0];
  const numero = (v: unknown): number | null => (typeof v === 'number' ? v : null);
  return {
    define: globalThis.__define ?? {},
    appReady: globalThis.__appReady ?? null,
    paints,
    dcl: nav ? numero(Reflect.get(nav, 'domContentLoadedEventEnd')) : null,
    load: nav ? numero(Reflect.get(nav, 'loadEventEnd')) : null,
    responseEnd: nav ? numero(Reflect.get(nav, 'responseEnd')) : null,
    definidos: esperados.map((t): [string, boolean] => [t, Boolean(customElements.get(t))]),
    cargados: Object.keys(globalThis.__define ?? {}).length,
  };
}, ESPERADOS);

const origen = (u: string): string => {
  if (u.includes('127.0.0.1') || u.includes('localhost')) return 'app';
  if (u.includes('jsdelivr') || u.includes('is-webcomponents')) return 'cdn-kit';
  if (u.includes('api-cocontable')) return 'api';
  return 'otros';
};
const resumen = new Map<string, { peticiones: number; bytes: number }>();
for (const p of red) {
  const k = origen(p.url);
  const s = resumen.get(k) ?? { peticiones: 0, bytes: 0 };
  s.peticiones++;
  s.bytes += p.bytes;
  resumen.set(k, s);
}
const porEstado = new Map<number, number>();
for (const p of red) porEstado.set(p.estado ?? 0, (porEstado.get(p.estado ?? 0) ?? 0) + 1);

const msTag = (tag: string): number | null => {
  const v = enPagina.define[tag];
  return typeof v === 'number' ? Math.round(v) : null;
};

const informe = {
  etiqueta: ETIQUETA,
  url: URL_BASE,
  navegador: `msedge (${modulo.rutaEdge()})`,
  cuando: new Date().toISOString(),
  arranque: Date.now() - t0,
  peticiones: red.length,
  bytes: red.reduce((s, p) => s + p.bytes, 0),
  porOrigen: Object.fromEntries([...resumen].map(([k, v]) => [k, v])),
  porEstado: Object.fromEntries([...porEstado].map(([k, v]) => [k, v])),
  fallos: red.filter((p) => p.fallo).map((p) => ({ url: p.url, fallo: p.fallo })),
  primerPintado: enPagina.paints.find((p) => p.nombre === 'first-paint')?.inicio ?? null,
  primerPintadoContenido: enPagina.paints.find((p) => p.nombre === 'first-contentful-paint')?.inicio ?? null,
  domContentLoaded: enPagina.dcl,
  load: enPagina.load,
  appReady: enPagina.appReady,
  tags: Object.fromEntries(ESPERADOS.map((t) => [t, msTag(t)])),
  definidos: Object.fromEntries(enPagina.definidos),
  defineTodas: enPagina.define,
  red,
};

mkdirSync(resolve(SALIDA, '..'), { recursive: true });
writeFileSync(SALIDA, `${JSON.stringify(informe, null, 2)}\n`);
console.log(`[${ETIQUETA}] ${informe.peticiones} peticiones · ${Math.round(informe.bytes / 1024)} KB · FCP ${Math.round(informe.primerPintadoContenido ?? -1)} ms · app-ready ${Math.round(enPagina.appReady ?? -1)} ms`);
console.log(`  por origen: ${JSON.stringify(informe.porOrigen)}`);
const sinDefinir = Object.entries(informe.definidos).filter(([, v]) => !v).map(([k]) => k);
console.log(`  tags sin definir: ${sinDefinir.length ? sinDefinir.join(', ') : 'ninguno'}`);
console.log(`  datos: ${SALIDA}`);
await modulo.cerrarChromium(navegador);
