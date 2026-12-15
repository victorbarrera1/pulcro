import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clasificar, conjugar, formaRecomendada } from '../src/verbos.js';

test('conjuga verbos regulares con sus cambios de ortografía', () => {
  assert.deepEqual(conjugar('actualizar'), {
    infinitivo: 'actualizar',
    presente: 'actualiza',
    presente1: 'actualizo',
    participio: 'actualizado',
    gerundio: 'actualizando',
    preterito1: 'actualicé',
    preterito3: 'actualizó',
  });
  assert.equal(conjugar('agregar').preterito1, 'agregué');
  assert.equal(conjugar('publicar').preterito1, 'publiqué');
  assert.equal(conjugar('añadir').participio, 'añadido');
});

test('usa las formas irregulares', () => {
  assert.equal(conjugar('corregir').presente, 'corrige');
  assert.equal(conjugar('hacer').participio, 'hecho');
  assert.equal(conjugar('resolver').presente, 'resuelve');
  assert.equal(conjugar('mostrar').presente, 'muestra');
});

test('clasifica cada forma', () => {
  const casos = {
    agrega: 'presente',
    agregar: 'infinitivo',
    agregado: 'participio',
    agregada: 'participio',
    agregados: 'participio',
    agregando: 'gerundio',
    agregué: 'preterito',
    agregó: 'preterito',
    corregí: 'preterito',
    hecho: 'participio',
    cambio: 'presente1',
    actualización: 'sustantivo',
  };
  for (const [palabra, forma] of Object.entries(casos)) {
    assert.equal(clasificar(palabra)?.forma, forma, palabra);
  }
});

test('reconoce palabras sin tilde y con mayúscula', () => {
  assert.equal(clasificar('agregue').forma, 'preterito');
  assert.equal(clasificar('actualizacion').forma, 'sustantivo');
  assert.equal(clasificar('Corregido').infinitivo, 'corregir');
  assert.equal(clasificar('anade').infinitivo, 'añadir');
});

test('distingue "cambio" (presente) de "cambió" (pasado)', () => {
  assert.equal(clasificar('cambio').forma, 'presente1');
  assert.equal(clasificar('cambió').forma, 'preterito');
});

test('no clasifica palabras que no conoce', () => {
  assert.equal(clasificar('login'), null);
  assert.equal(clasificar('README'), null);
  assert.equal(clasificar(''), null);
});

test('recomienda presente o infinitivo según el modo', () => {
  assert.equal(formaRecomendada('corregir', 'presente'), 'corrige');
  assert.equal(formaRecomendada('corregir', 'infinitivo'), 'corregir');
});
