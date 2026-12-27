// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs`, `boot.ts` en IIFE,
 * `?v=`, `deps.json`, registrador `cocoLoader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * Guía: skills/iswc-foundation/references/02-deno-y-build.md del kit.
 *
 * SIN LOTE del armazón: desde el pin `937a06b…` los tags `iswc-*` de interfaz viven en las LIBs `iswc-ui-kit` y
 * `iswc-data-kit` (el `plugins.json` del pin) y los enruta el loader en runtime, no el grafo `deps.json` del kit.
 * Medición: `scripts/perf/medir-carga.ts` (Edge headless, datos crudos en `.tmp/medidas/`).
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@138f216ce3079b78a85dbf301aca584deeebc341/dist/cdn/build/construir-app.ts';
import { APP_TAGS, PREFIJO, SHELL_CRITICO, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';

const raiz = join(import.meta.dirname!, '..', '..');
/** El módulo que cada página carga al arrancar; con `app`, `boot.js` lo precarga con todo su cierre. */
const MODULO_ARRANQUE = 'src/js/app/arranque.ts';
/** Entrada del build de la app: el módulo con todos los componentes y vistas (`src/js/app/app.ts`). */
const BUNDLE = 'src/js/app/app.ts';
/** Tags de la app (transversales + vistas): todos se sirven con el bundle. */
const tagsApp = [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
const opts = {
  raiz,
  prefijo: PREFIJO,
  planos: ['src/js/boot.ts'],
  // Entradas del build: el bundle de la app y la galería de demo. El resto del código de la app entra DENTRO del
  // bundle: no se publica suelto. El kit NO se vendoriza: se pide por CDN al pin (`iswc.ts`).
  entradas: ['src/js/app', 'view/demo'],
  tags: Object.fromEntries(tagsApp.map((t) => [t, BUNDLE])),
  html: [
    { archivo: 'index.html', kit: [...SHELL_CRITICO], app: [...tagsArranque(), MODULO_ARRANQUE] },
    { archivo: 'view/demo/index.html', kit: [...SHELL_CRITICO], app: ['view/demo/components/coco-galeria.ts'] },
    // Las vistas sueltas (QA aislado): cada `view/<vista>/index.html` carga el bundle de la app.
    ...Object.entries(VIEW_TAGS).map(([vista, tags]) => ({
      archivo: `view/${vista}/index.html`,
      kit: [...SHELL_CRITICO],
      app: [...tags, MODULO_ARRANQUE],
    })),
  ],
};
await construirApp(opts);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
