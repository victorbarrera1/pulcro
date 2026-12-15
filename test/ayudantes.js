// Utilidades compartidas por las pruebas.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function salidaFalsa({ carpeta, entrada = null } = {}) {
  const salida = { stdout: [], stderr: [] };
  return Object.assign(salida, {
    carpeta,
    out: (texto) => salida.stdout.push(texto),
    err: (texto) => salida.stderr.push(texto),
    esTerminal: false,
    entradaEsTerminal: entrada === null,
    leerEntrada: () => entrada ?? '',
    texto: () => salida.stdout.join('\n'),
  });
}

export function git(carpeta, ...args) {
  return execFileSync('git', args, { cwd: carpeta, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

/** Crea un repositorio temporal con un commit inicial. */
export function repositorioTemporal() {
  const carpeta = mkdtempSync(join(tmpdir(), 'pulcro-git-'));
  git(carpeta, 'init', '-q', '-b', 'main');
  git(carpeta, 'config', 'user.name', 'Prueba');
  git(carpeta, 'config', 'user.email', 'prueba@example.com');
  git(carpeta, 'config', 'commit.gpgsign', 'false');
  commit(carpeta, 'chore: inicia el proyecto');
  return carpeta;
}

let contador = 0;
export function commit(carpeta, mensaje) {
  contador += 1;
  writeFileSync(join(carpeta, `archivo-${contador}.txt`), String(contador));
  git(carpeta, 'add', '.');
  git(carpeta, 'commit', '-q', '--no-verify', '-m', mensaje);
}
