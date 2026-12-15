import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analizar, limpiarMensaje } from '../src/analizar.js';

test('quita comentarios de git y lo que va bajo las tijeras', () => {
  const texto = [
    'feat: agrega x',
    '',
    'cuerpo',
    '# Please enter the commit message',
    '# ------------------------ >8 ------------------------',
    'diff --git a/x b/x',
  ].join('\n');
  assert.equal(limpiarMensaje(texto), 'feat: agrega x\n\ncuerpo');
});

test('normaliza saltos de línea de Windows y espacios al final', () => {
  assert.equal(limpiarMensaje('fix: corrige x  \r\n\r\n'), 'fix: corrige x');
});

test('separa tipo, ámbito con tilde y descripción', () => {
  const m = analizar('feat(configuración): agrega la opción de idioma');
  assert.equal(m.valido, true);
  assert.equal(m.tipo, 'feat');
  assert.equal(m.ambito, 'configuración');
  assert.equal(m.descripcion, 'agrega la opción de idioma');
  assert.equal(m.rompe, false);
});

test('sin ámbito, el ámbito es null', () => {
  assert.equal(analizar('docs: corrige un enlace').ambito, null);
});

test('detecta cambios incompatibles con ! o con el pie', () => {
  assert.equal(analizar('feat(api)!: quita la versión 1').rompe, true);
  const conPie = analizar('feat: quita la versión 1\n\nBREAKING CHANGE: ya no existe /v1');
  assert.equal(conPie.rompe, true);
  assert.deepEqual(conPie.pies, [{ clave: 'BREAKING CHANGE', valor: 'ya no existe /v1' }]);
});

test('separa el cuerpo de los pies', () => {
  const m = analizar('fix: corrige x\n\nExplicación larga.\n\nRefs: #12\nRevisado-por: Ana');
  assert.equal(m.cuerpo, 'Explicación larga.');
  assert.deepEqual(m.pies.map((p) => p.clave), ['Refs', 'Revisado-por']);
});

test('marca como inválido un encabezado sin tipo', () => {
  assert.equal(analizar('agrega el login').valido, false);
});
