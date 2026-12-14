// @contexto src/js/core/arte.ts
/**
 * schemas.ts — el ARTE de la app (las ilustraciones caribeñas de `src/assets/arte/*.svg`) y su tipo.
 *
 * Las constantes viven aquí con su tipo (el estándar: los tipos van en `schemas.ts`); `core/arte.ts` las usa.
 */
import { z } from 'zod';

/** Los nombres del arte (uno por SVG de `src/assets/arte/`). */
export const ARTE = [
  'isla',
  'hamaca',
  'paisaje',
  'agua-de-coco',
  'mojito',
  'coctel',
  'gafas',
  'sombrilla',
  'palma',
  'olas',
  'coco',
] as const;

/** Un nombre del arte. */
export const ArteSchema = z.enum(ARTE);

/** Un nombre del arte. */
export type Arte = z.infer<typeof ArteSchema>;
