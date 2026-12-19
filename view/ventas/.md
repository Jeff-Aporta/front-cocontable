---
title: "Vista ventas — Ventas de CoContable"
description: "La pantalla de ventas: la lista de documentos por clase con su estado y el detalle con imprimir, finalizar, anular y nota crédito."
---

# Vista `ventas` — Ventas

Página aislada: `/view/ventas/index.html`. Componente: `<coco-factura>`.

## Alcance

- La pantalla de ventas: la lista de documentos por clase con su estado y el detalle con imprimir, finalizar, anular y nota crédito.
- La digitación de un documento con renglones (factura de venta, tirilla POS, cotización, remisión o factura de compra), con sus totales y su diferencia.
- Fuera: La navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Props: `{ clase }` (por defecto `POS`): la clase del documento a digitar.
- Datos: `api` de `src/js/core/api.ts`. Sin sesión la empresa activa es `demo` (solo lectura).
- Eventos: Emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- No llamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
