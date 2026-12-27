# e2e — pruebas en navegador

Pruebas que abren la app en un navegador real (Stagehand + Playwright) contra el servidor estático
propio del e2e (`http://127.0.0.1:8851`, lo levanta `scripts/gate/e2e/servidor.ts`).

- `deno task test:e2e` corre los `*.test.ts` de esta carpeta (uno por archivo, en su proceso).
- `E2E_HEADLESS=false` deja el navegador visible; `E2E_BROWSER_PATH` (o `CHROME_PATH`) fija el
  ejecutable (si no, se usa Edge y, si no hay, Chrome del sistema).
- `tiras/` guarda las tiras PNG que dejan las pruebas (versionables, nombres descriptivos).

## 00.reposo.test.ts — la app en reposo

Abre `index.html` sin sesión (empresa `demo`, solo lectura) y afirma que la app arranca
(`data-app-ready`), que el shell `<coco-app>` está, que no hay errores de consola y que el pie
muestra el estado de invitado; además abre el diálogo de acceso. Deja dos tiras:
`00-shell.png` y `01-acceso.png`.

El runner levanta el API local (`http://127.0.0.1:8421`) con datos temporales, desde `../api-cocontable` o
`COCO_API_DIR` (`scripts/gate/e2e/api-local.ts`). Sin él la corrida sale en rojo: nada se salta.
