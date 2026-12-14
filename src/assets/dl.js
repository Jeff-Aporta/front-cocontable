// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
// src/assets/dl.js — íconos de la app: SOLO configuración de rutas (`deno task icons`, corre dentro de `build`).
// Baja a src/assets/iconify/<set>/<nombre>.svg los íconos que usa la app (sin mapa) y poda los que ya nadie usa.
// En ejecución <iswc-icon> busca: localStorage → <html data-icons> (la base que declara el arranque: la carpeta
// src/assets/iconify/ de la app, resuelta desde la raíz del repo) → API de Iconify. Si un ícono no estaba publicado,
// la consola dice `[iswc-icon] falta en local: <set>:<nombre>`: ese id va en `extra` y se corre `deno task icons`.
// Herramienta ONLINE del kit, siempre @main (la tarea `icons` lleva --reload del origen: Deno cachea los módulos remotos).
import { descargarIconos } from 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/vendor-distributions/client/tools/download-iconify.mjs';

await descargarIconos({
  raiz: new URL('../..', import.meta.url),
  salida: 'src/assets',
  roots: ['index.html', 'src', 'view'],
  // ids que el barrido no ve: armados en ejecución o pintados por dentro por los componentes del kit que usa la app
  // (empty-state, button, select, input, switch, dialog, data-grid, checkbox, callout, toast, stat, tab-group). Sin ellos, Pages
  // responde 404/503 y el ícono cae a la API de Iconify (auditoría del 2026-11-17).
  // La grilla (`iswc-ag-grid`) viene del CDN (LIB `iswc-data-kit`): sus íconos los pinta por dentro, sin que el
  // barrido los vea (filtros, columna, agrupar, exportar, etc.).
  extra: [
    'mdi:information-outline',
    'mdi:information',
    'mdi:close',
    'mdi:close-circle',
    'mdi:alert',
    'mdi:alert-outline',
    'mdi:alert-circle',
    'mdi:alert-circle-outline',
    'mdi:check',
    'mdi:check-circle',
    'mdi:check-circle-outline',
    'mdi:chevron-up',
    'mdi:chevron-down',
    'mdi:chevron-left',
    'mdi:chevron-right',
    'mdi:magnify',
    'mdi:loading',
    'mdi:inbox-outline',
    'mdi:eye-outline',
    'mdi:eye-off-outline',
    'mdi:minus',
    'mdi:arrow-down',
    'mdi:arrow-expand-horizontal',
    'mdi:arrow-up',
    'mdi:backup-restore',
    'mdi:checkbox-blank-outline',
    'mdi:checkbox-marked',
    'mdi:content-copy',
    'mdi:content-cut',
    'mdi:content-paste',
    'mdi:dots-horizontal',
    'mdi:dots-vertical',
    'mdi:drag',
    'mdi:export-variant',
    'mdi:eye',
    'mdi:file-delimited-outline',
    'mdi:file-excel-outline',
    'mdi:file-pdf-box',
    'mdi:file-tree-outline',
    'mdi:filter',
    'mdi:filter-cog-outline',
    'mdi:filter-off-outline',
    'mdi:filter-outline',
    'mdi:filter-variant',
    'mdi:filter-variant-remove',
    'mdi:format-list-group',
    'mdi:group',
    'mdi:pin',
    'mdi:pin-outline',
    'mdi:plus-box-multiple-outline',
    'mdi:sort-ascending',
    'mdi:sort-descending',
    'mdi:sort-numeric-ascending',
    'mdi:sort-numeric-descending',
    'mdi:sort-variant-remove',
    'mdi:table-pivot',
    'mdi:tune-variant',
    'mdi:unfold-less-horizontal',
    'mdi:unfold-more-horizontal',
    'mdi:ungroup',
    'mdi:view-column-outline',
  ],
});
