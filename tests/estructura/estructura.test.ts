// @contexto AGENTS.md · agents/specs/foundation/10-plataforma.md
// estructura.test.ts — los assets de la app (arte, marca e iconos) viven en `src/assets/`, nunca en la raíz,
// y lo publicado lo dice (el icono de la pestaña y la base de los iconos que declara el arranque).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { definirPruebas } from '@iswc/pruebas';

const RAIZ = Deno.cwd();
const leer = (rel: string) => readFileSync(join(RAIZ, rel), 'utf8');

export default definirPruebas([
  {
    nombre: 'estructura W-PLAT-17 los assets de la app están en src/assets/ (no hay assets/ en la raíz)',
    categoria: 'what',
    correr({ expect }) {
      expect('no hay assets/ en la raíz', !existsSync(join(RAIZ, 'assets')));
      expect('la carpeta de assets está en src/assets/', existsSync(join(RAIZ, 'src', 'assets')));
      expect('con el arte, la marca y los iconos', ['arte', 'brand', 'iconify'].every((c) => existsSync(join(RAIZ, 'src', 'assets', c))));
    },
  },
  {
    nombre: 'estructura W-PLAT-17 el HTML y el arranque apuntan a los assets de src/assets/',
    categoria: 'what',
    correr({ expect }) {
      expect('el icono de la pestaña sale de src/assets/', leer('index.html').includes('./src/assets/brand/isotipo.svg'));
      expect('el arranque declara la base de los iconos de la app', leer(join('dist', 'cdn', 'boot.js')).includes('src/assets/iconify/'));
    },
  },
]);
