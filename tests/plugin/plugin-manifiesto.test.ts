// @contexto AGENTS.md · agents/specs/foundation/80-plugin.md
// plugin-manifiesto.test.ts — guardián del contrato `iswc-plugin/v1` de CoContable: la app es un plugin COMPLETO del
// ecosistema (vistas, layout, rutas y datos) y el manifiesto que publica no miente sobre lo que vende.
//
//   [W-PLUG-01] dist/cdn/plugin.json cumple el contrato del kit: schema, app, repo, prefijo, loader y pin del kit
//   [W-PLUG-02] los tags del manifiesto = APP_TAGS + VIEW_TAGS + la galería (ni uno más, ni uno menos) y cada href existe
//   [W-PLUG-02] cocoLoader.min.mjs registra exactamente los mismos tags (el manifiesto no miente)
//   [W-PLUG-03] el manifiesto declara sus vistas (la página, los tags y el layout) y su layout (el shell)
//   [W-PLUG-04] cada vista abre una página que existe, usa un layout declarado y toda ruta abre una vista declarada
//   [W-PLUG-05] el manifiesto dice de dónde saca sus datos el plugin
//   [W-PLUG-06] el manifiesto declara el cierre (chunks) y el hash de lo que publica
import { definirPruebas } from '@iswc/pruebas';
import { APP_TAGS, PREFIJO, TAG_GALERIA, VIEW_TAGS } from '../../src/js/kit-tags.ts';
import { ISWC_LOADER_HREF } from '../../src/js/iswc.ts';
import { LAYOUT_APP, PLUGIN_APP, PLUGIN_KIT_REPO, PLUGIN_REPO } from '../../src/js/consts/plugin/constantes.ts';
import { type ManifiestoPlugin, ManifiestoPluginSchema } from '../../src/js/consts/plugin/schemas.ts';
import { vistasPlugin } from '../../src/js/consts/plugin/vistas.ts';

const raiz = new URL('../../', import.meta.url);
const cdn = new URL('dist/cdn/', raiz);
const leer = (url: URL): Promise<string | null> => Deno.readTextFile(url).catch(() => null);
const existe = (url: URL): Promise<boolean> => Deno.stat(url).then(() => true).catch(() => false);

