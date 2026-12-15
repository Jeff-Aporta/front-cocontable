# front-cocontable

Interfaz de **CoContable**: contabilidad, facturación, inventario y cartera para Colombia.
Web components vanilla sobre [iswc-base](https://github.com/Jeff-Aporta/is-webcomponents), sin framework. El API es `api-cocontable` (Cloudflare Workers con los datos en SQLite propio).

**En vivo:** <https://jeff-aporta.github.io/front-cocontable/> — sin cuenta se recorre la empresa de muestra «Cocos del Caribe» en solo lectura.

```bash
deno install && deno task build && deno task serve   # http://127.0.0.1:8422/
```

- Trabajar en el repo (personas y agentes): [AGENTS.md](AGENTS.md)
- Documentación del repo: [`docs/`](docs/README.md) (índice) · visor: [`docs/index.html`](docs/index.html)
- Galería de componentes: [`view/demo/`](view/demo/)
- Plugin del ecosistema: el build publica el manifiesto [`dist/cdn/plugin.json`](dist/cdn/plugin.json) (contrato `iswc-plugin/v1`: tags, vistas, layout, rutas y datos) — [spec 80](agents/specs/foundation/80-plugin.md)
