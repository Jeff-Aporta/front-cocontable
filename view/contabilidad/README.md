---
title: "Vista contabilidad — Contabilidad de CoContable"
description: "Los comprobantes contables: lista con filtros y editor de renglones con totales y diferencia; pendiente, finalizar, anular y eliminar."
---

# Vista `contabilidad` — Contabilidad

Página aislada: `/view/contabilidad/index.html`. Componente: `<coco-comprobantes>`.

## Alcance

- Los comprobantes contables: lista con filtros y editor de renglones con totales y diferencia; pendiente, finalizar, anular y eliminar.
- Fuera: La navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Props: Sin props: la vista no recibe nada del shell (`SinProps`).
- Datos: `api` de `src/js/core/api.ts`. Sin sesión la empresa activa es `demo` (solo lectura).
- Eventos: Emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- No llamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