/** El SHA de 40 hex del kit que usa la app (el pin de `src/js/iswc.ts`). */
const pinDelRepo = (): string => ISWC_LOADER_HREF.match(/@([0-9a-f]{40})\//)?.[1] ?? '';

/** Todos los tags del registro único, con la carpeta donde viven sus cuatro archivos. */
const porTag = new Map<string, string>([
  ...APP_TAGS.map((tag) => [tag, `src/js/components/${PREFIJO}/${tag}`] as [string, string]),
  ...Object.entries(VIEW_TAGS).flatMap(([vista, tags]) => tags.map((tag) => [tag, `view/${vista}/components/${tag}`] as [string, string])),
  [TAG_GALERIA, `view/demo/components/${TAG_GALERIA}`] as [string, string],
]);

/** El manifiesto publicado (lo escribe el build): si no está, el build no corrió. */
async function manifiesto(): Promise<ManifiestoPlugin> {
  const texto = await leer(new URL('plugin.json', cdn));
  if (texto === null) throw new Error('falta dist/cdn/plugin.json: ejecuta deno task build');
  return ManifiestoPluginSchema.parse(JSON.parse(texto));
}

export default definirPruebas([
  {
    nombre: 'plugin W-PLUG-01 el manifiesto cumple el contrato iswc-plugin/v1 del kit',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      expect('schema', m.schema === 'iswc-plugin/v1', m.schema);
      expect('app', m.app === PLUGIN_APP, m.app);
      expect('repo', m.repo === PLUGIN_REPO, m.repo);
      expect('prefijo', m.prefijo === `${PREFIJO}-`, m.prefijo);
      expect('loader', m.loader === `${PREFIJO}Loader.min.mjs`, m.loader);
      expect('kit.repo', m.kit.repo === PLUGIN_KIT_REPO, m.kit.repo);
      expect('kit.sha', m.kit.sha === pinDelRepo(), `${m.kit.sha} != ${pinDelRepo()}`);
    },
  },
  {
    nombre: 'plugin W-PLUG-02 el manifiesto publica TODOS los tags del registro y cada href existe',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      const publicados = Object.keys(m.tags).sort();
      const registrados = [...porTag.keys()].sort();
      expect('tags de mas', publicados.filter((t) => !registrados.includes(t)).join(', ') || 'ninguno', 'sobran en el manifiesto');
      expect('tags de menos', registrados.filter((t) => !publicados.includes(t)).join(', ') || 'ninguno', 'faltan en el manifiesto');
      for (const [tag, href] of Object.entries(m.tags)) {
        const limpio = href.split('?')[0] ?? '';
        expect(`${tag} href`, await existe(new URL(limpio, cdn)), href);
        for (const dep of m.deps[tag] ?? []) expect(`${tag} dep`, await existe(new URL(dep, cdn)), dep);
      }
    },
  },
  {
    nombre: 'plugin W-PLUG-02 cocoLoader.min.mjs registra los mismos tags que el manifiesto',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      const loader = (await leer(new URL(`${PREFIJO}Loader.min.mjs`, cdn))) ?? '';
      expect('loader existe', loader.length > 0, `falta dist/cdn/${PREFIJO}Loader.min.mjs`);
      const enLoader = new Set(loader.match(new RegExp(`\\b${PREFIJO}-[a-z0-9-]+`, 'g')) ?? []);
      const tags = Object.keys(m.tags);
      expect('sin registrar', tags.filter((t) => !enLoader.has(t)).join(', ') || 'ninguno', 'el loader no los registra');
      expect('registrados de mas', [...enLoader].filter((t) => !(t in m.tags)).join(', ') || 'ninguno', 'el loader registra tags fuera del manifiesto');
    },
  },
  {
    nombre: 'plugin W-PLUG-03 las vistas del manifiesto salen del registro (la app + una por vista)',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      const esperadas = vistasPlugin();
      expect('vistas', Object.keys(m.vistas).sort().join(', '), Object.keys(esperadas).sort().join(', '));
      for (const [vista, detalle] of Object.entries(esperadas)) {
        const declarada = m.vistas[vista];
        expect(`vista ${vista}`, declarada !== undefined, 'no está en el manifiesto');
        if (!declarada) continue;
        expect(`vista ${vista} tags`, declarada.tags.join(', '), detalle.tags.join(', '));
        expect(`vista ${vista} layout`, declarada.layout === LAYOUT_APP, String(declarada.layout));
        for (const tag of declarada.tags) expect(`${vista}: ${tag}`, tag in m.tags, 'el manifiesto no publica ese tag');
      }
    },
  },
  {
    nombre: 'plugin W-PLUG-04 cada vista abre una página que existe y toda ruta abre una vista declarada',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      for (const [vista, detalle] of Object.entries(m.vistas)) {
        expect(`${vista} ruta`, detalle.ruta.startsWith('view/') || detalle.ruta === 'index.html', 'la ruta va relativa al repo');
        expect(`${vista} pagina`, await existe(new URL(detalle.ruta, raiz)), detalle.ruta);
        if (detalle.layout) expect(`${vista} layout declarado`, detalle.layout in m.layouts, `falta ${detalle.layout}`);
      }
      for (const [ruta, vista] of Object.entries(m.rutas)) {
        expect(`${ruta} barra`, ruta.startsWith('/'), 'una ruta publica empieza por barra');
        expect(`${ruta} vista`, vista in m.vistas, `la vista ${vista} no está declarada`);
        expect(`${ruta} pagina`, Boolean(m.vistas[vista]?.ruta), 'la vista no tiene pagina: no se puede abrir');
      }
    },
  },
  {
    nombre: 'plugin W-PLUG-03 el layout del manifiesto es el shell y lo usan las vistas',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      expect('layouts', Object.keys(m.layouts).join(', '), LAYOUT_APP);
      const shell = m.layouts[LAYOUT_APP];
      expect('layout del shell', (shell?.tags ?? []).join(', '), [...APP_TAGS].join(', '));
      expect('layout con pagina', await existe(new URL('index.html', raiz)), 'falta la pagina del shell');
      for (const [nombre, layout] of Object.entries(m.layouts)) {
        for (const tag of layout.tags) expect(`${nombre}: ${tag}`, tag in m.tags, 'el manifiesto no publica ese tag');
      }
    },
  },
  {
    nombre: 'plugin W-PLUG-05 el manifiesto dice de donde saca sus datos el plugin',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      expect('datos', Object.keys(m.datos).sort().join(', '), 'api, autenticacion, documentacion, sesion');
      expect('api', typeof m.datos.api?.porDefecto === 'string', 'no dice donde esta el API');
      expect('autenticacion', m.datos.autenticacion?.cabecera === 'authorization', 'no dice como se autentica');
    },
  },
  {
    nombre: 'plugin W-PLUG-06 el manifiesto declara el cierre (chunks) y el hash de lo que publica',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      const chunks = m.chunks ?? [];
      expect('chunks', Array.isArray(chunks) && chunks.length > 0, 'el manifiesto no declara los chunks');
      for (const chunk of chunks) expect(`chunk ${chunk}`, await existe(new URL(chunk, cdn)), 'no existe');
      const cerrados = [...new Set(Object.values(m.deps).flat())].sort();
      expect('chunks completos', chunks.join(', '), cerrados.join(', '));
      for (const rel of [m.loader, ...Object.values(m.tags).map((h) => h.split('?')[0] ?? '')].filter(Boolean)) {
        expect(`hash de ${rel}`, typeof m.hashes[rel] === 'string' && (m.hashes[rel] ?? '').length > 0, 'sin hash');
      }
      for (const [tag, href] of Object.entries(m.tags)) {
        const [ruta, query = ''] = href.split('?');
        const sello = /^[?&](?:v|h)=([^&]+)/.exec(query)?.[1];
        if (!sello) continue;
        expect(`sello de ${tag}`, m.hashes[ruta ?? ''] === sello, `${sello} != ${m.hashes[ruta ?? ''] ?? '(sin hash)'}`);
      }
    },
  },
  {
    nombre: 'plugin W-COMP-08 cada tag publicado tiene su .json de definicion y su demo',
    categoria: 'what',
    async correr({ expect }) {
      const m = await manifiesto();
      const galeria = JSON.parse((await leer(new URL('view/demo/manifest.json', raiz))) ?? '[]') as { tag: string }[];
      const enGaleria = new Set(galeria.map((g) => g.tag));
      for (const tag of Object.keys(m.tags)) {
        // La galería ES la demo: no tiene demo de sí misma (se probaría a sí misma).
        if (tag === TAG_GALERIA) continue;
        const base = porTag.get(tag);
        if (!base) continue;
        const texto = await leer(new URL(`${base}.json`, raiz));
        expect(`${tag} .json`, texto !== null, 'no existe');
        const def = JSON.parse(texto ?? '{}') as { $schema?: string; tag?: string };
        expect(`${tag} esquema`, def.$schema === 'iswc-preview/v1' && def.tag === tag, 'no es iswc-preview/v1 de este tag');
        expect(`${tag} demo`, enGaleria.has(tag), 'falta en view/demo/manifest.json');
      }
    },
  },
]);
