import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ejecutar } from '../src/cli.js';
import { commitsDelRango, desinstalarHook, instalarHook, MARCA_HOOK, rutaHook } from '../src/git.js';
import { commit, git, repositorioTemporal, salidaFalsa } from './ayudantes.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));

test('lee los commits de un rango, del más antiguo al más nuevo', () => {
  const carpeta = repositorioTemporal();
  commit(carpeta, 'feat: agrega x\n\ncon cuerpo');
  commit(carpeta, 'fix: corrige y');
  const commits = commitsDelRango('HEAD~2..HEAD', carpeta);
  assert.deepEqual(commits.map((c) => c.mensaje), ['feat: agrega x\n\ncon cuerpo', 'fix: corrige y']);
  assert.equal(commits[0].hash.length, 40);
});

test('pulcro rango revisa cada commit y omite los merges', () => {
  const carpeta = repositorioTemporal();
  git(carpeta, 'checkout', '-q', '-b', 'feature/x');
  commit(carpeta, 'feat: agregado x');
  git(carpeta, 'checkout', '-q', 'main');
  git(carpeta, 'merge', '-q', '--no-ff', '--no-edit', 'feature/x');
  const salida = salidaFalsa({ carpeta });
  assert.equal(ejecutar(['rango', 'HEAD~1..HEAD', '-f', 'texto'], salida), 1);
  assert.match(salida.texto(), /feat: agregado x/);
  assert.doesNotMatch(salida.texto(), /Merge branch/);
});

test('un rango inválido es un error de uso', () => {
  const carpeta = repositorioTemporal();
  const salida = salidaFalsa({ carpeta });
  assert.equal(ejecutar(['rango', 'noexiste..HEAD'], salida), 2);
  assert.match(salida.stderr[0], /git log falló/);
});

test('instala y desinstala el hook commit-msg', () => {
  const carpeta = repositorioTemporal();
  const ruta = instalarHook(carpeta);
  assert.equal(ruta, rutaHook(carpeta));
  assert.match(readFileSync(ruta, 'utf8'), new RegExp(MARCA_HOOK));
  instalarHook(carpeta);
  assert.equal(desinstalarHook(carpeta), true);
  assert.equal(existsSync(ruta), false);
  assert.equal(desinstalarHook(carpeta), false);
});

test('no pisa un hook ajeno salvo con --forzar', () => {
  const carpeta = repositorioTemporal();
  const ruta = rutaHook(carpeta);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, '#!/bin/sh\necho mío\n');
  assert.throws(() => instalarHook(carpeta), /--forzar/);
  assert.throws(() => desinstalarHook(carpeta), /no lo toco/);
  assert.equal(ejecutar(['instalar', '--forzar'], salidaFalsa({ carpeta })), 0);
  assert.match(readFileSync(ruta, 'utf8'), new RegExp(MARCA_HOOK));
});

test('respeta core.hooksPath', () => {
  const carpeta = repositorioTemporal();
  git(carpeta, 'config', 'core.hooksPath', '.githooks');
  assert.equal(instalarHook(carpeta), join(carpeta, '.githooks', 'commit-msg'));
});

test('el hook instalado rechaza un commit mal escrito y acepta uno bueno', { skip: process.platform === 'win32' }, () => {
  const carpeta = repositorioTemporal();
  instalarHook(carpeta);
  // El hook busca ./node_modules/.bin/pulcro; lo apuntamos a esta copia del proyecto.
  mkdirSync(join(carpeta, 'node_modules', '.bin'), { recursive: true });
  writeFileSync(join(carpeta, 'node_modules', '.bin', 'pulcro'), `#!/bin/sh\nexec "${process.execPath}" "${join(RAIZ, 'bin', 'pulcro.js')}" "$@"\n`, { mode: 0o755 });
  writeFileSync(join(carpeta, '.gitignore'), 'node_modules\n');
  writeFileSync(join(carpeta, 'nuevo.txt'), 'x');
  git(carpeta, 'add', '.');
  const entorno = { ...process.env, PATH: dirname(process.execPath) + ':/usr/bin:/bin', NO_COLOR: '1' };
  const malo = () => execFileSync('git', ['commit', '-q', '-m', 'feat: agregado el archivo'], { cwd: carpeta, env: entorno, stdio: 'pipe' });
  assert.throws(malo, /modo-verbal/);
  execFileSync('git', ['commit', '-q', '-m', 'feat: agrega el archivo'], { cwd: carpeta, env: entorno, stdio: 'pipe' });
  assert.equal(git(carpeta, 'log', '-1', '--format=%s').trim(), 'feat: agrega el archivo');
});

test('changelog desde git', () => {
  const carpeta = repositorioTemporal();
  commit(carpeta, 'feat(api): agrega el endpoint de RUT');
  const salida = salidaFalsa({ carpeta });
  assert.equal(ejecutar(['changelog', 'HEAD~1..HEAD', '--titulo', '0.1.0'], salida), 0);
  assert.match(salida.texto(), /## 0\.1\.0\n\n### Novedades\n\n- \*\*api:\*\* agrega el endpoint de RUT/);
});
