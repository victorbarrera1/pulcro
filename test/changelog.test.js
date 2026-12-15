import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generarChangelog } from '../src/changelog.js';

const commits = [
  { hash: 'aaaaaaa1', mensaje: 'feat(login): agrega el inicio con Google' },
  { hash: 'bbbbbbb2', mensaje: 'fix: corrige el redondeo del IVA' },
  { hash: 'ccccccc3', mensaje: 'docs: explica la instalación' },
  { hash: 'ddddddd4', mensaje: 'feat(api)!: quita la versión 1\n\nBREAKING CHANGE: usa /v2' },
  { hash: 'eeeeeee5', mensaje: "Merge branch 'feature/x' into develop" },
];

test('agrupa por tipo con títulos en español', () => {
  const texto = generarChangelog(commits, { titulo: '0.2.0' });
  assert.equal(texto, [
    '## 0.2.0',
    '',
    '### ⚠ Cambios incompatibles',
    '',
    '- **api:** quita la versión 1 (ddddddd): usa /v2',
    '',
    '### Novedades',
    '',
    '- **login:** agrega el inicio con Google (aaaaaaa)',
    '- **api:** quita la versión 1 (ddddddd)',
    '',
    '### Correcciones',
    '',
    '- corrige el redondeo del IVA (bbbbbbb)',
    '',
  ].join('\n'));
});

test('con todo incluye documentación y mantenimiento', () => {
  assert.match(generarChangelog(commits, { todo: true }), /### Documentación\n\n- explica la instalación/);
});

test('devuelve texto vacío si no hay nada que anotar', () => {
  assert.equal(generarChangelog([{ hash: 'a', mensaje: 'docs: x' }]), '');
});
