---
title: "agents/specs/foundation/10-plataforma.md"
description: "Qué es CoContable, cómo arranca la página, las tareas de Deno, el build a dist/cdn/ y los pines del kit."
---

# 10 — Plataforma, build y pines

> Alcance: qué es CoContable, cómo arranca la página, las tareas de Deno, el build a `dist/cdn/` y los
> pines del kit. Fuera: el comportamiento de cada vista (specs `30+`) y las pruebas (spec `70`).

## 1. Propósito (WHAT)

CoContable es una aplicación estática (HTML + módulos ES servidos tal cual, sin framework) construida
con el kit iswc-base (`iswc-*`) y componentes propios `coco-*`.

## 2. Requisitos WHAT

- [W-PLAT-01] La página raíz se titula «CoContable», idioma `es`, y sin JavaScript muestra «JavaScript requerido».
- [W-PLAT-02] El tema inicial (claro/oscuro) y la paleta se aplican antes del primer pintado: nunca hay un destello del tema equivocado.
- [W-PLAT-03] La página permanece oculta hasta que el arranque termina; si tarda más de 6 s se revela igual, con aviso en consola.
- [W-PLAT-04] La app funciona servida desde la raíz del host o desde cualquier sub-ruta.
- [W-PLAT-05] Un solo comando produce todos los artefactos servibles; otro lo hace en modo vigilancia.
- [W-PLAT-06] Cada módulo propio se sirve con una URL que cambia si y solo si cambia su contenido, y la misma en toda la app.
- [W-PLAT-07] El kit se usa siempre en la misma versión congelada en toda la app (página, vistas aisladas, demos).
- [W-PLAT-08] La carga en frío pide menos de 20 peticiones de módulos: el kit llega en un LOTE (un módulo) y la app en un BUNDLE (un módulo), no módulo a módulo.

## 3. Guía HOW WEAK

- [HW-PLAT-01] Separar el loader del kit (externo, CDN) del registrador de la app (propio, generado por el build): el registrador solo mapea tag → URL y falla explícito si el loader no está.
- [HW-PLAT-02] La lista de tags (kit, transversales, por vista) es una única fuente que consumen el build, el arranque y la galería.
- [HW-PLAT-03] El kit que usa la página viaja en UN módulo (LOTE) y la app en otro (BUNDLE): el arranque pide ambos en paralelo y el registrador publica los tags con `registerApp` (cada tag → la URL de su módulo).

## 4. Contratos HOW STRONG

