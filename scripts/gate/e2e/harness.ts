// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * harness.ts — Stagehand estándar de las apps iswc (UI como caja negra, DETERMINISTA).
 *
 * El gate no usa `act()`/`extract()` (LLM): opera la página con utilidades que atraviesan shadow
 * roots, porque el locator de Stagehand no los atraviesa. Lo que no es UI (API, datos) se verifica
 * con los controladores de cliente de la app, nunca con `fetch` a mano.
 *
 * Uso en `tests/e2e/<NN>.<tema>.test.ts`:
 *
 *   import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
 *   import { abrir, enSombra } from '../../scripts/gate/e2e/harness.ts';
 *   let s: Awaited<ReturnType<typeof abrir>>;
 *   export default definirPruebas([
 *     { nombre: 'bienvenida W-CAT-02 título', categoria: 'what', async correr({ expect }) {
 *       expect('título', (await enSombra(s.page, ['coco-app', 'coco-hola', '#titulo', 'h1'], 'text')) === 'Hola mundo');
 *       expect('sin errores de consola', s.errores().length === 0, s.errores().join(' | '));
 *     } },
 *   ], { antes: async () => { s = await abrir('index.html'); }, despues: async () => { await s?.cerrar(); } });
 *
 * Reglas: cada prueba afirma algo o se salta con motivo (nunca un verde vacío); se limpia lo que se
 * crea; credenciales fuera del repo (falta = salto con motivo).
 */
import { localBrowser, Stagehand } from '@browserbasehq/stagehand';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CredencialesMiniMax, crearGeneradorMiniMax } from './minimax.ts';
import type { EventoConsola, Pagina } from './schemas.ts';

/** Edge del sistema: Stagehand buscaría el Chrome del usuario si no se le da ruta (regla: siempre Edge). */
const RUTAS_EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/microsoft-edge',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
/** Chrome del sistema (VPS Linux): fallback de Edge; nunca se quita Edge. */
const RUTAS_CHROME = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const esFichero = (r: string): boolean => { try { return Deno.statSync(r).isFile; } catch { return false; } };
const rutaEdge = (): string | undefined => RUTAS_EDGE.find(esFichero);
/** Ruta del navegador: variable de entorno primero, luego Edge, luego Chrome. */
const rutaNavegador = (): string | undefined => {
  const env = Deno.env.get('E2E_BROWSER_PATH') ?? Deno.env.get('CHROME_PATH');
  if (env && esFichero(env)) return env;
  return rutaEdge() ?? RUTAS_CHROME.find(esFichero);
};

/** Carpeta de tiras PNG del e2e (versionable): `tests/e2e/tiras`. */
export const CARPETA_TIRAS = fileURLToPath(new URL('../../../tests/e2e/tiras/', import.meta.url));

/**
 * Abre la ruta (relativa a la raíz de la app) y espera a que el arranque marque `data-app-ready`.
 * `llm`: credenciales de `credencialesMiniMax()` para usar `stagehand.act()`/`extract()` (fuera del gate).
 */
export async function abrir(ruta = 'index.html', opciones: { llm?: CredencialesMiniMax } = {}) {
  const base = Deno.env.get('E2E_BASE_URL') ?? 'http://127.0.0.1:8851/';
  const browser = await localBrowser.launch({ headless: Deno.env.get('E2E_HEADLESS') !== 'false', executablePath: rutaNavegador() });
  // Stagehand 4.1 exige adjuntar el navegador antes de usar su contexto. Sin modelo por defecto: el gate
  // no usa act()/extract(); con `llm`, el modelo es MiniMax con la clave de dev-token.json.
  const stagehand = await Stagehand.create({
    browser,
    ...(opciones.llm ? { model: { generate: crearGeneradorMiniMax(opciones.llm) }, domSettleTimeoutMs: 600 } : {}),
  } as Parameters<typeof Stagehand.create>[0]);
  const [page] = await browser.context.pages();
  if (!page) throw new Error('harness: el navegador no abrió página');
  const errores: string[] = [];
  page.on('console', (m: EventoConsola) => {
    const params = m.params;
    if (!params || params['type'] !== 'error') return;
    errores.push(textoDeConsola(params['args']));
  });
  await page.goto(new URL(ruta, base).href, { waitUntil: 'load' });
  // La app marca `data-app-ready` al terminar el arranque (o a los 6 s por su watchdog).
  await esperar(page, () => document.documentElement.hasAttribute('data-app-ready'), 15_000);
  return {
    page,
    stagehand,
    errores: () => [...errores],
    /** Tira PNG del estado actual de la página (toda la página). */
    capturar: (nombre: string) => capturar(page, nombre),
    cerrar: async () => {
      await stagehand.close?.().catch(() => {});
      await browser.close().catch(() => {});
    },
  };
}

/** El texto de un error de consola (los argumentos del CDP: cada uno con su `value`). */
function textoDeConsola(args: unknown): string {
  if (!Array.isArray(args)) return '';
  const partes: string[] = [];
  for (const a of args) {
    if (typeof a !== 'object' || a === null || !('value' in a)) continue;
    const valor = a.value;
    if (typeof valor === 'string') partes.push(valor);
  }
  return partes.join(' ');
}

/** Guarda una tira PNG en `tests/e2e/tiras/<nombre>.png` y devuelve su ruta. */
export async function capturar(page: Pagina, nombre: string): Promise<string> {
  const limpio = nombre.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '');
  if (!limpio) throw new Error('harness: la tira necesita un nombre');
  await Deno.mkdir(CARPETA_TIRAS, { recursive: true });
  const archivo = join(CARPETA_TIRAS, `${limpio}.png`);
  await page.screenshot({ path: archivo, fullPage: true });
  return archivo;
}

/** Sondea `cond` en la página hasta que sea verdadera (timeout en ms). */
export async function esperar(page: Pagina, cond: () => boolean, timeoutMs = 10_000): Promise<void> {
  const fin = Date.now() + timeoutMs;
  while (Date.now() < fin) {
    if (await page.evaluate((c: string) => Boolean(new Function(`return (${c})()`)()), cond.toString())) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`harness: no se cumplió en ${timeoutMs} ms: ${cond.toString().slice(0, 120)}`);
}

/**
 * Atraviesa shadow roots: `ruta` = selectores encadenados (cada uno dentro del shadow del anterior).
 * `que`: 'text' (textContent recortado) | 'existe' | 'click' (dispara click en el elemento).
 */
export function enSombra(page: Pagina, ruta: string[], que: 'text' | 'existe' | 'click' = 'existe'): Promise<string | boolean | null> {
  return page.evaluate(({ ruta, que }) => {
    let nodo: Element | null = null;
    let raiz: ParentNode = document;
    for (const sel of ruta) {
      nodo = raiz.querySelector(sel);
      if (!nodo) return que === 'existe' ? false : null;
      raiz = (nodo as Element & { shadowRoot: ShadowRoot | null }).shadowRoot ?? nodo;
    }
    if (que === 'click') {
      (nodo as HTMLElement).click();
      return true;
    }
    return que === 'text' ? (nodo?.textContent ?? '').trim() : true;
  }, { ruta, que });
}
