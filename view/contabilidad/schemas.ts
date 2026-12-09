// @contexto view/contabilidad/components/coco-comprobantes.ts
/**
 * schemas.ts — los contratos de la vista de CONTABILIDAD (los renglones de un comprobante).
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): el componente los importa.
 */
import { z } from 'zod';

/** Un renglón de un comprobante (la cuenta, el tercero y los dos importes). */
export const RenglonSchema = z.object({
  cuenta: z.string(),
  tercero: z.string(),
  detalle: z.string(),
  debito: z.number(),
  credito: z.number(),
});

/** Un renglón de un comprobante. */
export type Renglon = z.infer<typeof RenglonSchema>;
