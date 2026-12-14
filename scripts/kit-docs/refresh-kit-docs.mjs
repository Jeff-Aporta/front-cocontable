// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
// refresh-kit-docs.mjs — refresca las COPIAS DE DOCUMENTACIÓN del kit (`agents/specs/iswc/kit/`), fijadas al pin.
//
//   deno task docs:kit          # baja los .md del kit al SHA del pin y los deja en agents/specs/iswc/kit/
//
// El kit ya se consume por CDN (importes en `deno.json`); aquí NO se vendoriza código, solo documentación: el
// `.md` del kit es la referencia de la app y se lee sin red. Siempre desde el CDN fijado a SHA, nunca desde un
// checkout local del kit (proyectos herméticos): para cambiar el kit, se publica y se sube el pin.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';

const ROOT = join(import.meta.dirname, '..', '..');
const REPO = 'Jeff-Aporta/is-webcomponents';
const pin = readFileSync(join(ROOT, 'src', 'js', 'iswc.ts'), 'utf8').match(/@([0-9a-f]{40})\//)?.[1];
if (!pin) {
  console.error('kit-docs: src/js/iswc.ts no declara un pin de 40 hex');
  process.exit(2);
}

/** Los .md del kit que la app copia (los lee sin red). */
const SKILL_KIT = ['SKILL.md', 'catalog.md', 'reference.md', 'PROMPT.md', 'tools/build.md', 'tools/local.md', 'tools/migrate.md', 'tools/runtime.md'];
/**
 * Normaliza el frontmatter de la copia: `description: >-` (bloque plegado) pasa a una línea entre comillas.
 * El índice maestro (AGENTS.md) lee la description en una línea: plegada salía como «— >-».
 */
const normalizar = (md) => md.replace(/^description:[ \t]*>-[ \t]*\r?\n((?:[ \t]+[^\n]*\r?\n)+)/m, (_m, bloque) => {
  const linea = bloque.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `description: "${linea}"\n`;
});
/** Una línea de para qué sirve cada copia: la usa el índice maestro (AGENTS.md). */
const DESCRIPCION = {
  'SKILL.md': 'La skill general del kit iswc-base: cómo se construye una app con web components y qué reglas son obligatorias.',
  'catalog.md': 'Índice de TODOS los componentes iswc-* del kit: qué existe antes de crear uno nuevo.',
  'reference.md': 'Mapa intención → componente del kit: qué tag usar para cada necesidad.',
  'PROMPT.md': 'Prompt de sistema para los agentes que trabajan con ISWC: las reglas del stack.',
  'tools/build.md': 'Cómo se funda una app ISWC nueva o se extiende una existente: el comando `/iswc-base:build`.',
  'tools/local.md': 'Cómo se traen copias locales del kit (JS + CSS) para iterar sin publicar el kit.',
  'tools/migrate.md': 'Cómo se migra un frontend con framework (React, MUI, Svelte…) a vanilla + iswc-*.',
  'tools/runtime.md': 'Herramientas del kit que no son tags iswc-*: APIs, esquemas y pruebas.',
};
/** Si la copia no trae frontmatter, se le pone: `title` (su H1) y `description` (una línea). */
const conFrontmatter = (md, rel) => {
  const desc = DESCRIPCION[rel];
  if (!desc) return md;
  // La descripción la pone el perfil (una línea que el índice maestro lee): la del kit se sustituye.
  const conBloque = /^(?:<!--[^\n]*-->\s*)*---\r?\n/.test(md);
  if (!conBloque) {
    const titulo = md.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? rel;
    return `---\ntitle: ${JSON.stringify(titulo)}\ndescription: ${JSON.stringify(desc)}\n---\n\n${md}`;
  }
  if (/^description:[ \t]*/m.test(md)) return md.replace(/^description:[ \t]*.*(?:\r?\n[ \t]+[^\n]*)*$/m, `description: ${JSON.stringify(desc)}`);
  // Sin `description` en su frontmatter: se inserta después de la primera clave.
  return md.replace(/^(---\r?\n[^\r\n]*)/m, `$1\ndescription: ${JSON.stringify(desc)}`);
};
const fijar = (md, rel) => md
  .replaceAll('Jeff-Aporta/is-webcomponents', REPO)
  .replace(new RegExp(`(github\\.com/${REPO}/(?:blob|tree))/main/`, 'g'), `$1/${pin}/`)
  .replace(new RegExp(`(raw\\.githubusercontent\\.com/${REPO})/main/`, 'g'), `$1/${pin}/`)
  .replace(/\]\(\.\.\/((?!catalog\.md|reference\.md|SKILL\.md|PROMPT\.md)[a-z0-9-]+\/[^)]*)\)/g, `](https://raw.githubusercontent.com/${REPO}/${pin}/agents/skills/iswc-base/$1)`)
  // Enlaces del propio kit en formato wiki (`[[ruta|texto]]`): la ruta es del repo del kit.
  .replace(/\[\[transversales\/iswc-full\/base\/is-webcomponents\/([^|\]]+)\|([^\]]+)\]\]/g, (_m, ruta, texto) => `[${texto}](https://raw.githubusercontent.com/${REPO}/${pin}/${ruta})`)
  // Los de ruta relativa al documento (`[[slug|../otra/guia.md]]`): se resuelven contra su carpeta en el kit.
  .replace(/\[\[([^|\]]+)\|([^\]]*\/[^\]]*\.[a-z]+)\]\]/g, (_m, _slug, rel2) => {
    const base = `agents/skills/iswc-base/${dirname(rel)}`.replace(/\/\.$/, '');
    const ruta = `${base}/${rel2}`.split('/').reduce((acc, parte) => {
      if (parte === '..') return acc.slice(0, -1);
      if (parte === '.') return acc;
      return [...acc, parte];
    }, []).join('/');
    return `[${rel2}](https://raw.githubusercontent.com/${REPO}/${pin}/${ruta})`;
  });

for (const rel of SKILL_KIT) {
  let texto;
  const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${pin}/agents/skills/iswc-base/${rel}`);
  if (!r.ok) {
    console.warn(`[kit-docs] sin agents/skills/iswc-base/${rel} en ${pin.slice(0, 12)} (${r.status})`);
    continue;
  }
  texto = await r.text();
  const destino = join(ROOT, 'agents', 'specs', 'iswc', 'kit', rel);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, `<!-- Copia de agents/skills/iswc-base/${rel} del kit ${REPO}@${pin}. No editar: se refresca con \`deno task docs:kit\`. -->\n${normalizar(conFrontmatter(fijar(texto, rel), rel))}`);
}

console.log(`[kit-docs] ${SKILL_KIT.length} documentos <- is-webcomponents@${pin.slice(0, 12)}`);
