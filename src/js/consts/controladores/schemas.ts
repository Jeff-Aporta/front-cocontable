// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
/**
 * controladores.schemas.ts — la forma del MANIFIESTO que sirve `GET public-controllers` (la versión, el núcleo y un
 * módulo por plugin y por las entidades del consumidor) y la de una entidad del contrato.
 *
 * Los tipos de las FILAS de las entidades NO se declaran aquí: los da el `.d.ts` que sirve el API
 * (`@cocontable/dominio`), que es el contrato, no una copia.
 */
import { z } from '../../base/zod.js';

export const ZManifiesto = z.object({
  version: z.string().min(1),
  core: z.object({ url: z.string().min(1) }),
  modulos: z.array(z.object({ nombre: z.string().min(1), url: z.string().min(1), tipos: z.string().min(1), entidades: z.array(z.string()).default([]) })),
  entidades: z.array(z.object({ nombre: z.string().min(1), singular: z.string().min(1), plural: z.string().min(1), pk: z.array(z.string()).default([]) })),
});
export type Manifiesto = z.infer<typeof ZManifiesto>;
