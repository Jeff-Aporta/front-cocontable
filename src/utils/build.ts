// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs`, `boot.ts` en IIFE,
 * `?v=`, `deps.json`, registrador `cocoLoader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * Guía: skills/iswc-foundation/references/02-deno-y-build.md del kit.
 *
 * CARGA EN FRÍO (2026-11-21): el arranque publica DOS módulos y los precarga desde el HTML:
 *   1. el LOTE del kit (`dist/cdn/kit-lote.min.mjs`): los tags del kit que usa la página en un solo módulo, armado
 *      desde el PIN publicado (`construirLoteKit` del kit) y publicado con `registerApp` → `load()`/`ensure()` piden
 *      el lote en vez de un módulo por tag (una ráfaga en vez de ~40 peticiones);
 *   2. el BUNDLE de la app (`dist/cdn/js/app/app.min.mjs`): todos los componentes y vistas en un módulo (antes: 12
 *      componentes + 9 chunks).
 * Medición: `scripts/perf/medir-carga.ts` (Edge headless, datos crudos en `.tmp/medidas/`).
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@bc9e0f9146b261671af6d739f8e6ba4679ba8015/dist/cdn/build/construir-app.ts';
import { APP_TAGS, LOTE_TAGS, OVERRIDES_KIT, PREFIJO, SHELL_CRITICO, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';

const raiz = join(import.meta.dirname!, '..', '..');
/** Entrada del build de la app: el módulo con todos los componentes y vistas (`src/js/app/app.ts`). */
const BUNDLE = 'src/js/app/app.ts';
const fuente = (rel: string) => (rel.startsWith('js/') || rel.startsWith('vendor/iswc-base/kit-local/') ? `src/${rel}` : rel).replace(/\.js$/, '.ts');
/** Tags de la app (transversales + vistas): todos se sirven con el bundle. */
const tagsApp = [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
const opts = {
  raiz,
  prefijo: PREFIJO,
  planos: ['src/js/boot.ts'],
  // Entradas del build: el bundle de la app, la galería de demo y las copias locales del kit (el registrador las
  // carga por tag). El resto del código de la app entra DENTRO del bundle: no se publica suelto.
  entradas: ['src/js/app', 'view/demo', 'src/vendor/iswc-base/kit-local'],
  tags: {
    ...Object.fromEntries(tagsApp.map((t) => [t, BUNDLE])),
    ...Object.fromEntries(Object.entries(OVERRIDES_KIT).map(([t, r]) => [t, fuente(r)])),
  },
  html: [
    { archivo: 'index.html', kit: [...SHELL_CRITICO], app: tagsArranque() },
    { archivo: 'view/demo/index.html', kit: [...SHELL_CRITICO], app: ['view/demo/components/coco-galeria.ts'] },
    // Las vistas sueltas (QA aislado): cada `view/<vista>/index.html` carga el LOTE del kit y el bundle de la app.
    ...Object.entries(VIEW_TAGS).map(([vista, tags]) => ({
      archivo: `view/${vista}/index.html`,
      kit: [...SHELL_CRITICO],
      app: [...tags],
    })),
  ],
  // Lote del kit (lo arma el kit desde el pin publicado): sustituye las ~40 precargas por tag del HTML.
  lote: { tags: [...LOTE_TAGS], archivo: 'kit-lote.min.mjs' },
};
await construirApp(opts);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
