import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { cargarConfiguracion, normalizar, PREDETERMINADA } from '../src/configuracion.js';

const carpetaTemporal = () => mkdtempSync(join(tmpdir(), 'pulcro-config-'));

test('sin archivo usa la configuración predeterminada', () => {
  const { config, ruta } = cargarConfiguracion(carpetaTemporal());
  assert.equal(ruta, null);
  assert.deepEqual(config.tipos, PREDETERMINADA.tipos);
  assert.equal(config.modoVerbal, 'presente');
});

test('lee .pulcro.json', () => {
  const carpeta = carpetaTemporal();
  writeFileSync(join(carpeta, '.pulcro.json'), JSON.stringify({ ambitos: ['api'], modoVerbal: 'infinitivo' }));
  const { config } = cargarConfiguracion(carpeta);
  assert.deepEqual(config.ambitos, ['api']);
  assert.equal(config.modoVerbal, 'infinitivo');
});

test('lee la clave "pulcro" de package.json', () => {
  const carpeta = carpetaTemporal();
  writeFileSync(join(carpeta, 'package.json'), JSON.stringify({ name: 'x', pulcro: { largoEncabezado: 50 } }));
  assert.equal(cargarConfiguracion(carpeta).config.largoEncabezado, 50);
});

test('avisa en español cuando el JSON está roto o falta el archivo', () => {
  const carpeta = carpetaTemporal();
  writeFileSync(join(carpeta, '.pulcro.json'), '{ roto');
  assert.throws(() => cargarConfiguracion(carpeta), /No pude leer/);
  assert.throws(() => cargarConfiguracion(carpeta, 'otra.json'), /No encontré/);
});

test('valida cada opción', () => {
  assert.throws(() => normalizar({ tipos: 'feat' }), /"tipos" debe ser una lista/);
  assert.throws(() => normalizar({ tipos: [] }), /no puede quedar vacía/);
  assert.throws(() => normalizar({ largoEncabezado: 5 }), /mayor o igual a 10/);
  assert.throws(() => normalizar({ modoVerbal: 'pasado' }), /"modoVerbal"/);
  assert.throws(() => normalizar({ reglas: { tildes: 'fuerte' } }), /"error", "advertencia" o "apagada"/);
  assert.throws(() => normalizar({ ignorar: ['('] }), /no es válido/);
});
