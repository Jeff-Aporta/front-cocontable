---
title: "Vista cartera — Cartera de CoContable"
description: "La cartera por cobrar o por pagar: búsqueda por nombre, totales (total, abonado, saldo, en mora), documentos pendientes, historial de abonos y registro de un abono."
---

# Vista `cartera` — Cartera

Página aislada: `/view/cartera/index.html`. Componente: `<coco-cartera>`.

## Alcance

- La cartera por cobrar o por pagar: búsqueda por nombre, totales (total, abonado, saldo, en mora), documentos pendientes, historial de abonos y registro de un abono.
- El cierre de caja del día: lo esperado por el sistema contra lo contado, la diferencia y los cierres anteriores.
- Fuera: La navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Props: `{ tipo }` (`CxC` o `CxP`): si la cartera es por cobrar o por pagar.
- Datos: `api` de `src/js/core/api.ts`. Sin sesión la empresa activa es `demo` (solo lectura).
- Eventos: Emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- No llamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
