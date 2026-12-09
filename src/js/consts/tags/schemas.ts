// @contexto src/js/kit-tags.ts
/**
 * schemas.ts — los TIPOS del registro de tags (`src/js/kit-tags.ts`): qué tags son de la app y qué vistas hay.
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): el registro los deriva de sus propias constantes.
 */
import { APP_TAGS, VIEW_TAGS } from '../../kit-tags.ts';

/** Un tag propio de la app (transversal o de una vista). */
export type AppTag = (typeof APP_TAGS)[number] | (typeof VIEW_TAGS)[keyof typeof VIEW_TAGS][number];

/** Una vista del menú (la clave de `VIEW_TAGS`). */
export type Vista = keyof typeof VIEW_TAGS;
