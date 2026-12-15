// Lee commits de un rango y administra el hook commit-msg.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

const SEPARADOR_CAMPO = '\u001f';
const SEPARADOR_COMMIT = '\u001e';
export const MARCA_HOOK = '# instalado por pulcro';

export class ErrorGit extends Error {}

function git(args, carpeta) {
  try {
    return execFileSync('git', args, { cwd: carpeta, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    const detalle = error.stderr?.toString().trim() || error.message;
    throw new ErrorGit(`git ${args[0]} falló: ${detalle}`);
  }
}

/**
 * Commits de un rango como "origin/develop..HEAD", del más antiguo al más nuevo.
 * Devuelve [{ hash, padres, mensaje }].
 */
export function commitsDelRango(rango, carpeta = process.cwd()) {
  const formato = `%H${SEPARADOR_CAMPO}%P${SEPARADOR_CAMPO}%B${SEPARADOR_COMMIT}`;
  const salida = git(['log', '--reverse', `--format=${formato}`, rango, '--'], carpeta);
  return salida
    .split(SEPARADOR_COMMIT)
    .map((bloque) => bloque.replace(/^\n/, ''))
    .filter((bloque) => bloque.trim() !== '')
    .map((bloque) => {
      const [hash, padres, mensaje] = bloque.split(SEPARADOR_CAMPO);
      return { hash, padres: padres.split(' ').filter(Boolean), mensaje: mensaje.trimEnd() };
    });
}

/** Ruta del hook commit-msg, respetando core.hooksPath. */
export function rutaHook(carpeta = process.cwd()) {
  const ruta = git(['rev-parse', '--git-path', 'hooks/commit-msg'], carpeta).trim();
  return isAbsolute(ruta) ? ruta : join(carpeta, ruta);
}

const CONTENIDO_HOOK = `#!/bin/sh
${MARCA_HOOK}
if command -v pulcro >/dev/null 2>&1; then
  exec pulcro "$1"
elif [ -x ./node_modules/.bin/pulcro ]; then
  exec ./node_modules/.bin/pulcro "$1"
else
  exec npx --yes pulcro "$1"
fi
`;

/** Instala el hook. No pisa un hook ajeno salvo con forzar. Devuelve la ruta. */
export function instalarHook(carpeta = process.cwd(), { forzar = false } = {}) {
  const ruta = rutaHook(carpeta);
  if (existsSync(ruta) && !readFileSync(ruta, 'utf8').includes(MARCA_HOOK) && !forzar) {
    throw new ErrorGit(`Ya existe un hook commit-msg en ${ruta} que no es de pulcro. Usa --forzar para reemplazarlo.`);
  }
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, CONTENIDO_HOOK);
  chmodSync(ruta, 0o755);
  return ruta;
}

/** Quita el hook solo si lo instaló pulcro. Devuelve true si lo quitó. */
export function desinstalarHook(carpeta = process.cwd()) {
  const ruta = rutaHook(carpeta);
  if (!existsSync(ruta)) return false;
  if (!readFileSync(ruta, 'utf8').includes(MARCA_HOOK)) {
    throw new ErrorGit(`El hook ${ruta} no lo instaló pulcro, así que no lo toco.`);
  }
  unlinkSync(ruta);
  return true;
}
