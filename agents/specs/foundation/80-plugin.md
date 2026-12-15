---
title: "agents/specs/foundation/80-plugin.md"
description: "CoContable como plugin COMPLETO del ecosistema: el manifiesto que publica, sus tags, sus vistas, su layout, sus rutas y sus datos."
---

# 80 — CoContable como plugin del ecosistema

> Alcance: qué publica la app para que el catálogo del kit la enrute. Fuera: el catálogo mismo y el gateway
> (viven en el kit, `iswc-base`), y el contenido de cada vista (spec `20`).

## 1. Propósito (WHAT)

CoContable no es «una página que usa el kit»: es un **plugin completo** del ecosistema. Publica su manifiesto
(`dist/cdn/plugin.json`, contrato `iswc-plugin/v1`), sus tags, sus vistas, su armazón (layout), sus rutas y de
dónde saca sus datos; el catálogo del kit (`iswc-catalogo/v1`) los indexa con el pin SHA dentro de cada URL, y
el gateway enruta una ruta a la vista que la sirve y carga sus tags.

Decisión del autor (11-dic-2026): «todos los componentes de los proyectos se consolidan como plugin en ISWC base,
se enrutan por gateway» y «además de los componentes, los layouts y vistas también deben quedar ahí como
componentes del plugin; todo, absolutamente todo, distribuido como plugin».

## 2. Requisitos WHAT

- [W-PLUG-01] La app publica un manifiesto `iswc-plugin/v1` (`dist/cdn/plugin.json`) con su nombre, su repo, su
  prefijo de tags, su versión, su registrador y el pin del kit que consume.
- [W-PLUG-02] El manifiesto publica **exactamente** los tags del registro único de la app (`kit-tags.ts`): ni uno
  más, ni uno menos, y cada `href` apunta a un módulo que existe.
- [W-PLUG-03] El manifiesto declara sus **vistas** (la página que abre, los tags que necesita y el armazón que la
  envuelve), su **layout** (el shell) y sus **rutas** (ruta pública → vista que abre).
- [W-PLUG-04] Toda vista con página abre una página que existe; toda vista que nombra un layout lo encuentra
  declarado; toda ruta abre una vista declarada y empieza por barra.
- [W-PLUG-05] El manifiesto dice de dónde saca sus datos el plugin (el API, cómo se autentica y dónde vive la
  sesión).
- [W-PLUG-06] El manifiesto declara el cierre completo (los chunks que pide de una vez) y el hash de contenido de
  lo que publica (el registrador y cada módulo): sin hash no hay caché invalidable en origen mutable.
- [W-PLUG-07] El pin del kit que declara el manifiesto es el MISMO que usa la app (`src/js/iswc.ts`): el manifiesto
  no puede apuntar a una versión del kit que la app no consume.
- [W-PLUG-08] Un tag lo trae **un solo plugin**: la app no publica tags del kit en su manifiesto.

## 3. Guía HOW WEAK

- [HW-PLUG-01] La fuente única de las vistas, el layout, las rutas y los datos es
  `src/js/consts/plugin/vistas.ts`; el manifiesto y el catálogo salen de ahí, no de una copia a mano.

## 4. Contratos HOW STRONG

- [HS-PLUG-01] El manifiesto lo escribe el KIT: `src/utils/build.ts` le pasa la opción `plugin` a `construirApp`
  (el descriptor lo arma y valida `src/utils/plugin.ts`). El manifiesto, el registrador (`cocoLoader.min.mjs`) y
  los hashes salen del MISMO build y con el MISMO `?v=`.
- [HS-PLUG-02] Las rutas del manifiesto son relativas al repo (`view/inicio/index.html`): el catálogo las
  convierte en URL con el pin dentro.
- [HS-PLUG-03] Los contratos del plugin (vistas, layout, rutas y datos) son schemas de Zod en
  `src/js/consts/plugin/schemas.ts`; los tipos se derivan de ahí y nunca se escriben a mano.

## 5. Casos borde y errores

- [W-PLUG-09] Si una vista apunta a una página que no existe, si nombra un tag que la app no publica, si usa un
  layout sin declarar o si una ruta abre una vista inexistente, el build **falla**: un manifiesto que miente rompe
  a quien monta la app.

## 6. Pruebas (WHAT / HOW WEAK)

- [W-PLUG-10] El manifiesto cumple [W-PLUG-01] a [W-PLUG-08], y cada vista, layout y ruta apunta a algo que
  existe (`tests/plugin/plugin-manifiesto.test.ts`).

## 7. Notas

- El registro del kit (`agents/scripts/plugins.json` del repo `is-webcomponents`) es la entrada de la app en el
  catálogo del ecosistema: de ahí salen el SHA del plugin y sus tags para el `catalogo.json` que publica el kit.
- La galería de componentes (`coco-galeria`) es un tag más de la app: su módulo va suelto, no en el bundle, y la
  página de la demo lo publica.
