// @contexto agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * 00.reposo.test.ts — la app en reposo: sin sesión, empresa `demo`, solo lectura.
 *
 * Qué afirma:
 *   - la app arranca (`data-app-ready`) y el shell `<coco-app>` está en el DOM;
 *   - no hay errores de consola (salvo los de red);
 *   - el pie del shell muestra el estado de invitado (demo, solo lectura);
 *   - el diálogo de acceso abre al pedir entrar.
 *
 * Qué deja: tiras PNG en `tests/e2e/tiras/` (`00-shell.png`, `01-acceso.png`).
 *
 * El API local lo levanta el runner con datos temporales (`scripts/gate/e2e/api-local.ts`).
 */
import { definirPruebas } from '@iswc/pruebas';
import { BASE_API } from '../../scripts/gate/e2e/api-local.ts';
import { abrir, enSombra } from '../../scripts/gate/e2e/harness.ts';
import type { Sesion } from './schemas.ts';

let s: Sesion;

/** API local de desarrollo (el que ve la app en localhost). */
const API_LOCAL = BASE_API;

/** ¿Responde el API local? */
const apiVivo = async (): Promise<boolean> => {
  try {
    const r = await fetch(`${API_LOCAL}/salud`, { signal: AbortSignal.timeout(2500) });
    await r.body?.cancel();
    return r.status < 500;
  } catch {
    return false;
  }
};

/** Errores de consola que no son de red (los de red son del API caído, tolerable). */
const erroresPropios = (errores: string[]): string[] =>
  errores.filter((e) => !/failed to fetch|networkerror|err_connection|load failed|fetch failed/i.test(e));

export default definirPruebas([
  {
    nombre: 'reposo: el shell arranca sin errores de consola',
    categoria: 'what',
    async correr({ expect, diag }) {
      const listo = await s.page.evaluate(() => document.documentElement.hasAttribute('data-app-ready'));
      expect('la app marca data-app-ready', listo === true);
      const hayShell = await s.page.evaluate(() => Boolean(document.querySelector('coco-app')));
      expect('el shell <coco-app> está en el DOM', hayShell === true);
      const errores = s.errores();
      diag(`errores de consola: ${errores.length ? errores.join(' | ') : 'ninguno'}`);
      const propios = erroresPropios(errores);
      expect('sin errores de consola', propios.length === 0, propios.join(' | '));
      const tira = await s.capturar('00-shell');
      diag(`tira: ${tira}`);
    },
  },
  {
    nombre: 'reposo: el shell muestra el estado de invitado (demo, solo lectura)',
    categoria: 'what',
    async correr({ expect }) {
      expect('el API local responde', await apiVivo());
      // El pie se pinta cuando llega el perfil: se espera a que exista en vez de leerlo de golpe.
      for (let i = 0; i < 60 && (await enSombra(s.page, ['coco-app', '.pie .quien small'], 'text')) === null; i++) await new Promise((r) => setTimeout(r, 150));
      const quien = await enSombra(s.page, ['coco-app', '.pie .quien small'], 'text');
      expect('el pie dice que se ve la demo', quien === 'Viendo la demo', String(quien));
      const titulo = await enSombra(s.page, ['coco-app', '.pie .quien strong'], 'text');
      expect('el pie muestra a un invitado', titulo === 'Invitado', String(titulo));
    },
  },
  {
    nombre: 'reposo: el diálogo de acceso abre al pedir entrar',
    categoria: 'what',
    async correr({ expect, diag }) {
      expect('el API local responde', await apiVivo());
      const abierto = await enSombra(s.page, ['coco-app', 'button[data-entrar]'], 'click');
      expect('hay botón de iniciar sesión', abierto === true);
      let hayDialogo = false;
      for (let i = 0; i < 40 && !hayDialogo; i++) {
        hayDialogo = (await enSombra(s.page, ['coco-app', 'coco-acceso', 'iswc-dialog[open]'], 'existe')) === true;
        if (!hayDialogo) await new Promise((r) => setTimeout(r, 150));
      }
      expect('el diálogo de acceso está abierto', hayDialogo === true);
      const titulo = await enSombra(s.page, ['coco-app', 'coco-acceso', 'iswc-dialog'], 'text');
      diag(`diálogo: ${String(titulo).slice(0, 120)}`);
      const tira = await s.capturar('01-acceso');
      diag(`tira: ${tira}`);
    },
  },
  {
    nombre: 'reposo: el catálogo de clientes lista por el módulo de controllers que sirve el API',
    categoria: 'what',
    async correr({ expect, diag }) {
      expect('el API local responde', await apiVivo());
      const abierto = await enSombra(s.page, ['coco-app', 'nav.nav', 'button[data-modulo="clientes"]'], 'click');
      expect('hay una entrada de menú para los clientes', abierto === true);
      let hayCatalogo = false;
      for (let i = 0; i < 40 && !hayCatalogo; i++) {
        hayCatalogo = (await enSombra(s.page, ['coco-app', 'main.trabajo', 'coco-catalogo'], 'existe')) === true;
        if (!hayCatalogo) await new Promise((r) => setTimeout(r, 150));
      }
      expect('el catálogo se abre en el panel', hayCatalogo === true);
      let hayTabla = false;
      for (let i = 0; i < 40 && !hayTabla; i++) {
        hayTabla = (await enSombra(s.page, ['coco-app', 'main.trabajo', 'coco-catalogo', 'coco-tabla'], 'existe')) === true;
        if (!hayTabla) await new Promise((r) => setTimeout(r, 150));
      }
      expect('el catálogo pinta su tabla (los entities llegan por el módulo del API)', hayTabla === true);
      const rowsOf = (): Promise<number> => s.page.evaluate(() => {
        const catalogo = document.querySelector('coco-app')?.shadowRoot?.querySelector('main.trabajo coco-catalogo');
        const grid = catalogo?.shadowRoot?.querySelector('coco-tabla')?.shadowRoot?.querySelector('iswc-ag-grid');
        return grid?.shadowRoot?.querySelectorAll('[role="row"] [role="gridcell"]:first-child, tbody tr').length ?? 0;
      });
      let rows = 0;
      for (let i = 0; i < 100 && rows < 2; i++) {
        rows = await rowsOf();
        if (rows < 2) await new Promise((r) => setTimeout(r, 150));
      }
      expect('la empresa demo trae varios clientes', rows >= 2, `${rows} filas`);
      const avisos = await s.page.evaluate(() => document.querySelector('iswc-toast')?.shadowRoot?.textContent ?? '');
      expect('ningún aviso enseña un error interno', !avisos.includes('invalid_type'), avisos.slice(0, 200));
      const titulo = await enSombra(s.page, ['coco-app', 'main.trabajo', 'coco-catalogo', 'h1.titulo'], 'text');
      diag(`catálogo: ${String(titulo)}`);
      expect('el catálogo es el de clientes', String(titulo).includes('Clientes'), String(titulo));
      const errores = erroresPropios(s.errores());
      expect('sin errores de consola al listar por los controllers', errores.length === 0, errores.join(' | '));
      const tira = await s.capturar('02-catalogo');
      diag(`tira: ${tira}`);
    },
  },
], {
  antes: async () => { s = await abrir('index.html'); },
  despues: async () => { await s?.cerrar(); },
});
