---
title: "Vista informes — Informes de CoContable"
description: "Todos los informes en una pantalla: índice por grupo, parámetros, totales, tabla y exportación a Excel."
---

# Vista `informes` — Informes

Página aislada: `/view/informes/index.html`. Componente: `<coco-informes>`.

## Alcance

- Todos los informes en una pantalla: índice por grupo, parámetros, totales, tabla y exportación a Excel.
- Fuera: La navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Props: Sin props: la vista no recibe nada del shell (`SinProps`).
- Datos: `api` de `src/js/core/api.ts`. Sin sesión la empresa activa es `demo` (solo lectura).
- Eventos: Emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- No llamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
