// @contexto view/informes/components/coco-informes.ts
/**
 * schemas.ts — los contratos de la vista de INFORMES (los parámetros que pide cada informe).
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): el componente los importa.
 */
import { z } from 'zod';
import { OpcionSchema } from '../../src/js/consts/api/schemas.js';

/** Un parámetro de un informe: cómo se pide y cómo se muestra. */
export const ParametroSchema = z.object({
  nombre: z.string(),
  etiqueta: z.string(),
  tipo: z.enum(['fecha', 'texto', 'opcion']),
  defecto: z.custom<() => string>((v) => typeof v === 'function').optional(),
  opciones: z.array(OpcionSchema).optional(),
  fuente: z.tuple([z.string(), z.string(), z.string()]).optional(),
});

/** Un parámetro de un informe. */
export type Parametro = z.infer<typeof ParametroSchema>;

/** Las columnas de un informe: la clave, la etiqueta y el formato (`dinero`, `numero`, ...). */
export const ColumnasInformeSchema = z.object({
  parametros: z.array(ParametroSchema),
  columnas: z.array(z.tuple([z.string(), z.string(), z.string().optional()])),
  lista: z.string().optional(),
  totales: z.array(z.tuple([z.string(), z.string()])).optional(),
});

/** La definición de un informe (sus parámetros, sus columnas y sus totales). */
export type DefinicionInforme = z.infer<typeof ColumnasInformeSchema>;
