// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * vendor-controllers.test.ts — guardián del FRONT: no puede vendorizar los controllers de DER ni importarlos directamente.
 *
 * El front consume los MÓDULOS que sirve su API (`GET public-controllers`): en su código no debe quedar una copia de
 * DER en `vendor/der/`, ni un cliente de DER vendorizado, ni un import directo de `@Jeff-Aporta/DER`, ni un
 * `*.schemas.ts` que redeclare entidades del contrato.
 *
 * El detector es el del front (`scripts/gate/detectar-vendor-controllers.mjs`), sin dependencias: el mismo que corre
 * `deno task test:vendor` y el pre-push.
 */
import { definirPruebas } from '@iswc/pruebas';
import { BASE_API, startApi } from '../../scripts/gate/e2e/api-local.ts';
import { detectarVendor } from '../../scripts/gate/detectar-vendor-controllers.mjs';

/** La raíz del front (donde vive el código que se revisa). */
const RAIZ = Deno.cwd();
/** El manifiesto que publica el API local de los e2e (el contrato: los nombres de sus entidades). */
const CONTRATO = `${BASE_API}/public-controllers`;

export default definirPruebas([
  {
    nombre: 'vendor: el front no vendoriza controllers de DER ni los importa directamente',
    categoria: 'what',
    async correr({ expect }) {
      const hallazgos = await detectarVendor(RAIZ, null);
      const detalle = hallazgos.map((h) => `${h.tipo} ${h.archivo}: ${h.detalle}`).join(' | ');
      expect('el front no vendoriza controllers de DER ni los importa directamente', hallazgos.length === 0, detalle);
    },
  },
  {
    nombre: 'vendor: ningún *.schemas.ts del front redeclara entidades del contrato',
    categoria: 'what',
    async correr({ expect }) {
      const api = await startApi(RAIZ);
      try {
        const hallazgos = await detectarVendor(RAIZ, CONTRATO);
        const detalle = hallazgos.map((h) => `${h.tipo} ${h.archivo}: ${h.detalle}`).join(' | ');
        expect('ningún *.schemas.ts del front redeclara entidades del contrato', hallazgos.length === 0, detalle);
      } finally {
        await api.apagar();
      }
    },
  },
]);
