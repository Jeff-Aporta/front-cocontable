// @contexto AGENTS.md · agents/specs/foundation/80-plugin.md
/**
 * schemas.ts — los TIPOS de lo que CoContable publica como PLUGIN del ecosistema: sus VISTAS, su LAYOUT,
 * sus RUTAS y sus DATOS.
 *
 * Es el contrato `iswc-plugin/v1` (el del kit): lo que lleva el manifiesto `dist/cdn/plugin.json` y lo que
 * el catálogo del ecosistema (`iswc-catalogo/v1`) indexa para que el gateway enrute una ruta a la vista que
 * la sirve.
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): los schemas los derivan con Zod.
 */
import { z } from '../../base/zod.js';

/** Una vista: la página que abre, los tags que necesita y el armazón que la envuelve. */
export const VistaPluginSchema = z.object({
  titulo: z.string(),
  ruta: z.string(),
  tags: z.array(z.string()),
  layout: z.string().optional(),
});
export type VistaPlugin = z.infer<typeof VistaPluginSchema>;

/** Un armazón: el shell de la app, con la página que lo monta y los tags que lo componen. */
export const LayoutPluginSchema = z.object({
  titulo: z.string(),
  ruta: z.string().optional(),
  tags: z.array(z.string()),
});
export type LayoutPlugin = z.infer<typeof LayoutPluginSchema>;

/** De dónde saca sus datos el plugin (informativo: el API, la autenticación y la sesión). */
export const DatosPluginSchema = z.object({
  api: z.object({ porDefecto: z.string(), seCambiaCon: z.string(), cabeceraEmpresa: z.string() }),
  autenticacion: z.object({ tipo: z.string(), cabecera: z.string(), token: z.string() }),
  sesion: z.string(),
  documentacion: z.string(),
});
export type DatosPlugin = z.infer<typeof DatosPluginSchema>;

/** El plugin que publica la app: lo que el build le pasa al kit (`construirApp`) para que escriba el manifiesto. */
export const PluginAppSchema = z.object({
  app: z.string(),
  repo: z.string(),
  titulo: z.string(),
  version: z.string(),
  vistas: z.record(z.string(), VistaPluginSchema),
  layouts: z.record(z.string(), LayoutPluginSchema),
  rutas: z.record(z.string(), z.string()),
  datos: DatosPluginSchema,
});
export type PluginApp = z.infer<typeof PluginAppSchema>;

/** El prefijo de un plugin: minúsculas, dígitos y guiones, con el guion final (`coco-`). */
const PREFIJO_PLUGIN = /^[a-z][a-z0-9]*-$/;

/**
 * El manifiesto que publica la app (`dist/cdn/plugin.json`): el contrato `iswc-plugin/v1` del kit.
 *
 * Es el MISMO contrato que el kit valida al cargarlo (`ManifiestoExternoSchema`): el prefijo lleva guion final,
 * el registrador es el del prefijo y ningún tag se sale del prefijo (un tag, un solo plugin).
 */
export const ManifiestoPluginSchema = z.object({
  schema: z.literal('iswc-plugin/v1'),
  app: z.string(),
  repo: z.string(),
  prefijo: z.string(),
  titulo: z.string().optional(),
  version: z.string().optional(),
  loader: z.string(),
  kit: z.object({ repo: z.string(), sha: z.string() }),
  tags: z.record(z.string(), z.string()),
  deps: z.record(z.string(), z.array(z.string())),
  chunks: z.array(z.string()).optional(),
  hashes: z.record(z.string(), z.string()),
  vistas: z.record(z.string(), VistaPluginSchema),
  layouts: z.record(z.string(), LayoutPluginSchema),
  rutas: z.record(z.string(), z.string()),
  datos: DatosPluginSchema,
}).superRefine((m, ctx) => {
  if (!PREFIJO_PLUGIN.test(m.prefijo)) {
    ctx.addIssue({ code: 'custom', path: ['prefijo'], message: 'el prefijo va en minúsculas y con guion final (coco-)' });
  }
  const esperado = `${m.prefijo.replace(/-$/, '')}Loader.min.mjs`;
  if (m.loader !== esperado) ctx.addIssue({ code: 'custom', path: ['loader'], message: `el loader debe ser ${esperado}` });
  for (const tag of Object.keys(m.tags)) {
    if (!tag.startsWith(m.prefijo)) {
      ctx.addIssue({ code: 'custom', path: ['tags', tag], message: `el tag debe empezar por ${m.prefijo}` });
    }
  }
});
export type ManifiestoPlugin = z.infer<typeof ManifiestoPluginSchema>;
