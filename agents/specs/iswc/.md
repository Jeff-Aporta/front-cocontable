---
title: "agents/specs/iswc/ — skills del kit"
description: "Skills operativas del kit iswc-base para esta app (componente, demo, vista, pin) y la copia de la skill general con el catálogo del kit."
---

# agents/specs/iswc/ — skills del kit iswc-base para esta app

Copias sembradas por `create-iswc-app` desde el kit (`iswc-base/skills/iswc-foundation`). Son el
estándar común de TODAS las apps ISWC: si una regla cambia, cambia en el kit y se vuelve a sembrar.

| Skill | Cuándo |
| --- | --- |
| [`kit/SKILL.md`](kit/SKILL.md) · [`kit/catalog.md`](kit/catalog.md) · [`kit/reference.md`](kit/reference.md) | **Primero, siempre**: la skill general del kit con el índice de TODOS los componentes `iswc-*` (catálogo) y el mapa intención → componente. Antes de crear una pieza, busca aquí la que ya existe |
| [`nuevo-componente.md`](nuevo-componente.md) | Crear un componente `coco-*` (4 archivos + registro + props Zod) |
| [`demo-componente.md`](demo-componente.md) | Escribir o ampliar el playground `.json` y la ficha `.md` de un componente |
| [`nueva-vista.md`](nueva-vista.md) | Crear una vista `view/<v>/` (shell, index aislado, demo, utils) |
| [`actualizar-pin.md`](actualizar-pin.md) | Subir el kit a otro SHA (pin + CDN + gate) |

Specs y pruebas se escriben con [`../especificar-what.md`](../especificar-what.md). El estándar
completo (arquitectura, build, estilos, Zod, pruebas, sync):
[iswc-foundation/SKILL.md](https://github.com/Jeff-Aporta/is-webcomponents/blob/937a06bf5914f752e29fdc7b26cc9ebb7dabf0c7/agents/skills/iswc-foundation/SKILL.md).
`kit/` es una copia fijada al SHA del pin (no se edita): `deno task docs:kit` la refresca al
subir el pin. Las herramientas del kit NO se copian: se consumen por CDN con el alias `@iswc/*`
de `deno.json` (al mismo SHA del pin).
