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
- [W-PLAT-08] La carga en frío pide menos de 20 peticiones de módulos: el kit llega en un módulo por LIB (el loader de cada LIB enruta sus tags) y la app en un BUNDLE (un módulo), no módulo a módulo.

## 3. Guía HOW WEAK

- [HW-PLAT-01] Separar el loader del kit (externo, CDN) del registrador de la app (propio, generado por el build): el registrador solo mapea tag → URL y falla explícito si el loader no está.
- [HW-PLAT-02] La lista de tags (kit, transversales, por vista) es una única fuente que consumen el build, el arranque y la galería.
- [HW-PLAT-03] El kit que usa la página viaja en las LIBs que lo publican (`iswc-ui-kit`, `iswc-data-kit`), una por LIB, y la app en un BUNDLE: el arranque los pide en paralelo y el registrador publica los tags de la app con `registerApp` (cada tag → la URL de su módulo).

## 4. Contratos HOW STRONG

- [HS-PLAT-01] Runtime Deno; dependencias de build en `deno.json` `imports`: `esbuild@0.28.1`, `sass@^1.105.0`, `zod@4.4.3`, `jsdom@29.1.1`, `@browserbasehq/stagehand@4.1.0`; schemas del kit (`@iswc/component-schemas`, `@iswc/loader-schemas`) por SHA de 40 hex.
- [HS-PLAT-02] Tareas: `build:scss`, `build`, `dev`, `serve`, `check`, `pin`, `docs:kit`, `test`, `test:health`, `test:e2e`, `test:all`, `test:all:halt`, `sync:entregable`.
- [HS-PLAT-03] Build: `src/utils/build.ts` llama a `construirApp` del kit desde la URL del pin (`dist/cdn/build/construir-app.ts`). Entradas: `src/js/app/app.ts` (el BUNDLE de la app) y `view/demo`; lo demás entra dentro del bundle. `dist/cdn/js/app/app.min.mjs` = todos los componentes `coco-*` y todas las vistas en un módulo. SIN LOTE del armazón: desde el pin `937a06b…` los tags `iswc-*` de interfaz los publican las LIBs (`plugins.json` del pin) y los enruta el loader en runtime, no el grafo `deps.json` del kit. `js/boot.ts` → `dist/cdn/boot.js` (IIFE). `import css from 'iswc:css'` incrusta el `.css` compilado del `.scss` hermano (`.tmp-scss/`); los imports del kit (`@jeff-aporta/iswc-base/…`) se reescriben a la URL del pin y `zod` queda externo (lo resuelve el import map). Con la opción `plugin` (el descriptor lo arma `src/utils/plugin.ts`) el kit publica además el manifiesto del plugin `dist/cdn/plugin.json` (contrato `iswc-plugin/v1`, spec `80`).
- [HS-PLAT-04] Cache busting `?v=<6 caracteres del hash de contenido>` solo en origen mutable y nunca dentro de un `.mjs`; `dist/cdn/asset-hashes.json`, `dist/cdn/deps.json` (cierre por tag); `dist/cdn/cocoLoader.min.mjs` llama `L.registerApp({tag: { href, type: 'module' }}, { installSheets: false })` (los tags de la app → el BUNDLE; los del kit, los enruta el loader de cada LIB) y, con la primera interacción, `L.configure({ deps })` desde `cocoLoader.deps.json`; `dist/cdn/build-stamp.json`.
- [HS-PLAT-05] Pin único: `https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/loader.min.mjs` (`src/js/iswc.ts`), el mismo SHA en el alias `@jeff-aporta/iswc-base/` de `deno.json` y del import map de cada HTML. Prohibido `@main`, `@latest`, SHA corto, GitHub Pages o ramas en raw. `deno task pin` audita; `--nuevo=<sha40|ultimo>` actualiza tras verificar en jsDelivr. El grafo del kit (`deps.json`) NO se vendoriza: el build lo baja del CDN del pin. Las herramientas del kit (pruebas, cooldown, sync, pines) tampoco: se consumen por CDN con el alias `@iswc/*` de `deno.json`, al MISMO SHA.
- [HS-PLAT-06] Arranque de cada HTML: `boot.js` (tema y, además, la lista de tags en `globalThis.__COCO_TAGS__`) → `styles/app.css` → bloque `iswc:precarga` (lo escribe el build: import map con el alias y `zod` del pin, `modulepreload` del BUNDLE y del cierre del core que la app importa (los tags del kit que viven en una LIB los enruta el loader), `is-base.min.css` y `palettes.min.css` sin bloquear, loader del kit `.min.mjs` y `cocoLoader.min.mjs`) → `L.load(...KIT_TAGS, ...tagsArranque())` (el BUNDLE sale precargado; los tags del kit los enruta el loader de su LIB) → `data-app-ready`.

