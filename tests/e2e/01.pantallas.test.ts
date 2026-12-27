// @contexto agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * 01.pantallas.test.ts — las pantallas con sesión: pintan datos y guardan, con datos inventados.
 *
 * La cuenta, la empresa, los terceros, el producto y las facturas nacen por los controllers del API local
 * (`sembrar.ts`); la página entra con ese token. Cada pantalla pedida por las operaciones del API se mira:
 *   - catálogo: lista los clientes sembrados y GUARDA un centro de costo nuevo desde su ficha;
 *   - ajustes: lista la empresa y el equipo;
 *   - cartera: pinta la factura a crédito y GUARDA un abono (baja el saldo);
 *   - documentos: lista las facturas y abre el detalle.
 * Sin errores de consola.
 */
import { definirPruebas } from '@iswc/pruebas';
import { abrir, enSombra } from '../../scripts/gate/e2e/harness.ts';
import { sembrar } from './sembrar.ts';
import type { Sembrado, Sesion } from './schemas.ts';

let s: Sesion;
let datos: Sembrado;

const dormir = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const erroresPropios = (errores: string[]): string[] => errores.filter((e) => !/failed to fetch|networkerror|err_connection|load failed|fetch failed/i.test(e));

/** Espera a que `cond` dé verdadero (hasta ~15 s). */
async function hasta(cond: () => Promise<boolean>): Promise<boolean> {
  for (let i = 0; i < 100; i++) {
    if (await cond()) return true;
    await dormir(150);
  }
  return false;
}

/** Abre un módulo del menú y espera su componente (el último con esa etiqueta en el panel de trabajo). */
async function abrirModulo(modulo: string, tag: string): Promise<boolean> {
  await enSombra(s.page, ['coco-app', 'nav.nav', `button[data-modulo="${modulo}"]`], 'click');
  return await hasta(() => s.page.evaluate((t: string) => (document.querySelector('coco-app')?.shadowRoot?.querySelectorAll(`main.trabajo ${t}`).length ?? 0) > 0, tag));
}

/** Cuántas filas pinta la primera tabla del componente. */
const filas = (tag: string): Promise<number> => s.page.evaluate((t: string) => {
  const todos = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll(`main.trabajo ${t}`);
  const vista = todos?.[todos.length - 1];
  const grid = vista?.shadowRoot?.querySelector('coco-tabla')?.shadowRoot?.querySelector('iswc-ag-grid');
  return grid?.shadowRoot?.querySelectorAll('[role="row"] [role="gridcell"]:first-child, tbody tr').length ?? 0;
}, tag);

/** Espera a que la tabla tenga al menos `minimo` filas. */
const conFilas = async (tag: string, minimo: number): Promise<number> => {
  let n = 0;
  await hasta(async () => (n = await filas(tag)) >= minimo);
  return n;
};

/** El texto de la vista (para buscar una cifra o un título). */
const textoDe = (tag: string): Promise<string> => s.page.evaluate((t: string) => {
  const todos = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll(`main.trabajo ${t}`);
  return todos?.[todos.length - 1]?.shadowRoot?.textContent ?? '';
}, tag);

/** El saldo (solo dígitos) que enseña la cartera en su tarjeta «Saldo». */
const saldo = (): Promise<string> => s.page.evaluate(() => {
  const todos = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-cartera');
  const valor = todos?.[todos.length - 1]?.shadowRoot?.querySelector('iswc-stat[label="Saldo"]')?.getAttribute('value') ?? '';
  return valor.split('').filter((x) => x >= '0' && x <= '9').join('');
});

/** El error que enseña la ficha abierta de la vista (vacío si no hay). */
const errorFicha = (tag: string): Promise<string> => s.page.evaluate((t: string) => {
  const todos = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll(`main.trabajo ${t}`);
  const ficha = todos?.[todos.length - 1]?.shadowRoot?.querySelector('coco-ficha') as (HTMLElement & { props: { error: string; abierta: boolean } }) | null | undefined;
  return `${ficha?.props?.abierta ? 'abierta' : 'cerrada'}${(ficha?.props as { guardando?: boolean } | undefined)?.guardando ? ' guardando' : ''}: ${ficha?.props?.error ?? ''}`;
}, tag);

