// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
/**
 * controladores.ts — los controllers de cliente DEL API: los módulos que sirve `GET {api}/public-controllers`.
 *
 * El front NO vendoriza DER ni escribe su propio cliente: lee el MANIFIESTO (la versión, el núcleo y un módulo por plugin
 * y por las entidades del consumidor), importa el núcleo (UNA sola copia) y el módulo que necesita, y crea el cliente con
 * `crear({ baseUrl, token, headers, onFail })`. Los tipos de las entidades y de cada operación son los del `.d.ts` que
 * sirve el API (`@cocontable/dominio`): el contrato, no una copia. Este es el único fichero que pide el manifiesto.
 *
 * Lo que el front pone: el token de sesión y la empresa activa (cabecera `x-empresa`). La sesión, las cabeceras y el error
 * de cada petición son del controller genérico.
 */
import { ZManifiesto } from '../consts/controladores/schemas.js';
import type { Controlador, ControladorCrudo, EstadoControllers, ModuloIdentidad, ModuloServido, OpcionesControllers } from '../consts/controladores/schemas.js';
import type { Cliente } from '@cocontable/dominio';
import type { Cliente as ClienteIdentidad } from '@cocontable/identity';
import { FilaSchema } from '../consts/api/schemas.js';
import type { Fila } from '../consts/api/schemas.js';

/** Lo que se espera antes de repetir una lectura que cayó en un arranque en frío del Worker. */
const ESPERA_ARRANQUE_MS = 900;

/**
 * El `fetch` de los controllers: una lectura que recibe 503 (arranque en frío del Worker) se repite una vez; una
 * escritura nunca se repite sola.
 */
export const pedirConReintento: typeof fetch = async (entrada, opciones) => {
  const metodo = (opciones?.method ?? (entrada instanceof Request ? entrada.method : 'GET')).toUpperCase();
  const repetible = metodo === 'GET';
  const copia = repetible && entrada instanceof Request ? entrada.clone() : entrada;
  const res = await fetch(entrada, opciones);
  if (res.status !== 503 || !repetible) return res;
  await res.body?.cancel();
  await new Promise((listo) => setTimeout(listo, ESPERA_ARRANQUE_MS));
  return fetch(copia, opciones);
};

/** El estado ya cargado (uno por API). */
let estado: EstadoControllers | null = null;
/** La carga en curso (no se cargan dos veces). */
let cargando: Promise<EstadoControllers> | null = null;

/**
 * Carga (o reutiliza) el manifiesto y los módulos del API: el núcleo primero (una sola copia) y después el módulo de
 * las entidades del consumidor y el de identidad.
 */
export function cargarControllers(api: string, opciones: OpcionesControllers): Promise<EstadoControllers> {
  if (estado && estado.api === api) return Promise.resolve(estado);
  if (cargando) return cargando;
  const config = {
    baseUrl: api,
    fetch: pedirConReintento,
    token: opciones.token(),
    headers: () => ({ 'x-empresa': opciones.empresa() }),
    onFail: (fallo: { status: number }) => {
      if (fallo.status === 401 && opciones.token()) opciones.sesionRechazada();
    },
  };
  cargando = (async () => {
    const res = await pedirConReintento(`${api}/public-controllers`);
    if (!res.ok) throw new Error(`El API respondió ${res.status} al pedir los controllers`);
    const manifiesto = ZManifiesto.parse(await res.json());
    await import(`${api}/${manifiesto.core.url}`);
    const dominioMod = manifiesto.modulos.find((m) => m.nombre === 'dominio');
    if (!dominioMod) throw new Error('El API no publica el módulo «dominio»');
    const modDominio: ModuloServido = await import(`${api}/${dominioMod.url}`);
    const dominio = modDominio.crear(config);
    const identidadMod = manifiesto.modulos.find((m) => m.nombre === 'identity');
    let identidad: ClienteIdentidad | null = null;
    if (identidadMod) {
      const modIdentidad: ModuloIdentidad = await import(`${api}/${identidadMod.url}`);
      identidad = modIdentidad.crear(config);
    }
    estado = { api, manifiesto, dominio, identidad };
    return estado;
  })().finally(() => {
    // Una carga que falló no se recuerda: la siguiente llamada lo vuelve a intentar.
    cargando = null;
  });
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
