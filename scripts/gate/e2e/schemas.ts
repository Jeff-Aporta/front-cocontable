// @contexto scripts/gate/e2e/run.ts
/**
 * schemas.ts — los CONTRATOS del harness e2e: la página con la que se opera el navegador, el servidor estático
 * de la app y el generador de MiniMax (el modelo que Stagehand usa si le pasas credenciales).
 *
 * Los tipos viven aquí (nunca en el fichero de lógica): `harness.ts`, `servidor.ts` y `minimax.ts` los importan.
 */
import { z } from 'zod';

/** El evento de consola del navegador (el CDP de Playwright: `params` trae el tipo y los argumentos). */
export interface EventoConsola {
  params?: Record<string, unknown>;
}

/** La página del navegador con la que opera el harness (lo que el gate necesita: goto, evaluate y on). */
export interface Pagina {
  goto(url: string, o?: { waitUntil?: string }): Promise<unknown>;
  evaluate<T, A>(fn: (a: A) => T, arg?: A): Promise<T>;
  on(evento: string, fn: (m: EventoConsola) => void): void;
  screenshot(o: { path: string; fullPage?: boolean }): Promise<unknown>;
}

/** El servidor estático de la app para los e2e: su base y cómo apagarlo. */
export interface Servidor {
  base: string;
  apagar: () => Promise<void>;
}

/** El mensaje de consola que el harness recoge (el `type()` y el `text()` del evento). */
export interface MensajeConsola {
  type(): string;
  text(): string;
}

/** `dev-token.json`: las credenciales del modelo (las pone el dev; el repo solo trae el ejemplo). */
export const DevTokenSchema = z.object({
  minimax: z.object({
    apiKey: z.string().min(10),
    model: z.string().default('MiniMax-M3'),
    baseUrl: z.string().url().default('https://api.minimax.io/v1'),
  }).passthrough(),
});

/** Las credenciales del modelo. */
export type CredencialesMiniMax = z.infer<typeof DevTokenSchema>['minimax'];

/** Un bloque del contenido de un mensaje (texto, imagen o datos). */
export const BloqueSchema = z.object({
  type: z.string().optional(),
  text: z.string().optional(),
  mimeType: z.string().optional(),
  data: z.string().optional(),
  content: z.array(z.unknown()).optional(),
  input: z.unknown().optional(),
});

/** Un bloque del contenido de un mensaje. */
export type Bloque = z.infer<typeof BloqueSchema>;

/** Los parámetros que Stagehand pasa al modelo en cada llamada. */
export interface ParamsGenerador {
  systemPrompt?: string;
  messages?: { role?: string; content?: unknown }[];
  responseFormat?: { schema?: unknown };
  temperature?: number;
}

/** La respuesta del modelo (lo que llega del API: la salida, el uso y los errores). */
export const RespuestaMiniMaxSchema = z.object({
  choices: z.array(z.object({
    message: z.object({ content: z.string().nullish() }).nullish(),
  }).nullish()).nullish(),
  usage: z.object({
    prompt_tokens: z.number().nullish(),
    completion_tokens: z.number().nullish(),
    total_tokens: z.number().nullish(),
  }).nullish(),
  base_resp: z.object({ status_msg: z.string().nullish() }).nullish(),
  error: z.object({ message: z.string().nullish() }).nullish(),
});

/** La respuesta del modelo. */
export type RespuestaMiniMax = z.infer<typeof RespuestaMiniMaxSchema>;
