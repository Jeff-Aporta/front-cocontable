// @contexto AGENTS.md · agents/specs/foundation/80-plugin.md
/**
 * vistas.ts — lo que CoContable publica como PLUGIN COMPLETO: sus VISTAS, su LAYOUT, sus RUTAS y sus DATOS.
 *
 * Es la fuente ÚNICA: de aquí sale el `dist/cdn/plugin.json` (lo escribe el build con el kit) y, por el
 * sincronizador del kit, las vistas del catálogo del ecosistema (`iswc-catalogo/v1`). Nada se copia a mano:
 * si una vista nace, se cambia o se quita, el manifiesto y el catálogo cambian solos.
 *
 * De donde sale cada cosa:
 *   - los TAGS: `kit-tags.ts` (el registro único de la app) y la galería de la vista de demo;
 *   - la PAGINA de cada vista: su carpeta `view/<vista>/index.html` (la vista aislada de QA);
 *   - el LAYOUT: el shell (`<coco-app>`), el único armazón de la app;
 *   - las RUTAS: una por vista, con el nombre de la vista a la que abren.
 *
 * Las rutas del manifiesto son RELATIVAS AL REPO (`view/inicio/index.html`): el catálogo las convierte en URL
 * con el pin SHA dentro (`https://cdn.jsdelivr.net/gh/<repo>@<sha>/<ruta>`).
 */
import { APP_TAGS, TAG_GALERIA, VIEW_TAGS } from '../../kit-tags.js';
import { LAYOUT_APP, PAGINA_APP } from './constantes.js';
import type { DatosPlugin, LayoutPlugin, VistaPlugin } from './schemas.js';

/** Las vistas de la app, con su página y sus tags (el orden es el del menú). */
const VISTAS: { id: string; titulo: string; pagina: string; tags: string[] }[] = [
  { id: 'inicio', titulo: 'Inicio (el tablero del mes)', pagina: 'view/inicio/index.html', tags: [...VIEW_TAGS.inicio] },
  { id: 'ventas', titulo: 'Ventas (documentos y digitación)', pagina: 'view/ventas/index.html', tags: [...VIEW_TAGS.ventas] },
  { id: 'cartera', titulo: 'Cartera y cierre de caja', pagina: 'view/cartera/index.html', tags: [...VIEW_TAGS.cartera] },
  { id: 'informes', titulo: 'Informes', pagina: 'view/informes/index.html', tags: [...VIEW_TAGS.informes] },
  { id: 'contabilidad', titulo: 'Comprobantes', pagina: 'view/contabilidad/index.html', tags: [...VIEW_TAGS.contabilidad] },
  { id: 'ajustes', titulo: 'Ajustes (empresas, equipo y agentes)', pagina: 'view/ajustes/index.html', tags: [...VIEW_TAGS.ajustes] },
  { id: 'demo', titulo: 'Galería de componentes', pagina: 'view/demo/index.html', tags: [TAG_GALERIA] },
];

/**
 * Las vistas que publica el plugin.
 *
 * Cada vista dice qué página abre (`ruta`), qué tags necesita (`tags`) y qué armazón la envuelve (`layout`). La
 * primera es la app entera (el shell con sus componentes transversales).
 */
export function vistasPlugin(): Record<string, VistaPlugin> {
  const vistas: Record<string, VistaPlugin> = {
    app: { titulo: 'CoContable (la app entera)', ruta: PAGINA_APP, tags: [...APP_TAGS], layout: LAYOUT_APP },
  };
  for (const v of VISTAS) vistas[v.id] = { titulo: v.titulo, ruta: v.pagina, tags: [...v.tags], layout: LAYOUT_APP };
  return vistas;
}

/** Los layouts (armazones) que publica el plugin: el shell de la app. */
export function layoutsPlugin(): Record<string, LayoutPlugin> {
  return {
    [LAYOUT_APP]: { titulo: 'CoContable (el shell de la app)', ruta: PAGINA_APP, tags: [...APP_TAGS] },
  };
}

/** Las rutas públicas del plugin: ruta -> vista que abre. */
export function rutasPlugin(): Record<string, string> {
  const rutas: Record<string, string> = {};
  for (const v of VISTAS) rutas[`/${v.id}`] = v.id;
  return rutas;
}

/** De dónde saca sus datos el plugin (informativo: el API, cómo se autentica y dónde vive la sesión). */
export function datosPlugin(): DatosPlugin {
  return {
    api: {
      porDefecto: 'https://api-cocontable.jeffaporta.workers.dev/api',
      seCambiaCon: 'la meta cocontable-api del HTML (o cocontable-api-local para desarrollo)',
      cabeceraEmpresa: 'x-empresa',
    },
    autenticacion: { tipo: 'bearer', cabecera: 'authorization', token: 'JWT de la sesión' },
    sesion: 'POST usuarios/login (usuarios/registro crea la cuenta)',
    documentacion: 'agents/specs/foundation/ (la fundación normativa de CoContable)',
  };
}
