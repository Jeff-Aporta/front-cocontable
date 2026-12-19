---
title: "Vista ajustes — Configuración de CoContable"
description: "La configuración de la cuenta: empresas y equipo, agentes de IA con su bitácora, y apariencia (tema y paleta)."
---

# Vista `ajustes` — Configuración

Página aislada: `/view/ajustes/index.html`. Componente: `<coco-ajustes>`.

## Alcance

- La configuración de la cuenta: empresas y equipo, agentes de IA con su bitácora, y apariencia (tema y paleta).
- Fuera: La navegación y el menú lateral (los decide `<coco-app>`), el diálogo de acceso (`<coco-acceso>`) y el resto de vistas.

## Contrato

- Props: `{ seccion }` (`empresas`, `agentes` o `apariencia`): la pestaña que se abre.
- Datos: `api` de `src/js/core/api.ts`. Sin sesión la empresa activa es `demo` (solo lectura).
- Eventos: Emite `coco:abrir` (ventana) con el id del módulo para que el shell lo abra.

## Qué no hacer

- No llamar `fetch` desde la vista: los datos salen de `core/api.ts`.
- No importar componentes de otra vista: lo compartido sube a `src/js/components/coco/`.
- No tocar la API desde aquí: los valores definitivos los calcula el API.
