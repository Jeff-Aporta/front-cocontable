// @contexto AGENTS.md · agents/specs/foundation/80-plugin.md
/**
 * plugin.ts — el descriptor del PLUGIN que publica la app: lo que el build (`src/utils/build.ts`) le pasa al
 * kit (`construirApp`) para que escriba `dist/cdn/plugin.json` (el contrato `iswc-plugin/v1`).
 *
 * El kit escribe el manifiesto (nombre, repo, prefijo, pin del kit, tags, deps, chunks y hashes) y le suma lo
 * que la app declara (vistas, layout, rutas y datos). Aquí se arma ese descriptor y se comprueba que no
 * miente: un tag que la app no publica (o que no lleva su prefijo) rompe a quien monta el plugin, así que el
 * build falla antes de publicar nada. Las páginas, los layouts y las rutas los valida el propio kit (que
 * sabe dónde está el repo).
 */
import { PREFIJO } from '../js/kit-tags.ts';
import { PLUGIN_APP, PLUGIN_REPO, PLUGIN_TITULO, PLUGIN_VERSION } from '../js/consts/plugin/constantes.ts';
import { type PluginApp, PluginAppSchema } from '../js/consts/plugin/schemas.ts';
import { datosPlugin, layoutsPlugin, rutasPlugin, vistasPlugin } from '../js/consts/plugin/vistas.ts';

/**
 * Comprueba que un tag del plugin lo publica la app y que lleva su prefijo (un tag, un solo plugin).
 */
function comprobarTag(ambito: string, tag: string, publicados: string[]): void {
  if (!tag.startsWith(`${PREFIJO}-`)) throw new Error(`plugin: ${ambito}: el tag ${tag} no lleva el prefijo ${PREFIJO}-`);
  if (!publicados.includes(tag)) throw new Error(`plugin: ${ambito}: el tag ${tag} no lo publica la app`);
}

/**
 * El plugin que la app publica: su nombre, su repo, lo que muestra el catálogo y lo que el gateway enruta.
 *
 * @param publicados Los tags que la app publica (los que van al registrador y al manifiesto).
 */
export function pluginApp(publicados: string[]): PluginApp {
  const vistas = vistasPlugin();
  const layouts = layoutsPlugin();
  const rutas = rutasPlugin();
  const datos = datosPlugin();
  for (const [nombre, layout] of Object.entries(layouts)) {
    for (const tag of layout.tags) comprobarTag(`el layout ${nombre}`, tag, publicados);
  }
  for (const [nombre, vista] of Object.entries(vistas)) {
    for (const tag of vista.tags) comprobarTag(`la vista ${nombre}`, tag, publicados);
  }
  return PluginAppSchema.parse({
    app: PLUGIN_APP,
    repo: PLUGIN_REPO,
    titulo: PLUGIN_TITULO,
    version: PLUGIN_VERSION,
    vistas,
    layouts,
    rutas,
    datos,
  });
}
