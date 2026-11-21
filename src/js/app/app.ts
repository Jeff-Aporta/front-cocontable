// @contexto AGENTS.md · skills/iswc-foundation/SKILL.md
/**
 * app.ts — EL BUNDLE de la app: UN módulo con todos los componentes y todas las vistas.
 *
 * Antes cada tag tenía su fichero (`dist/cdn/js/components/coco/coco-app.min.mjs`, `dist/cdn/view/<vista>/...`) y
 * el arranque pedía ~26 ficheros (12 componentes + 9 chunks) además de las ~40 precargas del kit. Con el bundle, el
 * HTML precarga este módulo y el registrador publica TODOS los tags de la app apuntando a él: el arranque pide 1.
 *
 * El contenido viene del barril de componentes (`src/js/components/coco/all.ts`), que es el registro del estándar
 * (un componente nuevo se añade ahí); este archivo es solo la entrada del build.
 */
import '../components/coco/all.js';
