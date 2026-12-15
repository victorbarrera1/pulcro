// Lee commits de un rango.
import { execFileSync } from 'node:child_process';

const SEPARADOR_CAMPO = '\u001f';
const SEPARADOR_COMMIT = '\u001e';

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
