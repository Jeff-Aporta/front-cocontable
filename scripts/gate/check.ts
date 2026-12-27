// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * check.ts — el typecheck del front contra el CONTRATO DEL API.
 *
 *   1. levanta el API local (el mismo de los e2e) y compara los `.d.ts` que fija `deno.json` con los del manifiesto:
 *      si el API cambió una op, falla aquí con el nombre del módulo (`scripts/gate/contrato.ts`);
 *   2. tipa `src/js`, `view`, `tests` y `scripts` con esos `.d.ts` servidos por el API local (sin tocar `deno.json`).
 *
 * Así una op cambiada en el API rompe `deno task check`, no la pantalla. `deno task contrato` actualiza los pines.
 */
import { BASE_API, startApi } from './e2e/api-local.ts';
import { diferencias, manifiestoLocal, MODULOS } from './contrato.ts';
import { z } from 'zod';

const ZManifiesto = z.object({ modulos: z.array(z.object({ nombre: z.string(), tipos: z.string() })) });

const raiz = Deno.cwd();
const deno: Record<string, unknown> = JSON.parse(await Deno.readTextFile(`${raiz}/deno.json`));
const imports = z.record(z.string(), z.string()).parse(deno['imports']);
const api = await startApi(raiz);
let codigo = 1;
const temporal = `${raiz}/deno.check.tmp.json`;
try {
  const manifiesto = await manifiestoLocal();
  const problemas = diferencias(manifiesto, imports);
  if (problemas.length) {
    console.error(`check: el contrato del API cambió y el front no.\n  - ${problemas.join('\n  - ')}\nCorre \`deno task contrato\` y revisa lo que \`deno task check\` deje en rojo.`);
  } else {
    const locales: Record<string, string> = {};
    for (const m of ZManifiesto.parse(manifiesto).modulos) {
      const alias = MODULOS[m.nombre];
      if (alias) locales[alias] = `${BASE_API}/${m.tipos}`;
    }
    await Deno.writeTextFile(temporal, JSON.stringify({ ...deno, imports: { ...imports, ...locales } }));
    const host = new URL(BASE_API).host;
    const salida = await new Deno.Command(Deno.execPath(), {
      args: ['check', '--no-lock', '--config', temporal, `--allow-import=api-cocontable.jeffaporta.workers.dev,cdn.jsdelivr.net,jsr.io,${host}`, 'src/js/', 'view/', 'tests/', 'scripts/'],
      cwd: raiz,
      stdout: 'inherit',
      stderr: 'inherit',
    }).output();
    codigo = salida.code;
  }
} finally {
  await Deno.remove(temporal).catch(() => {});
  await api.apagar();
}
Deno.exit(codigo);
