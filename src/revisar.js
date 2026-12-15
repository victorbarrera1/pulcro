// Revisa un mensaje de commit completo y junta los problemas de todas las reglas.
import { analizar, limpiarMensaje } from './analizar.js';
import { ErrorConfiguracion, normalizar } from './configuracion.js';
import { IDS_REGLAS, REGLAS } from './reglas.js';

const IGNORADOS = [
  /^Merge (branch|pull request|remote-tracking branch|tag|commit) /,
  /^Merge [0-9a-f]{7,40} into /,
  /^Revert "/,
  /^(fixup|squash|amend)! /,
];

/** Lanza un error si la configuración nombra una regla que no existe. */
export function validarReglas(config) {
  for (const regla of Object.keys(config.reglas)) {
    if (!IDS_REGLAS.includes(regla)) {
      throw new ErrorConfiguracion(`La regla "${regla}" no existe. Las reglas son: ${IDS_REGLAS.join(', ')}.`);
    }
  }
}

/**
 * Revisa un mensaje. `config` puede venir sin normalizar.
 * Devuelve { mensaje, encabezado, ignorado, problemas, errores, advertencias }.
 */
export function revisar(textoCrudo, config = normalizar()) {
  const opciones = config.ignorarRegex ? config : normalizar(config);
  validarReglas(opciones);
  const mensaje = limpiarMensaje(textoCrudo);
  const encabezado = mensaje.split('\n')[0];
  const base = { mensaje, encabezado, problemas: [], errores: 0, advertencias: 0 };
  if (mensaje === '') {
    return {
      ...base,
      ignorado: false,
      errores: 1,
      problemas: [{ regla: 'mensaje-vacio', nivel: 'error', mensaje: 'El mensaje está vacío.', sugerencia: 'Escribe algo como «feat(login): agrega el inicio con Google».' }],
    };
  }
  const ignorado = [...IGNORADOS, ...opciones.ignorarRegex].some((patron) => patron.test(encabezado));
  if (ignorado) return { ...base, ignorado: true };

  const analizado = analizar(mensaje);
  const problemas = [];
  for (const regla of REGLAS) {
    const nivel = opciones.reglas[regla.id] ?? regla.nivel;
    if (nivel === 'apagada') continue;
    for (const problema of regla.revisar(analizado, opciones)) {
      problemas.push({ regla: regla.id, nivel, ...problema });
    }
  }
  // Si el tipo solo estaba en mayúsculas, no repetimos el aviso de tipo no permitido.
  const soloMayuscula = problemas.some((p) => p.regla === 'tipo-minuscula')
    && opciones.tipos.includes(analizado.tipo?.toLowerCase());
  const finales = soloMayuscula ? problemas.filter((p) => p.regla !== 'tipo-valido') : problemas;
  return {
    ...base,
    ignorado: false,
    analizado,
    problemas: finales,
    errores: finales.filter((p) => p.nivel === 'error').length,
    advertencias: finales.filter((p) => p.nivel === 'advertencia').length,
  };
}
