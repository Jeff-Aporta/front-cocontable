// @contexto AGENTS.md · agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * contrato.ts — el contrato de tipos del API: los `.d.ts` que el front importa (`@cocontable/dominio`,
 * `@cocontable/identity`) tienen que ser LOS QUE SIRVE el API de hoy.
 *
 * El nombre de cada `.d.ts` lleva el hash de su contenido. Cuando el API cambia una op (su entrada, su salida, una
 * ruta), el hash cambia: este paso compara el que fija `deno.json` con el que publica el manifiesto del API local y
 * falla con el nombre del módulo que cambió. Se arregla con `deno task contrato` (reescribe los pines) y a partir de
 * ahí `deno task check` tipa el front contra los tipos nuevos: lo que ya no cuadra falla ahí, no en pantalla.
 *
 *   deno run -A scripts/gate/contrato.ts            compara y sale con 1 si hay diferencias
 *   deno run -A scripts/gate/contrato.ts --escribir reescribe los pines de deno.json
 */
import { apiDir, BASE_API, startApi } from './e2e/api-local.ts';
import { z } from 'zod';

/** Los módulos del API cuyos tipos importa el front, con su nombre en el mapa de imports. */
export const MODULOS: Record<string, string> = { dominio: '@cocontable/dominio', identity: '@cocontable/identity' };

const ZManifiesto = z.object({ modulos: z.array(z.object({ nombre: z.string(), tipos: z.string() })) });
const ZDeno = z.object({ imports: z.record(z.string(), z.string()) });

/** Lo que cambia entre el contrato del API y los pines del front (una frase por diferencia). */
export function diferencias(manifiesto: unknown, imports: Record<string, string>): string[] {
  const m = ZManifiesto.parse(manifiesto);
  const problemas: string[] = [];
  for (const [modulo, alias] of Object.entries(MODULOS)) {
    const publicado = m.modulos.find((x) => x.nombre === modulo)?.tipos;
    if (!publicado) {
      problemas.push(`el API ya no publica el módulo «${modulo}»`);
      continue;
    }
    const fijado = imports[alias] ?? '';
    if (!fijado.endsWith(`/${publicado}`)) problemas.push(`${alias}: deno.json fija ${fijado.split('/').pop() ?? '(nada)'} y el API publica ${publicado.split('/').pop()}`);
  }
  return problemas;
}

/** Los pines de deno.json reescritos con el contrato del manifiesto (conservan la dirección del API que ya tenían). */
export function pinesNuevos(manifiesto: unknown, imports: Record<string, string>): Record<string, string> {
  const m = ZManifiesto.parse(manifiesto);
  const salida: Record<string, string> = {};
  for (const [modulo, alias] of Object.entries(MODULOS)) {
    const publicado = m.modulos.find((x) => x.nombre === modulo)?.tipos;
    const actual = imports[alias] ?? '';
    const base = actual.slice(0, actual.indexOf('/public-controllers/'));
    if (publicado && base) salida[alias] = `${base}/${publicado}`;
  }
  return salida;
}

/** El manifiesto del API local (con sus datos temporales). */
export async function manifiestoLocal(): Promise<unknown> {
  const res = await fetch(`${BASE_API}/public-controllers`);
  if (!res.ok) throw new Error(`el API local respondió ${res.status} al pedir el manifiesto`);
  return res.json();
}

if (import.meta.main) {
  const raiz = Deno.cwd();
  const deno = ZDeno.parse(JSON.parse(await Deno.readTextFile(`${raiz}/deno.json`)));
  const api = await startApi(raiz);
  try {
    const manifiesto = await manifiestoLocal();
    const problemas = diferencias(manifiesto, deno.imports);
    if (Deno.args.includes('--escribir')) {
      const crudo: Record<string, unknown> = JSON.parse(await Deno.readTextFile(`${raiz}/deno.json`));
      const imports = ZDeno.parse(crudo).imports;
      crudo['imports'] = { ...imports, ...pinesNuevos(manifiesto, imports) };
      await Deno.writeTextFile(`${raiz}/deno.json`, `${JSON.stringify(crudo, null, 2)}\n`);
      console.log(`contrato: pines reescritos (${problemas.length} diferencias, API en ${await apiDir(raiz)})`);
    } else if (problemas.length) {
      console.error(`contrato: el API cambió y el front no.\n  - ${problemas.join('\n  - ')}\nCorre \`deno task contrato\` y revisa lo que \`deno task check\` deje en rojo.`);
      Deno.exitCode = 1;
    } else {
      console.log('contrato: los tipos del front son los que publica el API');
    }
  } finally {
    await api.apagar();
  }
}
