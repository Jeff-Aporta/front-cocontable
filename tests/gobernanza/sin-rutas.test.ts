// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * sin-rutas.test.ts — guardián del FRONT: ninguna pantalla escribe una ruta, un método HTTP ni un `fetch` a un API.
 *
 * Cada regla tiene su prueba en rojo (un fragmento que la rompe tiene que dar hallazgo) y la del árbol real en verde.
 * El detector es `scripts/gate/sin-rutas.ts`; la lista cerrada de ficheros con `fetch` vive ahí, con su motivo.
 */
import { definirPruebas } from '@iswc/pruebas';
import { FETCH_PERMITIDO, revisarCodigo, revisarRaiz } from '../../scripts/gate/sin-rutas.ts';

const RAIZ = Deno.cwd();
const reglasDe = (archivo: string, codigo: string): string[] => revisarCodigo(archivo, codigo).map((h) => h.regla);

export default definirPruebas([
  {
    nombre: 'sin-rutas: un fetch a un API en una vista se detecta (rojo)',
    categoria: 'what',
    correr({ expect }) {
      const regla = reglasDe('view/ventas/components/x.ts', "const r = await fetch(`${base}/documentos`);");
      expect('un fetch en una vista da hallazgo', regla.includes('fetch a mano'), regla.join(','));
    },
  },
  {
    nombre: 'sin-rutas: un método HTTP escrito se detecta (rojo)',
    categoria: 'what',
    correr({ expect }) {
      const regla = reglasDe('src/js/core/x.ts', "const metodo = 'POST';");
      expect('un método HTTP escrito da hallazgo', regla.includes('método HTTP escrito'), regla.join(','));
      expect('el transporte de los controllers sí mira el método', reglasDe('src/js/core/controladores.ts', "const m = 'GET';").length === 0);
    },
  },
  {
    nombre: 'sin-rutas: las llamadas viejas (pedir, api.get, rutaLista) se detectan (rojo)',
    categoria: 'what',
    correr({ expect }) {
      for (const codigo of ["await pedir('GET', 'perfil');", "await api.lista('terceros');", "const x = def.rutaUno;"]) {
        const regla = reglasDe('view/inicio/components/x.ts', codigo);
        expect(`«${codigo}» da hallazgo`, regla.includes('llamada vieja al API'), regla.join(','));
      }
    },
  },
  {
    nombre: 'sin-rutas: baseApi() fuera de core/api.ts se detecta (rojo)',
    categoria: 'what',
    correr({ expect }) {
      expect('baseApi en una vista da hallazgo', reglasDe('view/inicio/components/x.ts', 'const u = baseApi();').length === 1);
      expect('baseApi en core/api.ts es lo permitido', reglasDe('src/js/core/api.ts', 'const u = baseApi();').length === 0);
    },
  },
  {
    nombre: 'sin-rutas: un fetch en un fichero de la lista cerrada, o en un comentario, no es hallazgo (verde)',
    categoria: 'what',
    correr({ expect }) {
      for (const archivo of Object.keys(FETCH_PERMITIDO)) expect(`${archivo} puede llamar a fetch`, reglasDe(archivo, 'await fetch(url);').length === 0);
      expect('un fetch comentado no cuenta', reglasDe('view/x.ts', "// await fetch('/x');\n/* pedir('GET', 'x') */\nconst a = 1;").length === 0);
    },
  },
  {
    nombre: 'sin-rutas: src y view del front no escriben rutas, métodos HTTP ni fetch a un API',
    categoria: 'what',
    async correr({ expect }) {
      const hallazgos = await revisarRaiz(RAIZ);
      const detalle = hallazgos.map((h) => `${h.archivo}:${h.linea} ${h.regla}: ${h.texto}`).join(' | ');
      expect('ningún fichero escribe una ruta ni un fetch a un API', hallazgos.length === 0, detalle);
    },
  },
]);
