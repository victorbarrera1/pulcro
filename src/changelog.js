// Arma un CHANGELOG en español a partir de los commits.
import { analizar, limpiarMensaje } from './analizar.js';

export const SECCIONES = [
  ['feat', 'Novedades'],
  ['fix', 'Correcciones'],
  ['perf', 'Rendimiento'],
  ['revert', 'Reversiones'],
  ['docs', 'Documentación'],
  ['refactor', 'Refactorización'],
  ['test', 'Pruebas'],
  ['style', 'Estilo'],
  ['build', 'Compilación y dependencias'],
  ['ci', 'Integración continua'],
  ['chore', 'Mantenimiento'],
];

const VISIBLES = new Set(['feat', 'fix', 'perf', 'revert']);

/**
 * commits: [{ hash, mensaje }]. Con `todo` incluye también docs, test, chore, etc.
 * Devuelve el Markdown, o un texto vacío si no hay nada que mostrar.
 */
export function generarChangelog(commits, { titulo = null, todo = false } = {}) {
  const grupos = new Map();
  const incompatibles = [];
  for (const { hash, mensaje } of commits) {
    const analizado = analizar(limpiarMensaje(mensaje));
    if (!analizado.valido) continue;
    const tipo = analizado.tipo.toLowerCase();
    const ambito = analizado.ambito ? `**${analizado.ambito}:** ` : '';
    const linea = `- ${ambito}${analizado.descripcion}${hash ? ` (${hash.slice(0, 7)})` : ''}`;
    if (analizado.rompe) {
      const pie = analizado.pies.find((p) => /BREAKING|INCOMPATIBLE/.test(p.clave));
      incompatibles.push(pie ? `${linea}: ${pie.valor.split('\n')[0]}` : linea);
    }
    if (!todo && !VISIBLES.has(tipo)) continue;
    if (!grupos.has(tipo)) grupos.set(tipo, []);
    grupos.get(tipo).push(linea);
  }
  const partes = [];
  if (titulo) partes.push(`## ${titulo}`);
  if (incompatibles.length) partes.push(`### ⚠ Cambios incompatibles\n\n${incompatibles.join('\n')}`);
  for (const [tipo, nombre] of SECCIONES) {
    if (grupos.has(tipo)) partes.push(`### ${nombre}\n\n${grupos.get(tipo).join('\n')}`);
  }
  if (partes.length === (titulo ? 1 : 0)) return '';
  return `${partes.join('\n\n')}\n`;
}
