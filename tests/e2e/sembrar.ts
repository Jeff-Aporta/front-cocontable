// @contexto agents/specs/foundation/70-pruebas-gate-y-sync.md
/**
 * sembrar.ts — los datos inventados de los e2e de pantallas.
 *
 * Crea una cuenta, una empresa, terceros, un producto y documentos con el MISMO cargador de controllers del front
 * (`core/controladores.ts`) y las operaciones tipadas del API local: así los datos nacen por el camino que usa la app.
 */
import { BASE_API } from '../../scripts/gate/e2e/api-local.ts';
import { cargarControllers } from '../../src/js/core/controladores.ts';
import type { Sembrado } from './schemas.ts';

const CLAVE = 'Clave-De-Pruebas-2026';
const FECHA = new Date().toISOString().slice(0, 10);

/** Registra a «ana», le crea una empresa con clientes, un producto, una compra a crédito y una venta a crédito. */
export async function sembrar(): Promise<Sembrado> {
  let token: string | null = null;
  let empresa = 'demo';
  const estado = await cargarControllers(BASE_API, { token: () => token, empresa: () => empresa, sesionRechazada: () => {} });
  const op = estado.dominio.ops;
  const sesion = await op['extra.cuenta.registro']({ iusuario: 'ana', nombre: 'Ana Prueba', email: 'ana@prueba.test', password: CLAVE });
  token = sesion.token;
  estado.dominio.setToken(token);
  const creada = await op['extra.empresas.crear']({ nombre: 'Papelería de Ana', nit: '900555444', tipo_persona: 'PJ', tipo_contribuyente: 'responsable_iva' });
  empresa = creada.iempresa;
  await op['dominio.tercero.post']({ nit: '1045678901', tipo_persona: 'PN', tipo_documento: '13', nombres: 'Juliana', primer_apellido: 'Mateus', es_cliente: true });
  await op['dominio.tercero.post']({ nit: '800987654', tipo_persona: 'PJ', nombre: 'Palma Real Ltda.', es_proveedor: true, plazo_dias: 30 });
  await op['dominio.producto.post']({ codigo: 'PSC000140', nombre: 'Chocolatina Jet', tipo: 'producto', impuesto: 'IVA19', costo: 1000, precio_venta: 2000, binventario: true });
  const compra = { fecha: FECHA, tercero: '800987654', bodega: null, forma_pago: 'CREDITO', observaciones: '', retenciones: [], borrador: false, renglones: [{ producto: 'PSC000140', cantidad: 100, precio: 1000, descripcion: '', descuento_pct: 0, iva_pct: 19 }] };
  await op['extra.documentos.crear'](compra, { clase: 'FC' });
  const venta = { ...compra, tercero: '1045678901', renglones: [{ producto: 'PSC000140', cantidad: 10, precio: 2000, descripcion: '', descuento_pct: 0, iva_pct: 19 }] };
  await op['extra.documentos.crear'](venta, { clase: 'FV' });
  return { token, empresa, usuario: 'ana' };
}