- [HS-PLAT-01] Runtime Deno; dependencias de build en `deno.json` `imports`: `esbuild@0.28.1`, `sass@^1.105.0`, `zod@4.4.3`, `jsdom@29.1.1`, `@browserbasehq/stagehand@4.1.0`; schemas del kit (`@iswc/component-schemas`, `@iswc/loader-schemas`) por SHA de 40 hex.
- [HS-PLAT-02] Tareas: `build:scss`, `build`, `dev`, `serve`, `check`, `pin`, `vendor:ISWC`, `test`, `test:health`, `test:e2e`, `test:all`, `test:all:halt`, `sync:entregable`.
- [HS-PLAT-03] Build: `src/utils/build.ts` llama a `construirApp` del kit desde la URL del pin (`dist/cdn/build/construir-app.ts`). Entradas: `src/js/app/app.ts` (el BUNDLE de la app), `view/demo` y `src/vendor/iswc-base/kit-local`; lo demás entra dentro del bundle. `dist/cdn/js/app/app.min.mjs` = todos los componentes `coco-*` y todas las vistas en un módulo; `dist/cdn/kit-lote.min.mjs` = el LOTE del kit (los tags de `LOTE_TAGS`, armado por el kit desde el PIN publicado con `construirLoteKit`); `js/boot.ts` → `dist/cdn/boot.js` (IIFE). `import css from 'iswc:css'` incrusta el `.css` compilado del `.scss` hermano (`.tmp-scss/`); los imports del kit (`@jeff-aporta/iswc-base/…`) se reescriben a la URL del pin y `zod` queda externo (lo resuelve el import map).
- [HS-PLAT-04] Cache busting `?v=<6 caracteres del hash de contenido>` solo en origen mutable y nunca dentro de un `.mjs`; `dist/cdn/asset-hashes.json`, `dist/cdn/deps.json` (cierre por tag); `dist/cdn/cocoLoader.min.mjs` llama `L.registerApp({tag: { href, type: 'module' }}, { installSheets: false })` (los tags del kit → el LOTE, los de la app → el BUNDLE) y, con la primera interacción, `L.configure({ deps })` desde `cocoLoader.deps.json`; `dist/cdn/build-stamp.json`.
- [HS-PLAT-05] Pin único: `https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/loader.min.mjs` (`src/js/iswc.ts`), el mismo SHA en el alias `@jeff-aporta/iswc-base/` de `deno.json` y del import map de cada HTML. Prohibido `@main`, `@latest`, SHA corto, GitHub Pages o ramas en raw. `deno task pin` audita; `--nuevo=<sha40|ultimo>` actualiza tras verificar en jsDelivr (y vendoriza `src/vendor/iswc-base/deps.json` del SHA nuevo); luego `deno task vendor:ISWC` al mismo SHA.
- [HS-PLAT-06] Arranque de cada HTML: `boot.js` (tema y, además, la lista de tags en `globalThis.__COCO_TAGS__`) → `styles/app.css` → bloque `iswc:precarga` (lo escribe el build: import map con el alias y `zod` del pin, `modulepreload` del LOTE, del BUNDLE y del cierre del core que la app importa, `is-base.min.css` y `palettes.min.css` sin bloquear, loader del kit `.min.mjs` y `cocoLoader.min.mjs`) → `L.load(...KIT_TAGS, ...tagsArranque())` (el LOTE y el BUNDLE salen en paralelo, ya precargados) → `data-app-ready`.

## 5. Casos borde y errores

- [W-PLAT-09] Loader del kit ausente (CDN caído): el registrador lanza un error claro y el watchdog revela la página.
- [W-PLAT-10] Pin del kit no publicado en jsDelivr: el cambio de pin se rechaza sin tocar archivos.
- [W-PLAT-11] Un tag del kit que el LOTE no trae (hijo de `static deps` fuera de `LOTE_TAGS`) lo pide el loader al kit: el LOTE se mantiene cerrado bajo los hijos (`LOTE_TAGS` en orden topológico) para que eso no ocurra.

## 6. Pruebas (WHAT / HOW WEAK)

- [W-PLAT-12] Tras el build existen `boot.js`, `cocoLoader.min.mjs`, `kit-lote.min.mjs`, `js/app/app.min.mjs`, `deps.json`, `asset-hashes.json`, `build-stamp.json` y `_chunks/`.
- [W-PLAT-13] Un solo SHA de 40 hex del kit en todo HTML/TS y cero referencias mutables (`deno task pin` en exit 0).
- [W-PLAT-14] E2E: la página arranca sin errores de consola y queda marcada como lista.
- [W-PLAT-15] Medición de la carga en frío con `scripts/perf/medir-carga.ts` (Edge headless, el navegador del kit): peticiones, bytes y ms hasta definir cada tag. Los datos crudos quedan en `.tmp/medidas/`.

## 7. Notas

La carga en frío se mide, no se estima: `scripts/perf/medir-carga.ts` sirve la app con `deno task serve` y
mide con Edge headless las peticiones, los bytes y el ms hasta que cada tag queda definido. Antes del LOTE
y el BUNDLE: 152 peticiones y ~400 KB; después: 64 peticiones (11 al kit) y el arranque con 12 `modulepreload`.
Lo que queda fuera del arranque son los iconos (uno por SVG, los carga `<iswc-icon>` desde `assets/iconify/`).
