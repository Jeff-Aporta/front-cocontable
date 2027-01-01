// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * run.ts — runner e2e (`deno task test:e2e`): asegura el servidor, fija `E2E_BASE_URL` y corre
 * `tests/e2e/*.test.ts` con el sistema común de pruebas del kit (una por una, cooldown, cada archivo
 * en su proceso: comparten navegador y almacenamiento, en paralelo se pisan).
 *   E2E_FILES=a,b      solo los archivos cuyo nombre contenga alguna subcadena
 *   E2E_HEADLESS=false navegador visible
 * Sin archivos e2e todavía: verde con total 0 (la app recién creada no trae pruebas).
 *
 * REGLA DURA: el cooldown no se salta jamás: la puerta `cooldown-puerta.mjs` (importada la primera)
 * rechaza el atajo, con mensaje claro y código de salida 2.
 */
import '../cooldown-puerta.mjs';
import { join } from 'node:path';
import { archivosDePrueba, codigoSalida, correrPruebas, opcionesDeArgv, resumirReporte } from '@iswc/pruebas';
import { asegurarServidor } from './servidor.ts';
import { startApi } from './api-local.ts';

const raiz = Deno.cwd();
const filtro = (Deno.env.get('E2E_FILES') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const archivos = archivosDePrueba(join(raiz, 'tests', 'e2e')).filter((f) => !filtro.length || filtro.some((s) => f.includes(s)));

// El API local se levanta SIEMPRE: sin él la mayoría de las pruebas no tiene nada que mirar.
const api = await startApi(raiz);
const servidor = await asegurarServidor(raiz);
Deno.env.set('E2E_BASE_URL', servidor.base);
let codigo = 1;
try {
  // `--no-lock`: la siembra importa los módulos del API local (puerto variable); no se anotan en deno.lock.
  // El hijo hereda el mapa de imports del proceso (`--config deno.json`): sin el, el modulo remoto del kit
  // (`@iswc/pruebas`) no resuelve `zod` ("Import zod not a dependency").
  const reporte = await correrPruebas({ archivos, raiz, aislar: { comando: [Deno.execPath(), 'run', '-A', '--no-check', '--no-lock', '--config', join(raiz, 'deno.json')] }, ...opcionesDeArgv(), sinCooldown: false });
  console.log(resumirReporte(reporte));
  codigo = codigoSalida(reporte);
} finally {
  await servidor.apagar();
  await api.apagar();
}
Deno.exit(codigo);
