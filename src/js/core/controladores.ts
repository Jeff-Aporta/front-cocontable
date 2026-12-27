// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
/**
 * controladores.ts — los controllers de cliente DEL API: los módulos que sirve `GET {api}/public-controllers`.
 *
 * El front NO vendoriza DER ni escribe su propio cliente de entidades: lee el MANIFIESTO (la versión, el núcleo y un
 * módulo por plugin y por las entidades del consumidor), importa el núcleo (UNA sola copia) y el módulo que necesita, y
 * crea el cliente con `crear({ baseUrl, token, headers })`. Los tipos de las entidades son los del `.d.ts` que sirve el
 * API (`@cocontable/dominio`): el contrato, no una copia.
 *
 * Lo que el front pone: el token de sesión y la empresa activa (cabecera `x-empresa`).
 */
import { ZManifiesto } from '../consts/controladores/schemas.js';
import type { Controlador, ControladorCrudo, EstadoControllers, Manifiesto, ModuloIdentidad, ModuloServido, RutaEntidad } from '../consts/controladores/schemas.js';
import type { Cliente } from '@cocontable/dominio';
import type { Cliente as ClienteIdentidad } from '@cocontable/identity';
import { FilaSchema } from '../consts/api/schemas.js';
import type { Fila } from '../consts/api/schemas.js';

/** El estado ya cargado (uno por API). */
let estado: EstadoControllers | null = null;
/** La carga en curso (no se cargan dos veces). */
let cargando: Promise<EstadoControllers> | null = null;

/**
 * Carga (o reutiliza) el manifiesto y los módulos del API: el núcleo primero (una sola copia) y después el módulo de
 * las entidades del consumidor y el de identidad.
 */
export function cargarControllers(api: string, token: () => string | null, empresa: () => string): Promise<EstadoControllers> {
  if (estado && estado.api === api) return Promise.resolve(estado);
  if (cargando) return cargando;
  cargando = (async () => {
    const res = await fetch(`${api}/public-controllers`);
    if (!res.ok) throw new Error(`El API respondió ${res.status} al pedir los controllers`);
    const manifiesto = ZManifiesto.parse(await res.json());
    await import(`${api}/${manifiesto.core.url}`);
    const dominioMod = manifiesto.modulos.find((m) => m.nombre === 'dominio');
    if (!dominioMod) throw new Error('El API no publica el módulo «dominio»');
    const modDominio: ModuloServido = await import(`${api}/${dominioMod.url}`);
    const dominio = modDominio.crear({ baseUrl: api, token: token(), headers: () => ({ 'x-empresa': empresa() }) });
    const identidadMod = manifiesto.modulos.find((m) => m.nombre === 'identity');
    let identidad: ClienteIdentidad | null = null;
    if (identidadMod) {
      const modIdentidad: ModuloIdentidad = await import(`${api}/${identidadMod.url}`);
      identidad = modIdentidad.crear({ baseUrl: api, token: token(), headers: () => ({ 'x-empresa': empresa() }) });
    }
    const rutas = new Map<string, RutaEntidad>();
    for (const nombre of dominioMod.entidades) {
      const entidad = manifiesto.entidades.find((e) => e.nombre === nombre);
      if (!entidad) continue;
      const info: RutaEntidad = { entidad: nombre, pk: entidad.pk[0] ?? '' };
      rutas.set(entidad.singular, info);
      rutas.set(entidad.plural, info);
    }
    estado = { api, manifiesto, dominio, identidad, rutas };
    return estado;
  })();
  return cargando;
}

/** El estado de los controllers (o `null` si todavía no se han cargado). */
export function estadoControllers(): EstadoControllers | null {
  return estado;
}

/** Fija el token de sesión en los clientes ya cargados. */
export function fijarToken(token: string | null): void {
  if (!estado) return;
  estado.dominio.setToken(token);
  estado.identidad?.setToken(token);
}

/** El controller de una entidad, con la fila validada como registro (`null` si el API no publica esa entidad). */
export function controlador(dominio: Cliente, entidad: string): Controlador | null {
  const crudos: Record<string, ControladorCrudo> = dominio.controllers;
  const crudo = crudos[entidad];
  if (!crudo) return null;
  // El cliente publicado devuelve instancias (POJO: columnas como accesores y `toJSON`) y `z.record` solo admite objetos
  // planos: se valida lo que la instancia dice que es.
  const fila = (dato: unknown): Fila => FilaSchema.parse(JSON.parse(JSON.stringify(dato ?? null)));
  const nulo = (dato: unknown): Fila | null => (dato === null || dato === undefined ? null : fila(dato));
  return {
    list: async () => (await crudo.list()).map(fila),
    get: async (llave) => nulo(await crudo.get(llave)),
    post: async (cuerpo) => fila(await crudo.post(cuerpo)),
    put: async (cuerpo) => nulo(await crudo.put(cuerpo)),
    delete: async (llave) => nulo(await crudo.delete(llave)),
  };
}
