// @contexto scripts/gate/e2e/harness.ts
/**
 * schemas.ts — los contratos de las pruebas e2e: la sesión que abre el harness (la página, el navegador y los
 * errores de consola) y el estado que dejan las pruebas.
 *
 * Los tipos viven aquí (nunca en el fichero de prueba): las pruebas los importan.
 */
import type { abrir } from '../../scripts/gate/e2e/harness.ts';

/** La sesión del harness (lo que devuelve `abrir`): la página, el stagehand y los errores de consola. */
export type Sesion = Awaited<ReturnType<typeof abrir>>;

/** Lo que deja la siembra: la sesión de la cuenta inventada y su empresa. */
export type Sembrado = { token: string; empresa: string; usuario: string };
