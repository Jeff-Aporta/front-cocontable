---
title: Qué es front-cocontable
Estado: vigente
Autor: Jeff Aporta
tags: [docs, general]
aliases: [que es, general]
---

# Qué es front-cocontable

Interfaz de **CoContable**: contabilidad, facturación, inventario y cartera para Colombia. Web components vanilla sobre [iswc-base](https://github.com/Jeff-Aporta/is-webcomponents), sin framework.…

## Cómo se usa

| Comando | Qué hace |
|---|---|
| `deno task build:scss` | deno run -A scripts/build/build-scss.mjs |
| `deno task icons` | deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ asset |
| `deno task build` | deno task icons ; deno task build:scss && deno run -A src/utils/build.ts |
| `deno task dev` | deno run -A src/utils/build.ts --watch |
| `deno task serve` | deno run -A jsr:@std/http@1/file-server -p 8422 --host 127.0.0.1 |
| `deno task check` | deno check src/js/ view/ |
| `deno task pin` | deno run -A src/vendor/iswc-base/tools/pin-update.mjs --repo=Jeff-Aporta/is-webcomponents  |
| `deno task vendor:ISWC` | deno run -A scripts/vendor/vendor-iswc-tools.mjs |
| `deno task test` | deno task build && deno run -A scripts/gate/test-health.mjs |
| `deno task test:health` | deno run -A scripts/gate/test-health.mjs |
| `deno task test:e2e` | deno run -A scripts/gate/e2e/run.ts |
| `deno task test:all` | deno run -A scripts/gate/run-test-all.mjs |
| `deno task test:all:halt` | deno run -A scripts/gate/run-test-all.mjs --halt |
| `deno task sync:entregable` | deno run -A scripts/gate/sync-to-entregable.mjs |
| `deno task fichas` | deno run -A scripts/gen/fichas.mjs |

## Qué manda

- El estándar de estructura vive en el repo `dsh-homogenize` (`agents/specs/estandar-homogenizacion.md`): `docs/`, `agents/` y `AGENTS.md`.
- [El índice de la documentación](../README.md).
- `AGENTS.md` (en la raíz): el índice maestro, sin huérfanos.
