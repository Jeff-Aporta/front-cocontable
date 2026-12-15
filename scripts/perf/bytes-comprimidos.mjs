// bytes-comprimidos.mjs — bytes que van por el cable en el ARRANQUE, antes y después del LOTE y el BUNDLE.
//   node scripts/perf/bytes-comprimidos.mjs
//
// El CDN (jsDelivr) sirve comprimido: para sus ficheros el tamaño de cable es el content-length que midió la
// medición. Los ficheros de la app se sirven desde el host (Pages también comprime): se estiman con gzip.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const base = JSON.parse(readFileSync(raiz + '.tmp/medidas/base-2.json', 'utf8'));
const nuevo = JSON.parse(readFileSync(raiz + '.tmp/medidas/nuevo-2.json', 'utf8'));

const arranque = (j) => j.red.filter((p) => p.tipo === 'script' || p.tipo === 'document');
const esKit = (p) => p.url.includes('is-webcomponents');

function gzipLocal(url) {
  const rel = url.split('?')[0].replace('http://127.0.0.1:8423/dist/cdn/', '').replace('http://127.0.0.1:8422/dist/cdn/', '');
  const rutas = [raiz + '.tmp/base/dist/cdn/' + rel, raiz + 'dist/cdn/' + rel];
  for (const ruta of rutas) if (existsSync(ruta)) return gzipSync(readFileSync(ruta)).length;
  return 0;
}

for (const par of [['BASE ', base], ['NUEVO', nuevo]]) {
  const nombre = par[0];
  const j = par[1];
  let raw = 0, cable = 0, nKit = 0, bKit = 0, nApp = 0, bApp = 0;
  for (const p of arranque(j)) {
    raw += p.bytes;
    if (esKit(p)) {
      nKit++;
      bKit += p.bytes;
      cable += p.bytes;
    } else {
      nApp++;
      const g = gzipLocal(p.url);
      bApp += g;
      cable += g;
    }
  }
  console.log(nombre + ' arranque: ' + (nKit + nApp) + ' ficheros (' + nKit + ' del kit + ' + nApp + ' de la app)');
  console.log(nombre + '   kit (cable): ' + Math.round(bKit / 1024) + ' KB');
  console.log(nombre + '   app (gzip):  ' + Math.round(bApp / 1024) + ' KB');
  console.log(nombre + '   TOTAL cable: ' + Math.round(cable / 1024) + ' KB   (raw ' + Math.round(raw / 1024) + ' KB)');
}
