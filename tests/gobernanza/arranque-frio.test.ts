/**
 * arranque-frio.test.ts — qué hace el front cuando el API tarda en despertar (WHAT).
 *
 *   W-FRIO-01  una lectura que recibe 503 se repite una vez y devuelve la respuesta buena
 *   W-FRIO-02  una escritura que recibe 503 no se repite sola
 *   W-FRIO-03  si la primera carga de los controllers falla, la siguiente lo vuelve a intentar
 */
import { definirPruebas } from '@iswc/pruebas';
import { cargarControllers, pedirConReintento } from '../../src/js/core/controladores.ts';

/** Un API de mentira que responde, en orden, los estados dados (el último se repite) y cuenta las peticiones. */
function servidor(estados: number[]): { base: string; peticiones: () => number; cerrar: () => Promise<void> } {
  let n = 0;
  const s = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen: () => {} }, () => {
    const status = estados[Math.min(n, estados.length - 1)] ?? 200;
    n++;
    return Response.json({ n }, { status });
  });
  return { base: `http://127.0.0.1:${s.addr.port}/api`, peticiones: () => n, cerrar: () => s.shutdown() };
}

export default definirPruebas([
  {
    nombre: 'arranque W-FRIO-01 una lectura con 503 se repite una vez',
    categoria: 'what',
    async correr({ eq }) {
      const s = servidor([503, 200]);
      const r = await pedirConReintento(`${s.base}/salud`);
      eq('llega la respuesta buena', r.status, 200);
      await r.body?.cancel();
      const conRequest = servidor([503, 200]);
      const r2 = await pedirConReintento(new Request(`${conRequest.base}/salud`));
      eq('también cuando se pide con un Request', r2.status, 200);
      await r2.body?.cancel();
      await s.cerrar();
      await conRequest.cerrar();
    },
  },
  {
    nombre: 'arranque W-FRIO-02 una escritura con 503 no se repite',
    categoria: 'what',
    async correr({ eq }) {
      const s = servidor([503, 200]);
      const r = await pedirConReintento(`${s.base}/caja`, { method: 'POST', body: '{}' });
      eq('se ve el 503', r.status, 503);
      await r.body?.cancel();
      eq('una sola petición', s.peticiones(), 1);
      await s.cerrar();
    },
  },
  {
    nombre: 'arranque W-FRIO-03 una carga que falló se vuelve a intentar',
    categoria: 'what',
    async correr({ eq, expect }) {
      const s = servidor([500]);
      const cargar = (): Promise<boolean> =>
        cargarControllers(s.base, { token: () => null, empresa: () => 'demo', sesionRechazada: () => {} }).then(() => true, () => false);
      expect('la primera falla', !(await cargar()), 'no falló');
      await cargar();
      eq('la segunda vuelve a pedir el manifiesto', s.peticiones(), 2);
      await s.cerrar();
    },
  },
]);
