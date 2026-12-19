---
title: "Vista inicio — el tablero de CoContable"
description: "La vista de inicio de CoContable: el tablero con la cifra del mes, la gráfica de los últimos meses y los últimos documentos."
---

# Vista `inicio` — el tablero de CoContable

Página aislada: `/view/inicio/index.html`. Componente: `<coco-inicio>`.

## Alcance

- Dentro: el tablero de inicio (tarjetas por módulo con la cifra del mes, la gráfica de
  ingresos/costos/gastos de los últimos meses y los últimos documentos).
- Fuera: la navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso
  (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Sin props: la vista no recibe nada del shell (`SinProps`).
- Datos: `GET tablero` de la empresa activa, por `api` de `src/js/core/api.ts`. Sin sesión
  la empresa activa es `demo` (solo lectura).
- Eventos: emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- Nollamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
