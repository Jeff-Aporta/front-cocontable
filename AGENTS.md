# AGENTS.md — front-cocontable

Interfaz de **CoContable** (contabilidad, facturación, inventario y cartera para Colombia). Web components vanilla sobre el kit **iswc-base** por CDN, en Deno, creada con `create-iswc-app` (estándar **iswc-foundation**). Se publica en GitHub Pages. El API es `Jeff-Aporta/api-cocontable` (Cloudflare Workers + SQLite en el VPS).

Stack completo: skill [`stack-apps`](https://github.com/Jeff-Aporta/Jeff-Aporta/tree/main/skills/stack-apps). Estándar de apps: skill `iswc-foundation` (instalada en Claude).

> **Índice exhaustivo de los `.md` de este repo (cero huérfanos).**

<!-- INICIO ÍNDICE GENERADO POR migrar-agents.mjs -->
## Runbooks

- [README](agents/runbooks/README.md) — Los runbooks (el CÓMO)

## Especificaciones

- [FOUNDATION](agents/specs/FOUNDATION.md) — Prompt guía para reconstruir la app SOLO desde las specs (agentes HOW a ciegas), cumpliendo cada requisito [W-], [HW-] y [HS-].
- [README](agents/specs/README.md) — Índice de las specs de CoContable: la fundación normativa, el W2H, el estándar de redacción y las skills del kit.
- [W2H](agents/specs/W2H.md) — Pasos para mantener las specs fundación al día en cada cambio (What → How) antes de cerrar el trabajo.
- [especificar-what](agents/specs/especificar-what.md) — Cómo se escriben specs y pruebas en una app ISWC (estándar común). Úsala antes de escribir o cambiar una spec, una prueba o un comportamiento observable.
- [10-plataforma](agents/specs/foundation/10-plataforma.md) — Qué es CoContable, cómo arranca la página, las tareas de Deno, el build a dist/cdn/ y los pines del kit.
- [20-componentes-y-vistas](agents/specs/foundation/20-componentes-y-vistas.md) — Cómo se define un componente coco-*, cómo se registra y cómo se define una vista con el catálogo del kit.
- [70-pruebas-gate-y-sync](agents/specs/foundation/70-pruebas-gate-y-sync.md) — El sistema común de pruebas del kit, la batería test:all y el sync al entregable.
- [README](agents/specs/foundation/README.md) — Índice de las specs fundación normativas de CoContable: el tema de cada archivo y su prioridad de redacción.
- [_BRIEF](agents/specs/foundation/_BRIEF.md) — Brief de redacción de las specs fundación: formato, prioridad (WHAT > HOW WEAK > HOW STRONG) e IDs de requisito.
- [README](agents/specs/iswc/README.md) — Skills operativas del kit iswc-base para esta app (componente, demo, vista, pin) y la copia de la skill general con el catálogo del kit.
- [actualizar-pin](agents/specs/iswc/actualizar-pin.md) — Subir el kit iswc-base a otro SHA en una app ISWC (pin congelado + CDN + gate). Úsala para alinear la app con la última versión del kit, periódicamente.
- [demo-componente](agents/specs/iswc/demo-componente.md) — Escribir el playground .json (iswc-preview/v1) y registrar un componente en la galería de la app. Úsala al crear un componente o al cambiar su API pública.
- [PROMPT](agents/specs/iswc/kit/PROMPT.md) — Prompt de sistema para los agentes que trabajan con ISWC: las reglas del stack.
- [SKILL](agents/specs/iswc/kit/SKILL.md) — La skill general del kit iswc-base: cómo se construye una app con web components y qué reglas son obligatorias.
- [catalog](agents/specs/iswc/kit/catalog.md) — Índice de TODOS los componentes iswc-* del kit: qué existe antes de crear uno nuevo.
- [reference](agents/specs/iswc/kit/reference.md) — Mapa intención → componente del kit: qué tag usar para cada necesidad.
- [build](agents/specs/iswc/kit/tools/build.md) — Cómo se funda una app ISWC nueva o se extiende una existente: el comando `/iswc-base:build`.
- [local](agents/specs/iswc/kit/tools/local.md) — Cómo se traen copias locales del kit (JS + CSS) para iterar sin publicar el kit.
- [migrate](agents/specs/iswc/kit/tools/migrate.md) — Cómo se migra un frontend con framework (React, MUI, Svelte…) a vanilla + iswc-*.
- [runtime](agents/specs/iswc/kit/tools/runtime.md) — Herramientas del kit que no son tags iswc-*: APIs, esquemas y pruebas.
- [nueva-vista](agents/specs/iswc/nueva-vista.md) — Crear una vista view/<v>/ en una app ISWC (shell, página aislada, demo, utils y registro). Úsala cuando nace un dominio nuevo de la app.
- [nuevo-componente](agents/specs/iswc/nuevo-componente.md) — Crear un componente coco-* en una app iswc. Úsala cada vez que nace una pieza visible nueva o se migra una existente al estándar.

## Skills

- [SKILL](agents/skills/front-cocontable/SKILL.md) — Recetas para trabajar en front-cocontable (interfaz de CoContable sobre iswc-base): agregar un catálogo o un campo, una pantalla al menú, una vista nueva, un informe, o conectar una acción con el API. Usar al tocar este repo.

## Herramientas y scripts

- [README](agents/scripts/README.md) — Los scripts (las herramientas)

## Subproyectos

- [010-Que-es](docs/010-General/010-Que-es.md) — Qué es front-cocontable
- [010-Mapa-de-vistas.md](docs/020-Vistas/010-Mapa-de-vistas.md) — Las pantallas del front en un diagrama (SVG y PNG).
- [README](docs/README.md) — front-cocontable · Documentación
- [coco-acceso](src/js/components/coco/coco-acceso.md) — Diálogo para iniciar sesión o crear la cuenta contra el API de CoContable.
- [coco-app](src/js/components/coco/coco-app.md) — Shell de CoContable sin barra superior: panel izquierdo con marca, módulos y usuario, y un área de trabajo divisible en dos vistas.
- [coco-catalogo](src/js/components/coco/coco-catalogo.md) — Pantalla de cualquier catálogo: barra con búsqueda, exportar y crear, tabla y ficha por pestañas.
- [coco-ficha](src/js/components/coco/coco-ficha.md) — Formulario declarativo en un drawer con pestañas (derecha en tablet y escritorio, abajo en el celular); devuelve los valores al guardar.
- [coco-tabla](src/js/components/coco/coco-tabla.md) — Tabla de datos sobre la grilla del kit, con columnas declarativas y aviso de la fila elegida.
- [README](tests/e2e/README.md) — Pruebas que abren la app en un navegador real (Stagehand + Playwright) contra el servidor estático
- [README](view/ajustes/README.md) — La configuración de la cuenta: empresas y equipo, agentes de IA con su bitácora, y apariencia (tema y paleta).
- [coco-ajustes](view/ajustes/components/coco-ajustes.md) — Configuración de la cuenta: empresas y equipo, agentes de IA con su bitácora, y apariencia (tema y paleta).
- [README](view/cartera/README.md) — La cartera por cobrar o por pagar: búsqueda por nombre, totales (total, abonado, saldo, en mora), documentos pendientes, historial de abonos y registro de un abono.
- [coco-caja](view/cartera/components/coco-caja.md) — Cierre de caja del día: lo esperado por el sistema contra lo contado, la diferencia y los cierres anteriores.
- [coco-cartera](view/cartera/components/coco-cartera.md) — Cartera por cobrar o por pagar: búsqueda por nombre, totales (total, abonado, saldo, en mora), documentos pendientes, historial de abonos y registro de un abono.
- [README](view/contabilidad/README.md) — Los comprobantes contables: lista con filtros y editor de renglones con totales y diferencia; pendiente, finalizar, anular y eliminar.
- [coco-comprobantes](view/contabilidad/components/coco-comprobantes.md) — Comprobantes contables: lista con filtros y editor de renglones con totales y diferencia; pendiente, finalizar, anular y eliminar.
- [README](view/informes/README.md) — Todos los informes en una pantalla: índice por grupo, parámetros, totales, tabla y exportación a Excel.
- [coco-informes](view/informes/components/coco-informes.md) — Todos los informes en una pantalla: índice por grupo, parámetros, totales, tabla y exportación a Excel.
- [README](view/inicio/README.md) — La vista de inicio de CoContable: el tablero con la cifra del mes, la gráfica de los últimos meses y los últimos documentos.
- [coco-inicio](view/inicio/components/coco-inicio.md) — Tablero de inicio: tarjetas por módulo con la cifra del mes, gráfica de los últimos meses y últimos documentos.
- [README](view/ventas/README.md) — La pantalla de ventas: la lista de documentos por clase con su estado y el detalle con imprimir, finalizar, anular y nota crédito.
- [coco-documentos](view/ventas/components/coco-documentos.md) — Lista de documentos por clase con su estado, y el detalle con imprimir, finalizar, anular y nota crédito.
- [coco-factura](view/ventas/components/coco-factura.md) — Digitación de un documento con renglones: factura de venta, tirilla POS, cotización, remisión o factura de compra.

## Documentación

- [README](README.md) — Interfaz de **CoContable**: contabilidad, facturación, inventario y cartera para Colombia.

## Excepciones

- `scripts/` no se mueve: scripts/ es el pipeline del producto (build, gate, gen, kit-docs, perf, offline): sus rutas son contrato con las tareas de deno.json y con el despliegue

<!-- FIN ÍNDICE GENERADO POR migrar-agents.mjs -->

<!-- catalogo-ecosistema:inicio -->
## Catálogo del ecosistema: reutilizar por plugin, nunca redefinir

Antes de crear **cualquier** componente, búscalo en el catálogo de TODO el ecosistema:
[references/ecosistema.md](https://github.com/Jeff-Aporta/is-webcomponents/blob/main/agents/skills/iswc-base/references/ecosistema.md). Trae el núcleo `iswc-*`, los plugins del kit (ui-kit, data-kit con los
diagramas `iswd-*`, docs-kit) y los componentes de cada app que publica `dist/cdn/plugin.json` (`av-*`, `crm-*`,
`m2-*`, `coco-*`, `cola-*`…). De cada tag da el repo, el prefijo, el SHA fijado, un resumen, la ficha `.md` y el bloque de carga.

1. **Si ya existe, se reutiliza por el sistema de plugins, con su SHA fijado**: el bloque
   `<script type="application/json" data-iswc-plugin>{usuario, repo, sha, tipo}</script>` o `iswcLoader.cargarPlugin(...)`.
   Nunca se copia su código ni se crea un equivalente con otro prefijo (no se crea un `ame-link`, porque ya existe `av-link`).
2. **Si no cubre el caso nuevo, se adapta en SU repo**: se vuelve genérico y transversal, se publica y las demás apps lo
   consumen por plugin.
3. **Crear, cambiar o borrar un componente obliga a actualizar el catálogo.** Lo hace solo el push: `avisar-vps.yml` →
   `dsh-gh-pull` en el VPS → `agents/scripts/vigilante-plugins.ts` del kit sube el pin al HEAD, actualiza el registro
   (`agents/scripts/plugins.json`) y regenera el catálogo. Una app nueva con `plugin.json` entra sola en su primer push.
   A mano, en el kit: `deno task pin-update` y luego `deno task catalogo:ecosistema` (`deno task sync:pins` también lo regenera).
4. El guardián `agents/tests/gobernanza/catalogo-ecosistema.test.ts` del kit falla si un tag publicado falta en el catálogo
   o si este trae un SHA viejo. Esta app publica su `plugin.json`: sus tags tienen que estar en el catálogo.
<!-- catalogo-ecosistema:fin -->

## Antes de tocar código

1. Este archivo completo.
2. [`agents/skills/front-cocontable/SKILL.md`](agents/skills/front-cocontable/SKILL.md): recetas (catálogo, módulo del menú, vista, campo).
3. [`agents/specs/iswc/kit/catalog.md`](agents/specs/iswc/kit/catalog.md): componentes del kit (no reinventes ninguno).
4. La skill de la tarea en [`agents/specs/iswc/`](agents/specs/iswc/README.md) (componente, demo, vista, pin).

## Mapa

```
index.html                  shell <coco-app>; metas cocontable-api (producción) y cocontable-api-local (desarrollo)
src/assets/brand/         el coco: isotipo.svg, logo-horizontal.svg
src/assets/dl.js          íconos (los literales se barren solos; los que pinta el kit van en `extra`)
src/js/app/                  bundle de la app (un módulo con todos los componentes y vistas): la entrada del build
src/js/core/
  api.ts                    sesión, empresa activa (cabecera X-Empresa), preferencias y las llamadas: las ENTIDADES
                            por los módulos que sirve el API y las rutas propias del API por fetch
  controladores.ts          los controllers que sirve el API (GET public-controllers): manifiesto, núcleo y módulos
  menu.ts                   módulos del panel izquierdo: id → tag + props   ← una pantalla nueva = una línea
  catalogos.ts              catálogos declarativos (columnas + campos por pestaña)  ← un catálogo o campo nuevo va aquí
  apariencia.ts             tema y paleta (Delfín claro por defecto)
  ui.ts · tirilla.ts        formato, caché de listas, CSV, impresión de la tirilla
src/js/base/                componente.ts (molde + html), controles.ts (selector, campo), zod.ts, props-registro.ts
src/js/consts/              los contratos de la app, un `schemas.ts` por area: api/ (lo que llega del API y las
                            definiciones) · componentes/ (props) · controladores/ (el manifiesto de
                            public-controllers) · demo/ · loader/ · tags/ · arte/ · aplicacion/
src/js/components/coco/     coco-app (shell) · coco-acceso · coco-tabla · coco-ficha · coco-catalogo
view/<vista>/               una carpeta por vista: index.html (la vista sola) · README.md (alcance) · components/
view/inicio/                inicio · ventas (factura, documentos) · cartera (cartera, caja) · informes · contabilidad · ajustes
view/demo/                  galería de componentes
docs/                       documentación del repo: README.md (índice), index.html (visor), 010-General/, 999-Adjuntos/
agents/                     material de los agentes: specs/ (el QUÉ) · runbooks/ (el CÓMO) · scripts/ (las herramientas) · skills/
scripts/gen/fichas.*        genera el .md y el .json de cada componente y la galería (deno task fichas)
src/styles/                 _tokens, _mixins, _vista (patrones de pantalla), app.scss
dist/cdn/                   build (se versiona: es lo que sirve GitHub Pages)
```

## Reglas duras

1. Vanilla + Web Components, Deno. Cero frameworks ni bundler en runtime. Kit solo por CDN con un único SHA de 40 hex.
2. UI con el kit (`iswc-*`). Colores solo por tokens `--iswc-*`. La fuente es `--iswc-sans`.
3. **Sin barra superior.** Todo el control va en el panel izquierdo de `<coco-app>`: marca y hamburguesa arriba, módulos al centro, empresa y usuario abajo. El área de trabajo se puede dividir en dos vistas.
4. **Paleta Delfín y tema claro por defecto**; lo que el usuario elija se guarda en sus preferencias (`PUT /api/preferencias`) y en el navegador.
5. Cada componente: `.ts` + `.scss` + `.md` + `.json`, registrado en `src/js/kit-tags.ts`, en `src/js/components/coco/all.ts` y en `scripts/gen/fichas.json` (`deno task fichas` genera `.md`, `.json` y la galería).
6. Tipos con Zod en `src/js/consts/<area>/schemas.ts` (uno por area); lo que llega del API se parsea, nunca `as`.
7. Las vistas no llaman `fetch`: usan `api` de `core/api.ts`. Sin sesión se muestra la empresa `demo` (solo lectura) y cada escritura invita a entrar (evento `coco:acceso`).
8. Los valores que se muestran al digitar (totales de la factura, diferencia del comprobante) son guía: **los definitivos los calcula el API**.
9. En plantillas `html`, un texto en atributo va como `attr=${valor}` (la base le pone comillas). Nada de `innerHTML` con datos.
10. Hecho = `deno task build`, `deno task check` y `deno task test:all` en verde, y probado en el navegador contra el API.

## Comandos

```bash
deno install                 # dependencias
deno task build              # íconos + SCSS + dist/cdn (si `icons` se cuelga: deno task build:scss && deno run -A src/utils/build.ts)
deno task serve              # http://127.0.0.1:8422/   (usa el API local: `deno task dev` en api-cocontable → :8421)
deno task check              # tipos (src/js, view, tests, scripts)
deno task pin                # inventario del pin del kit (un solo SHA de 40 hex)
deno task docs:kit           # refresca la copia de la documentación del kit (agents/specs/iswc/kit/)
deno task fichas             # .md, .json y galería de los componentes de scripts/gen/fichas.json
deno task test:all           # gate
deno task test:vendor        # detector: el front no vendoriza controllers de DER (tambien en el gate)
```

## Eventos de ventana

| Evento | Quién lo emite | Para qué |
|---|---|---|
| `coco:sesion` | `core/api.ts` | cambió la sesión o la empresa activa: las vistas recargan |
| `coco:abrir` `{ id }` | una vista | pide al shell abrir un módulo de `menu.ts` |
| `coco:acceso` | una vista | pide al shell el diálogo de inicio de sesión |

## Publicación

Push a `main` → GitHub Pages sirve la raíz (`https://jeff-aporta.github.io/front-cocontable/`). `dist/cdn/` va en el commit.

## Estructura del estudio

Este repo sigue el estándar del estudio: `docs/` con índice y visor, `agents/` con `specs/`,
`runbooks/` y `scripts/`, y este `AGENTS.md` como índice exhaustivo (cero huérfanos). El estándar
vive en `dsh-homogenize/agents/specs/estandar-homogenizacion.md` y se comprueba con
`node dsh-homogenize/tools/inventario-homogenizacion.mjs --repo <repo> --verificar`.

- Documentación del repo: [`docs/README.md`](docs/README.md) (índice) · visor: [`docs/index.html`](docs/index.html).
- Cada vista es autocontenida: `view/<vista>/index.html` (la vista sola, para QA), `README.md` (alcance) y `components/`.

## Pendiente conocido

Lo que falta frente al estándar iswc-foundation está en `D:/VPS/projs/cocontable/HANDOFF.md`
(bloque «Estado del front»): specs WHAT propias y pruebas e2e. Las vistas ya tienen su
`index.html` y su `README.md` (página aislada de QA); falta el `demo/` por vista.


## Resumen de entrada (fusionado de CLAUDE.md)

Estándar: skill `iswc-foundation`.
- Sin barra superior: todo en el panel izquierdo de `<coco-app>`. Paleta Delfín y tema claro por defecto.
- Pantalla nueva = una línea en `src/js/core/menu.ts`; catálogo o campo nuevo = `src/js/core/catalogos.ts`.
- Componente = 4 archivos + `kit-tags.ts` + `all.ts` + `scripts/gen/fichas.json` (`deno task fichas`).
- Las vistas usan `api` de `core/api.ts`; los valores definitivos los calcula el API.
- Hecho = build, check y gate en verde, y probado en el navegador. Push a `main` publica.
