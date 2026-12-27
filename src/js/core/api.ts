// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
/**
 * api.ts — el acceso al API de CoContable: la sesión (token y empresa activa) y las llamadas.
 *
 * - Las ENTIDADES del contrato (terceros, cuentas, productos…) van por los MÓDULOS que sirve `GET public-controllers`
 *   (`core/controladores.ts`): el front no vendoriza DER ni escribe un cliente de entidades.
 * - Las OPERACIONES propias del API (perfil, tablero, informes, documentos, caja, cartera, agentes) salen del mismo manifiesto,
 *   con la entrada y la salida de su contrato (`operaciones()`). Nadie escribe una ruta ni un `fetch` a un API.
 * - Sesión: token Bearer y empresa activa en `localStorage`. Sin sesión la empresa activa es `demo` (solo lectura).
 * - Cada cambio de sesión o de empresa emite `coco:sesion` en `window`: el shell y las vistas se repintan.
 * - Los datos externos se validan con Zod en `consts/api/schemas.ts`; aquí nunca se castea con `as` un cuerpo.
 */
import { PerfilSchema } from '../consts/api/schemas.js';
import type { Perfil, Fila } from '../consts/api/schemas.js';
import { cargarControllers, controlador, fijarToken } from './controladores.js';
import type { Controlador, EstadoControllers, Operaciones } from '../consts/controladores/schemas.js';

const LLAVE_TOKEN = 'coco:token';
const LLAVE_EMPRESA = 'coco:empresa';
export const DEMO = 'demo';

const leer = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const guardar = (k: string, v: string | null): void => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch { /* sin almacenamiento: la sesión dura lo que la pestaña */ }
};

/** URL base del API (sin barra final). */
export function baseApi(): string {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const meta = document.querySelector<HTMLMetaElement>(`meta[name="${local ? 'cocontable-api-local' : 'cocontable-api'}"]`);
  return (meta?.content ?? '').replace(/\/+$/, '');
}

let perfilActual: Perfil | null = null;

export const sesion = {
  get token(): string | null {
    return leer(LLAVE_TOKEN);
  },
  get empresa(): string {
    return leer(LLAVE_EMPRESA) ?? DEMO;
  },
  get perfil(): Perfil | null {
    return perfilActual;
  },
  /** Rol en la empresa activa (PUBLICO en la demo). */
  get rol(): string {
    return perfilActual?.empresas.find((e) => e.iempresa === this.empresa)?.rol ?? 'PUBLICO';
  },
  /** ¿Puede escribir en la empresa activa? (la demo y el rol CONSULTA solo leen). */
  get puedeEscribir(): boolean {
    return !['PUBLICO', 'CONSULTA'].includes(this.rol);
  },
  cambiarEmpresa(iempresa: string): void {
    guardar(LLAVE_EMPRESA, iempresa);
    avisarCambio();
  },
};

function avisarCambio(): void {
  window.dispatchEvent(new CustomEvent('coco:sesion'));
}

/** Los controllers del API (el manifiesto y los módulos que sirve `GET public-controllers`). */
function estadoApi(): Promise<EstadoControllers> {
  return cargarControllers(baseApi(), { token: () => sesion.token, empresa: () => sesion.empresa, sesionRechazada: cerrarSesionLocal });
}

/** Las operaciones tipadas del API: cada una con la entrada y la salida de su contrato. */
export async function operaciones(): Promise<Operaciones> {
  return (await estadoApi()).dominio.ops;
}

/** El controller de una entidad del contrato (terceros, cuentas, productos…) por su nombre. */
export async function entidad(nombre: string): Promise<Controlador> {
  const ctrl = controlador((await estadoApi()).dominio, nombre);
  if (!ctrl) throw new Error(`El API no publica la entidad «${nombre}»`);
  return ctrl;
}

/** Las filas de una entidad del contrato. */
export async function listar(nombre: string): Promise<Fila[]> {
  return (await entidad(nombre)).list();
}

/** El mensaje para la persona de un error del API; sin conexión, el aviso de red. */
export function mensajeError(e: unknown, defecto: string): string {
  if (e instanceof TypeError) return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
  return e instanceof Error && e.message ? e.message : defecto;
}

