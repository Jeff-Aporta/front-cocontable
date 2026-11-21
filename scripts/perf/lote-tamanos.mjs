// lote-tamanos.mjs — tamaño del LOTE del kit según los tags que lleva (armado desde el PIN publicado).
//   deno run -A --config <kit>/deno.json scripts/perf/lote-tamanos.mjs
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { construirLoteKit } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@b6fcbdc395b70cfb0013b1a9c255f331547adaaa/dist/cdn/build/lote-kit.ts';

const raiz = Deno.cwd();
const pin = 'b6fcbdc395b70cfb0013b1a9c255f331547adaaa';
const cdn = 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@' + pin + '/dist/cdn/';
const deps = JSON.parse(await Deno.readTextFile(join(raiz, 'src/vendor/iswc-base/deps.json')));
mkdirSync(join(raiz, '.tmp/lotes'), { recursive: true });

const KIT = ['iswc-bar-chart','iswc-button','iswc-callout','iswc-card','iswc-code','iswc-dialog','iswc-drawer','iswc-empty-state','iswc-icon','iswc-input','iswc-palette-selector','iswc-select','iswc-split-panel','iswc-stat','iswc-switch','iswc-tab-group','iswc-tag','iswc-textarea','iswc-toast'];
const HIJOS = ['iswc-checkbox','iswc-check-icon-button','iswc-context-menu','iswc-date-picker'];
const CONJUNTOS = [
  ['shell (3)', ['iswc-icon','iswc-split-panel','iswc-toast']],
  ['19 kit', KIT],
  ['23 kit+children', [...KIT, ...HIJOS]],
  ['21 sin code/bar-chart', KIT.filter((t) => t !== 'iswc-code' && t !== 'iswc-bar-chart')],
];
for (const [nombre, tags] of CONJUNTOS) {
  const salida = join(raiz, '.tmp/lotes', nombre.replace(/[^a-z0-9]+/gi, '-') + '.min.mjs');
  const r = await construirLoteKit({ cdn, deps, tags, salida, cache: join(raiz, '.tmp/kit-lote', pin) });
  console.log(nombre.padEnd(22) + r.bytes + ' B · ' + r.modulos + ' módulos');
}