- [HS-PLAT-07] Los controllers de cliente (las entidades del contrato) NO se definen ni se copian en el front: se cargan del API con `GET {api}/public-controllers` (manifiesto, núcleo `core.<hash>.js` y un módulo por plugin). El front importa esos módulos ES por su URL y arma los clientes con `crear({ baseUrl, token, headers })`; el token de sesión y la empresa activa los pone el front. Los tipos son los `.d.ts` que sirve el API (`@cocontable/dominio`, `@cocontable/identity` en el import map), no una copia. El detector de vendor (`deno task test:vendor`) corre en el gate (`tests/gobernanza/vendor-controllers.test.ts`): no hay copia de DER, ni cliente de DER vendorizado, ni import directo de DER, ni un `*.schemas.ts` que redeclare entidades del contrato.

## 5. Casos borde y errores

- [W-PLAT-09] Loader del kit ausente (CDN caído): el registrador lanza un error claro y el watchdog revela la página.
- [W-PLAT-10] Pin del kit no publicado en jsDelivr: el cambio de pin se rechaza sin tocar archivos.
- [W-PLAT-11] Un tag `iswc-*` que la app usa lo pide el loader al runtime: si vive en una LIB del pin (`plugins.json`), el loader lo enruta a esa LIB; si es del núcleo, lo baja del CDN del pin. La app no lleva copia de ningún tag del kit.

## 6. Pruebas (WHAT / HOW WEAK)

- [W-PLAT-12] Tras el build existen `boot.js`, `cocoLoader.min.mjs`, `js/app/app.min.mjs`, `deps.json`, `asset-hashes.json`, `build-stamp.json`, `plugin.json` (el manifiesto del plugin) y `_chunks/`. En el repo NO hay carpeta `vendor`: todo lo del kit se consume por CDN con el pin.
- [W-PLAT-13] Un solo SHA de 40 hex del kit en todo HTML/TS y cero referencias mutables (`deno task pin` en exit 0).
- [W-PLAT-14] E2E: la página arranca sin errores de consola y queda marcada como lista.
- [W-PLAT-15] Medición de la carga en frío con `scripts/perf/medir-carga.ts` (Edge headless, el navegador del kit): peticiones, bytes y ms hasta definir cada tag. Los datos crudos quedan en `.tmp/medidas/`.
- [W-PLAT-16] El front no vendoriza los controllers de DER: el detector de vendor sale limpio (`deno task test:vendor`, también en el gate).
- [W-PLAT-17] Los assets de la app (arte, marca e iconos) están en `src/assets/` y las rutas publicadas (el HTML y el arranque) lo dicen: no hay `assets/` en la raíz (`tests/estructura`).

## 7. Notas

La carga en frío se mide, no se estima: `scripts/perf/medir-carga.ts` sirve la app con `deno task serve` y
mide con Edge headless las peticiones, los bytes y el ms hasta que cada tag queda definido. Con el BUNDLE y las LIBs del kit: 64 peticiones (11 al kit) y el arranque con 12 `modulepreload`.
Lo que queda fuera del arranque son los iconos (uno por SVG, los carga `<iswc-icon>` desde `src/assets/iconify/`; `deno.json` → `iswc.host` es la base publicada de esa carpeta: `https://jeff-aporta.github.io/front-cocontable/src/`).
