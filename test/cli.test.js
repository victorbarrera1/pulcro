import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ejecutar } from '../src/cli.js';
import { salidaFalsa } from './ayudantes.js';

const BIN = fileURLToPath(new URL('../bin/pulcro.js', import.meta.url));
const carpetaVacia = () => mkdtempSync(join(tmpdir(), 'pulcro-cli-'));

test('un mensaje correcto sale con código 0', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia() });
  assert.equal(ejecutar(['-m', 'feat: agrega el login'], salida), 0);
  assert.match(salida.texto(), /✔ feat: agrega el login/);
});

test('un error sale con código 1 y muestra la propuesta', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia() });
  assert.equal(ejecutar(['-m', 'feat: agregado el login.'], salida), 1);
  assert.match(salida.texto(), /Propuesta: feat: agrega el login/);
  assert.match(salida.texto(), /2 errores, 0 advertencias en 1 commit/);
});

test('las advertencias solo fallan con --estricto', () => {
  const carpeta = carpetaVacia();
  assert.equal(ejecutar(['-m', 'fix: corrige la configuracion'], salidaFalsa({ carpeta })), 0);
  assert.equal(ejecutar(['--estricto', '-m', 'fix: corrige la configuracion'], salidaFalsa({ carpeta })), 1);
});

test('lee el mensaje desde un archivo y explica cómo reintentar en el hook', () => {
  const carpeta = carpetaVacia();
  const archivo = join(carpeta, 'COMMIT_EDITMSG');
  writeFileSync(archivo, 'agrega el login\n# comentario de git\n');
  const salida = salidaFalsa({ carpeta });
  assert.equal(ejecutar([archivo], salida), 1);
  assert.match(salida.stderr.join('\n'), /git commit -e -F \.git\/COMMIT_EDITMSG/);
});

test('lee el mensaje desde la entrada estándar', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia(), entrada: 'docs: corrige un enlace\n' });
  assert.equal(ejecutar([], salida), 0);
});

test('formato json', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia() });
  ejecutar(['-f', 'json', '-m', 'fix: corrige x.'], salida);
  const [resultado] = JSON.parse(salida.texto());
  assert.equal(resultado.errores, 1);
  assert.equal(resultado.problemas[0].regla, 'descripcion-punto-final');
  assert.equal(resultado.sugerencia, 'fix: corrige x');
});

test('formato github escribe anotaciones', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia() });
  ejecutar(['-f', 'github', '-m', 'fix: corrige x.'], salida);
  assert.match(salida.texto(), /^::error title=pulcro  descripcion-punto-final::fix: corrige x\.%0A/m);
});

test('usa la configuración de la carpeta', () => {
  const carpeta = carpetaVacia();
  writeFileSync(join(carpeta, '.pulcro.json'), JSON.stringify({ modoVerbal: 'infinitivo' }));
  assert.equal(ejecutar(['-m', 'fix: corregir x'], salidaFalsa({ carpeta })), 0);
  assert.equal(ejecutar(['-m', 'fix: corrige x'], salidaFalsa({ carpeta })), 1);
});

test('errores de uso y de configuración salen con código 2', () => {
  const carpeta = carpetaVacia();
  const salida = salidaFalsa({ carpeta });
  assert.equal(ejecutar(['--inventada'], salida), 2);
  assert.match(salida.stderr[0], /Usa --ayuda/);
  writeFileSync(join(carpeta, '.pulcro.json'), JSON.stringify({ reglas: { inventada: 'error' } }));
  assert.equal(ejecutar(['-m', 'fix: corrige x'], salidaFalsa({ carpeta })), 2);
  assert.equal(ejecutar(['rango'], salidaFalsa({ carpeta: carpetaVacia() })), 2);
  assert.equal(ejecutar(['-f', 'xml', '-m', 'fix: corrige x'], salidaFalsa({ carpeta: carpetaVacia() })), 2);
});

test('ayuda, versión y lista de reglas', () => {
  const salida = salidaFalsa({ carpeta: carpetaVacia() });
  assert.equal(ejecutar(['--ayuda'], salida), 0);
  assert.match(salida.texto(), /Uso:/);
  const version = salidaFalsa({ carpeta: carpetaVacia() });
  ejecutar(['--version'], version);
  assert.match(version.texto(), /^\d+\.\d+\.\d+$/);
  const reglas = salidaFalsa({ carpeta: carpetaVacia() });
  ejecutar(['reglas'], reglas);
  assert.match(reglas.texto(), /^modo-verbal\s+error/m);
});

test('el ejecutable funciona de punta a punta', () => {
  const resultado = spawnSync(process.execPath, [BIN], { input: 'feat: agregué el login\n', encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', GITHUB_ACTIONS: '' } });
  assert.equal(resultado.status, 1);
  assert.match(resultado.stdout, /Propuesta: feat: agrega el login/);
});
