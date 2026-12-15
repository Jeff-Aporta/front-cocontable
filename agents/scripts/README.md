---
title: Los scripts (las herramientas)
Estado: vigente
Autor: Jeff Aporta
tags: [agents, scripts]
aliases: [scripts]
---

# Los scripts (las herramientas)

Los **scripts** son las herramientas: escaneos, verificadores y pins. Con `--ayuda`, salida JSON y códigos 0/1/2.

> El estándar completo vive en el repo `dsh-homogenize`: `agents/specs/estandar-homogenizacion.md`.

## Las herramientas

| Script | Qué hace | Cómo se corre |
|---|---|---|
| `check-formato.mjs` | El detector de las TRES reglas de formato del autor (11-dic-2026): una sentencia por línea, un type por línea y `type` en vez de `interface`. Sale con código 1 si hay violaciones. | `deno task test:formato` |
| `codemod-formato.mjs` | Parte las líneas que tienen dos sentencias (no toca la lógica). | `node agents/scripts/codemod-formato.mjs --repo . --aplicar` |
| `tipos-formato.mjs` | Deja cada type en una línea y convierte `interface` en `type`. | `node agents/scripts/tipos-formato.mjs --repo . --aplicar` |

La regla **falla sola**: la prueba `tests/gobernanza/formato.test.ts` llama a `analizarRepo(raíz)` y sale en rojo
si alguien vuelve a romper cualquiera de las tres reglas.

## Pendiente

Cuando se escriba un script, se añade a esta tabla y al `AGENTS.md`.
