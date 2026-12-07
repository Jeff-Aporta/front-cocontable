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
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
import { detectarVendor } from '../../scripts/gate/detectar-vendor-controllers.mjs';

/** La raíz del front (donde vive el código que se revisa). */
const RAIZ = Deno.cwd();
/** El manifiesto que publica el API (el contrato: los nombres de sus entidades). */
const CONTRATO = 'https://api-cocontable.jeffaporta.workers.dev/api/public-controllers';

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
    async correr({ expect, saltar }) {
      let hayContrato = true;
      try {
        const r = await fetch(CONTRATO, { signal: AbortSignal.timeout(8000) });
        hayContrato = r.ok;
      } catch {
        hayContrato = false;
      }
      if (!hayContrato) saltar(`el API no publica el manifiesto (${CONTRATO}): sin contrato no se evalúa la regla`);
      const hallazgos = await detectarVendor(RAIZ, CONTRATO);
      const detalle = hallazgos.map((h) => `${h.tipo} ${h.archivo}: ${h.detalle}`).join(' | ');
      expect('ningún *.schemas.ts del front redeclara entidades del contrato', hallazgos.length === 0, detalle);
    },
  },
]);
