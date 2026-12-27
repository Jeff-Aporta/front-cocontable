// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
/**
 * controladores.schemas.ts — la forma del MANIFIESTO que sirve `GET public-controllers` (la versión, el núcleo y un
 * módulo por plugin y por las entidades del consumidor) y la de una entidad del contrato.
 *
 * Los tipos de las FILAS de las entidades y de las ENTRADAS y SALIDAS de las ops NO se declaran aquí: los da el `.d.ts`
 * que sirve el API (`@cocontable/dominio`), que es el contrato, no una copia.
 */
import { z } from '../../base/zod.js';
import type { Cliente, ConfigCliente } from '@cocontable/dominio';
import type { Cliente as ClienteIdentidad } from '@cocontable/identity';
import type { Fila } from '../api/schemas.js';

export const ZManifiesto = z.object({
  version: z.string().min(1),
  core: z.object({ url: z.string().min(1) }),
  modulos: z.array(z.object({ nombre: z.string().min(1), url: z.string().min(1), tipos: z.string().min(1), entidades: z.array(z.string()).default([]) })),
  entidades: z.array(z.object({ nombre: z.string().min(1), singular: z.string().min(1), plural: z.string().min(1), pk: z.array(z.string()).default([]) })),
});
export type Manifiesto = z.infer<typeof ZManifiesto>;

/** El controller de una entidad tal como lo sirve el API (la fila es la de esa entidad). */
export type ControladorCrudo = { list(): Promise<unknown[]>; get(fila: unknown): Promise<unknown>; post(fila: unknown): Promise<unknown>; put(fila: unknown): Promise<unknown>; delete(fila: unknown): Promise<unknown> };

/** El controller de una entidad, con la fila validada como registro (el front no redeclara las entidades). */
export type Controlador = { list(): Promise<Fila[]>; get(llave: Fila): Promise<Fila | null>; post(fila: Fila): Promise<Fila>; put(fila: Fila): Promise<Fila | null>; delete(llave: Fila): Promise<Fila | null> };

/** Las operaciones tipadas del API: cada una con la entrada y la salida de su `.d.ts`. */
export type Operaciones = Cliente['ops'];

/** Lo que el front tiene del API: el manifiesto y los clientes de los módulos. */
export type EstadoControllers = { api: string; manifiesto: Manifiesto; dominio: Cliente; identidad: ClienteIdentidad | null };

/** El módulo que sirve el API: su `crear` es el del `.d.ts` del módulo. */
export type ModuloServido = { crear(config: ConfigCliente): Cliente };

/** El módulo de identidad que sirve el API (el mismo `crear`, su propio cliente). */
export type ModuloIdentidad = { crear(config: ConfigCliente): ClienteIdentidad };

/** Lo que el front pone al cargar los controllers: el token, la empresa activa y qué hacer si el API rechaza la sesión. */
export type OpcionesControllers = { token: () => string | null; empresa: () => string; sesionRechazada: () => void };
