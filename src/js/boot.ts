// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * boot.ts — tema y paleta ANTES del primer pintado. Script plano (IIFE), síncrono en <head>.
 *
 * Orden: `?s=` (base64url JSON con `theme`/`palette`) > lo que eligió el usuario en la config
 * persistente del kit (`iswc:app-cfg`, la que escriben `<iswc-theme-toggle>` y
 * `<iswc-palette-selector>`, ver core/app-init.ts) > los defaults de la app (`<html data-theme
 * data-palette>`, los mismos que van a `initApp`). Sin esto, cada carga parpadea con el default y
 * el tema elegido se pierde al recargar.
 *
 * Lee también las llaves viejas (`iswc-app-cfg`, `iswc-theme`, `iswc-palette`) por si el kit aún no
 * las migró en este navegador; no escribe nada (la migración es de `core/app-init.ts`).
 *
 * También deja la lista de tags del arranque en `globalThis.__COCO_TAGS__`: el script de arranque (módulo) la
 * usa para pedir al loader los tags del kit (los enruta cada LIB) y el bundle de la app, sin esperar a ningún módulo extra (el bundle ya
 * vienen precargados por el HTML).
 */
import { KIT_TAGS, tagsArranque } from './kit-tags.js';
import type { Estado } from './consts/aplicacion/schemas.js';

(function () {
  const raiz = document.documentElement;
  // Base de los iconos de la app: la carpeta src/assets/iconify/, resuelta desde la raíz del repo (el script
  // vive en dist/cdn/boot.js). La declara el arranque para que el registrador del kit no la fije a otra ruta.
  const script = document.currentScript;
  const base = script instanceof HTMLScriptElement ? new URL('../../', script.src) : new URL('./', document.baseURI);
  raiz.dataset.icons = new URL('src/assets/iconify/', base).href;
  const leer = (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const json = (t: string | null): Estado => {
    try {
      const v: unknown = t ? JSON.parse(t) : null;
      const estado: Estado = {};
      if (typeof v !== 'object' || v === null) return estado;
      if ('theme' in v && typeof v.theme === 'string') estado.theme = v.theme;
      if ('palette' in v && typeof v.palette === 'string') estado.palette = v.palette;
      return estado;
    } catch {
      return {};
    }
  };
  const url = (): Estado => {
    try {
      const s = new URLSearchParams(location.search).get('s');
      if (!s) return {};
      let b = s.replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return json(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))));
    } catch {
      return {};
    }
  };
  const esTema = (v: unknown): v is 'light' | 'dark' => v === 'light' || v === 'dark';
  const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
  const q = url();
  const cfg = json(leer('iswc:app-cfg') || leer('iswc-app-cfg'));
  const viejo = leer('iswc-theme');
  const tema = esTema(q.theme) ? q.theme : esTema(cfg.theme) ? cfg.theme : esTema(viejo) ? viejo : raiz.dataset.theme === 'dark' ? 'dark' : 'light';
  raiz.dataset.theme = tema;
  raiz.classList.toggle('theme-dark', tema === 'dark');
  raiz.classList.toggle('theme-light', tema === 'light');
  raiz.dataset.palette = texto(q.palette) || texto(cfg.palette) || leer('iswc-palette') || raiz.dataset.palette || 'delfin';
  // Tags del arranque: el script de arranque los pide al loader (los tags del kit y el bundle de la app).
  globalThis.__COCO_TAGS__ = { kit: [...KIT_TAGS], app: tagsArranque() };
})();
