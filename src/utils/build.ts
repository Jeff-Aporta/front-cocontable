// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs`, `boot.ts` en IIFE,
 * `?v=`, `deps.json`, registrador `cocoLoader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * Guía: skills/iswc-foundation/references/02-deno-y-build.md del kit.
 *
 * SIN LOTE del armazón: desde el pin `937a06b…` los tags `iswc-*` de interfaz viven en las LIBs `iswc-ui-kit` y
 * `iswc-data-kit` (el `plugins.json` del pin) y los enruta el loader en runtime, no el grafo `deps.json` del kit.
 *
 * PLUGIN: la app se publica como plugin de sí misma. Con la opción `plugin` el kit escribe el manifiesto
 * `dist/cdn/plugin.json` (contrato `iswc-plugin/v1`: `app`, `repo`, `prefijo`, `kit`, `tags`, `deps`, `chunks`,
 * `hashes`, `vistas`, `layouts`, `rutas` y `datos`). Lo que la app declara (vistas, layout, rutas y datos) sale
 * de `src/js/consts/plugin/` por `src/utils/plugin.ts`; el registrador y el manifiesto salen del MISMO build y con
 * el MISMO `?v=`.
 * Medición: `scripts/perf/medir-carga.ts` (Edge headless, datos crudos en `.tmp/medidas/`).
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@937a06bf5914f752e29fdc7b26cc9ebb7dabf0c7/dist/cdn/build/construir-app.ts';
import { APP_TAGS, PREFIJO, SHELL_CRITICO, TAG_GALERIA, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';
import { pluginApp } from './plugin.ts';

const raiz = join(import.meta.dirname!, '..', '..');
/** Entrada del build de la app: el módulo con todos los componentes y vistas (`src/js/app/app.ts`). */
const BUNDLE = 'src/js/app/app.ts';
/** La galería de componentes (la vista de demo) tiene su propio módulo: no va en el bundle de la app. */
const FUENTE_GALERIA = 'view/demo/components/coco-galeria.ts';
/** Tags de la app (transversales + vistas): todos se sirven con el bundle. */
const tagsApp = [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
/** Todos los tags que publica la app (los del bundle y el de la galería). */
const tagsPublicados = [...tagsApp, TAG_GALERIA];
const opts = {
  raiz,
  prefijo: PREFIJO,
  // La app es un plugin de sí misma: el kit publica con esto el manifiesto `dist/cdn/plugin.json`.
  plugin: pluginApp(tagsPublicados),
  planos: ['src/js/boot.ts'],
  // Entradas del build: el bundle de la app y la galería de demo. El resto del código de la app entra DENTRO del
  // bundle: no se publica suelto. El kit NO se vendoriza: se pide por CDN al pin (`iswc.ts`).
  entradas: ['src/js/app', 'view/demo'],
  tags: {
    ...Object.fromEntries(tagsApp.map((t) => [t, BUNDLE])),
    [TAG_GALERIA]: FUENTE_GALERIA,
  },
  html: [
    { archivo: 'index.html', kit: [...SHELL_CRITICO], app: tagsArranque() },
    { archivo: 'view/demo/index.html', kit: [...SHELL_CRITICO], app: [TAG_GALERIA] },
    // Las vistas sueltas (QA aislado): cada `view/<vista>/index.html` carga el bundle de la app.
    ...Object.entries(VIEW_TAGS).map(([vista, tags]) => ({
      archivo: `view/${vista}/index.html`,
      kit: [...SHELL_CRITICO],
      app: [...tags],
    })),
  ],
};
await construirApp(opts);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
