// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * api-local.ts — el API de `api-cocontable` para los e2e: el mismo `local.ts` de desarrollo, con datos temporales.
 *
 * La app en localhost busca su API en el puerto 8421 (`COCO_API_PORT` lo cambia: el servidor de los e2e reescribe la
 * `<meta>` de `index.html` al servirla). Si ya hay uno respondiendo se usa y no se apaga. La carpeta es la hermana del repo o, en un worktree, la del clon principal; `COCO_API_DIR` la cambia.
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Servidor } from './schemas.ts';

export const PUERTO_API = Number(Deno.env.get('COCO_API_PORT') ?? 8421);
const PORT = PUERTO_API;
export const BASE_API = `http://127.0.0.1:${PORT}/api`;
const BASE = BASE_API;
/** Con la caché de Deno vacía el arranque baja sus dependencias. */
const START_MS = 120_000;

const alive = async (): Promise<boolean> => {
  try {
    const r = await fetch(`${BASE}/salud`, { signal: AbortSignal.timeout(2500) });
    await r.body?.cancel();
    return r.status < 500;
  } catch {
    return false;
  }
};

/** La carpeta del API, o un error que dice dónde se buscó. */
export async function apiDir(root: string): Promise<string> {
  const git = await new Deno.Command('git', { args: ['rev-parse', '--path-format=absolute', '--git-common-dir'], cwd: root, stderr: 'null' }).output();
  const main = dirname(new TextDecoder().decode(git.stdout).trim());
  const places = [Deno.env.get('COCO_API_DIR'), resolve(root, '..', 'api-cocontable'), resolve(main, '..', 'api-cocontable')].filter((d): d is string => !!d);
  const found = places.find((d) => existsSync(join(d, 'local.ts')));
  if (!found) throw new Error(`[e2e] falta api-cocontable: se buscó en ${places.join(', ')}`);
  return found;
}

/** Levanta el API y espera a que conteste. */
export async function startApi(root: string): Promise<Servidor> {
  if (await alive()) return { base: BASE, apagar: async () => {} };
  const data = await Deno.makeTempDir({ prefix: 'coco-e2e-' });
  const child = new Deno.Command(Deno.execPath(), {
    args: ['run', '-A', 'local.ts'],
    cwd: await apiDir(root),
    env: { PUERTO: String(PORT), DATA_DIR: data },
    stdout: 'null',
    stderr: 'inherit',
  }).spawn();
  let stopped = false;
  void child.status.then(() => { stopped = true; });
  const apagar = async (): Promise<void> => {
    if (!stopped) child.kill('SIGTERM');
    await child.status;
    await Deno.remove(data, { recursive: true }).catch(() => {});
  };
  for (const end = Date.now() + START_MS; Date.now() < end && !stopped;) {
    if (await alive()) {
      console.log(`[e2e] API local arriba en ${BASE} (datos en ${data})`);
      return { base: BASE, apagar };
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  await apagar();
  throw new Error(`[e2e] el API local no respondió en ${BASE}`);
}