export default definirPruebas([
  {
    nombre: 'pantallas: el catálogo de centros de costo pinta datos y guarda uno nuevo por su controller',
    categoria: 'what',
    async correr({ expect }) {
      expect('se abre el catálogo de centros de costo', await abrirModulo('centros', 'coco-catalogo'));
      const antes = await conFilas('coco-catalogo', 1);
      expect('la empresa sembrada trae centros de costo', antes >= 1, `${antes} filas`);
      const guardado = await s.page.evaluate(() => {
        const vistas = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-catalogo');
        const vista = vistas?.[vistas.length - 1];
        const crear = vista?.shadowRoot?.querySelector<HTMLElement>('[data-crear]');
        crear?.click();
        return Boolean(crear);
      });
      expect('hay botón de crear', guardado === true);
      await dormir(600);
      const lleno = await s.page.evaluate(() => {
        const vistas = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-catalogo');
        const ficha = vistas?.[vistas.length - 1]?.shadowRoot?.querySelector('coco-ficha')?.shadowRoot;
        const poner = (campo: string, valor: string): void => {
          const el = ficha?.querySelector<HTMLInputElement>(`[data-campo="${campo}"]`);
          if (el) el.value = valor;
        };
        poner('codigo', 'CC-E2E');
        poner('nombre', 'Centro de prueba e2e');
        ficha?.querySelector<HTMLElement>('[data-guardar]')?.click();
        return Boolean(ficha?.querySelector('[data-guardar]'));
      });
      expect('la ficha tiene su botón de guardar', lleno === true);
      const despues = await hasta(async () => (await filas('coco-catalogo')) > antes);
      expect('el centro nuevo aparece en la tabla (guardó por el controller)', despues, `${await filas('coco-catalogo')} filas, antes ${antes}; ficha ${await errorFicha('coco-catalogo')}`);
    },
  },
  {
    nombre: 'pantallas: los clientes del catálogo salen del controller de terceros',
    categoria: 'what',
    async correr({ expect }) {
      expect('se abre el catálogo de clientes', await abrirModulo('clientes', 'coco-catalogo'));
      const n = await conFilas('coco-catalogo', 1);
      expect('el cliente inventado aparece', n >= 1, `${n} filas`);
      expect('el nombre del cliente se ve', (await textoDe('coco-catalogo')).length > 0);
    },
  },
  {
    nombre: 'pantallas: ajustes lista la empresa y el equipo con las operaciones del API',
    categoria: 'what',
    async correr({ expect }) {
      expect('se abre Empresas y equipo', await abrirModulo('empresas', 'coco-ajustes'));
      const n = await conFilas('coco-ajustes', 1);
      expect('la tabla de empresas pinta la empresa sembrada', n >= 1, `${n} filas`);
      expect('el título es el de la sección', (await textoDe('coco-ajustes')).includes('Empresas y equipo'));
    },
  },
  {
    nombre: 'pantallas: cartera pinta la factura a crédito y guarda un abono que baja el saldo',
    categoria: 'what',
    async correr({ expect }) {
      expect('se abre la cartera por cobrar', await abrirModulo('cxc', 'coco-cartera'));
      const n = await conFilas('coco-cartera', 1);
      expect('la factura a crédito está en la cartera', n >= 1, `${n} filas`);
      expect('el saldo inicial es el de la factura (23.800)', await hasta(async () => (await saldo()) === '23800'), await saldo());
      const abrio = await s.page.evaluate(() => {
        const vistas = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-cartera');
        const tabla = vistas?.[vistas.length - 1]?.shadowRoot?.querySelector('coco-tabla') as (HTMLElement & { props: { filas: unknown[] } }) | null | undefined;
        const fila = tabla?.props?.filas?.[0];
        if (!tabla || !fila) return false;
        tabla.dispatchEvent(new CustomEvent('coco-fila', { detail: { fila }, bubbles: true, composed: true }));
        return true;
      });
      expect('se abre la ficha del abono al elegir el documento', abrio === true);
      await dormir(700);
      const guardo = await s.page.evaluate(() => {
        const vistas = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-cartera');
        const ficha = vistas?.[vistas.length - 1]?.shadowRoot?.querySelector('coco-ficha')?.shadowRoot;
        const valor = ficha?.querySelector<HTMLInputElement>('[data-campo="valor"]');
        if (valor) valor.value = '10000';
        const boton = ficha?.querySelector<HTMLElement>('[data-guardar]');
        boton?.click();
        return Boolean(boton);
      });
      expect('la ficha del abono tiene su botón de guardar', guardo === true);
      expect('el saldo bajó a 13.800 tras el abono', await hasta(async () => (await saldo()) === '13800'), `${await saldo()}; ficha ${await errorFicha('coco-cartera')}`);
      expect('la ficha del abono se cerró al guardar', (await errorFicha('coco-cartera')).startsWith('cerrada'), await errorFicha('coco-cartera'));
    },
  },
  {
    nombre: 'pantallas: documentos lista las facturas y abre el detalle de una',
    categoria: 'what',
    async correr({ expect }) {
      expect('se abre Facturas', await abrirModulo('facturas', 'coco-documentos'));
      const n = await conFilas('coco-documentos', 1);
      expect('la factura de venta aparece', n >= 1, `${n} filas`);
      const abrio = await s.page.evaluate(() => {
        const vistas = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-documentos');
        const tabla = vistas?.[vistas.length - 1]?.shadowRoot?.querySelector('coco-tabla') as (HTMLElement & { props: { filas: unknown[] } }) | null | undefined;
        const fila = tabla?.props?.filas?.[0];
        if (!tabla || !fila) return false;
        tabla.dispatchEvent(new CustomEvent('coco-fila', { detail: { fila }, bubbles: true, composed: true }));
        return true;
      });
      expect('se abre el detalle', abrio === true);
      const detalle = await hasta(() => s.page.evaluate(() => {
        const todos = document.querySelector('coco-app')?.shadowRoot?.querySelectorAll('main.trabajo coco-documentos');
        return Boolean(todos?.[todos.length - 1]?.shadowRoot?.querySelector('iswc-dialog[open]'));
      }));
      expect('el detalle de la factura se abre en su diálogo', detalle);
    },
  },
  {
    nombre: 'pantallas: ninguna pantalla dejó errores de consola',
    categoria: 'what',
    async correr({ expect }) {
      const errores = erroresPropios(s.errores());
      expect('sin errores de consola', errores.length === 0, errores.join(' | '));
    },
  },
], {
  antes: async () => {
    datos = await sembrar();
    s = await abrir('index.html');
    await s.page.goto(new URL('src/assets/brand/isotipo.svg', Deno.env.get('E2E_BASE_URL') ?? 'http://127.0.0.1:8851/').href, { waitUntil: 'load' });
    await s.page.evaluate(({ token, empresa }: { token: string; empresa: string }) => {
      localStorage.setItem('coco:token', token);
      localStorage.setItem('coco:empresa', empresa);
    }, { token: datos.token, empresa: datos.empresa });
    await s.page.goto(new URL('index.html', Deno.env.get('E2E_BASE_URL') ?? 'http://127.0.0.1:8851/').href, { waitUntil: 'load' });
    await dormir(2500);
  },
  despues: async () => { await s?.cerrar(); },
});
