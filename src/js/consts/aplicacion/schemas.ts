// @contexto src/js/boot.ts
/**
 * schemas.ts — los contratos del ARRANQUE de la app: el estado (tema y paleta) que viaja en la URL (`?s=`) o en
 * la configuración persistente del navegador, y la marca que el arranque deja para el módulo de arranque.
 *
 * El arranque (`src/js/boot.ts`) es un script PLANO que corre antes del primer pintado: no puede arrastrar `zod`
 * (pesa), así que aquí solo vive el ESQUEMA (para el tipo y para quien valide) y el arranque estrecha a mano.
 */
import { z } from 'zod';

/** Lo que el arranque lee: el tema elegido y la paleta elegida (ambas opcionales). */
export const EstadoSchema = z.object({
  theme: z.string().optional(),
  palette: z.string().optional(),
});

/** El estado del arranque (tema + paleta). */
export type Estado = z.infer<typeof EstadoSchema>;

declare global {
  /** La lista de tags del arranque que el boot deja para el módulo de arranque. */
  var __COCO_TAGS__: { kit: string[]; app: string[] } | undefined;
}