/** Carga el perfil (usuario, empresas, preferencias) y corrige la empresa activa si ya no es visible. */
export async function cargarPerfil(): Promise<Perfil> {
  const r = PerfilSchema.safeParse(await (await operaciones())['extra.cuenta.perfil']());
  perfilActual = r.success ? r.data : { autenticado: false, usuario: null, nombre: null, email: null, empresas: [], preferencias: {} };
  if (!perfilActual.empresas.some((e) => e.iempresa === sesion.empresa)) {
    const propia = perfilActual.empresas.find((e) => e.iempresa !== DEMO);
    guardar(LLAVE_EMPRESA, propia?.iempresa ?? DEMO);
  }
  return perfilActual;
}

function tokenDe(datos: unknown): string {
  const token = datos && typeof datos === 'object' && 'token' in datos ? datos.token : null;
  if (typeof token !== 'string' || !token) throw new Error('El servidor no devolvió la sesión');
  return token;
}

/** Inicia sesión y deja activa la primera empresa propia. */
export async function entrar(usuario: string, password: string): Promise<void> {
  const identidad = (await estadoApi()).identidad;
  if (!identidad) throw new Error('El API no publica el módulo de identidad');
  const token = tokenDe(await identidad.login({ usuario, password }));
  guardar(LLAVE_TOKEN, token);
  guardar(LLAVE_EMPRESA, null);
  fijarToken(token);
  await cargarPerfil();
  avisarCambio();
}

/** Crea la cuenta y abre la sesión. */
export async function registrarse(datos: { iusuario: string; nombre: string; email: string; password: string }): Promise<void> {
  const token = tokenDe(await (await operaciones())['extra.cuenta.registro'](datos));
  guardar(LLAVE_TOKEN, token);
  guardar(LLAVE_EMPRESA, null);
  fijarToken(token);
  await cargarPerfil();
  avisarCambio();
}

function cerrarSesionLocal(): void {
  guardar(LLAVE_TOKEN, null);
  guardar(LLAVE_EMPRESA, null);
  perfilActual = null;
}

/** Cierra la sesión en el servidor (si responde) y vuelve a la demo. */
export async function salir(): Promise<void> {
  const identidad = (await estadoApi().catch(() => null))?.identidad;
  await identidad?.logout().catch(() => undefined);
  cerrarSesionLocal();
  fijarToken(null);
  await cargarPerfil().catch(() => null);
  avisarCambio();
}

/** Las preferencias que el API conoce, con su tipo (lo demás no se envía). */
function preferenciasDe(p: Record<string, unknown>): Parameters<Operaciones['extra.cuenta.preferencias']>[0] {
  const texto = (k: string): { [x: string]: string } => (typeof p[k] === 'string' ? { [k]: p[k] } : {});
  const paneles = Array.isArray(p['paneles']) ? p['paneles'].filter((x): x is string => typeof x === 'string') : null;
  return { ...texto('tema'), ...texto('paleta'), ...texto('densidad'), ...texto('menu'), ...texto('orientacion'), ...(typeof p['menuAncho'] === 'number' ? { menuAncho: p['menuAncho'] } : {}), ...(paneles ? { paneles } : {}) };
}

/** Guarda las preferencias de interfaz: en el servidor con sesión, siempre en este navegador. */
export async function guardarPreferencias(cambios: Record<string, unknown>): Promise<Record<string, unknown>> {
  const actuales = { ...(perfilActual?.preferencias ?? {}), ...preferenciasLocales(), ...cambios };
  guardar('coco:preferencias', JSON.stringify(actuales));
  if (perfilActual) perfilActual.preferencias = actuales;
  if (sesion.token) await (await operaciones())['extra.cuenta.preferencias'](preferenciasDe(actuales)).catch(() => null);
  return actuales;
}

/** Preferencias guardadas en este navegador (sirven sin sesión y antes de que responda el servidor). */
export function preferenciasLocales(): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(leer('coco:preferencias') ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : {};
  } catch {
    return {};
  }
}
