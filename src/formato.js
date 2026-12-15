// Convierte los resultados en texto para la terminal, JSON o anotaciones de GitHub Actions.

const ENCABEZADO = /^[^\s():!«]+(\([^)]*\))?!?: /u;

const COLORES = { rojo: 31, amarillo: 33, verde: 32, gris: 90, negrita: 1 };

export function crearPintor(activo) {
  const pintar = (nombre, texto) => (activo ? `\u001b[${COLORES[nombre]}m${texto}\u001b[0m` : texto);
  return Object.fromEntries(Object.keys(COLORES).map((nombre) => [nombre, (texto) => pintar(nombre, texto)]));
}

function plural(cantidad, singular, pluralTexto) {
  return `${cantidad} ${cantidad === 1 ? singular : pluralTexto}`;
}

export function resumen(errores, advertencias) {
  return `${plural(errores, 'error', 'errores')}, ${plural(advertencias, 'advertencia', 'advertencias')}`;
}

/**
 * Texto para la terminal. `resultados` es una lista de { resultado, commit? }.
 */
export function formatoTexto(resultados, { color = false } = {}) {
  const p = crearPintor(color);
  const salida = [];
  let errores = 0;
  let advertencias = 0;
  let revisados = 0;
  for (const { resultado, commit } of resultados) {
    if (resultado.ignorado) continue;
    revisados += 1;
    errores += resultado.errores;
    advertencias += resultado.advertencias;
    const prefijo = commit ? `${p.gris(commit.slice(0, 7))} ` : '';
    if (resultado.problemas.length === 0) {
      salida.push(`${p.verde('✔')} ${prefijo}${resultado.encabezado}`);
      continue;
    }
    const marca = resultado.errores > 0 ? p.rojo('✖') : p.amarillo('⚠');
    salida.push(`${marca} ${prefijo}${p.negrita(resultado.encabezado)}`);
    for (const problema of resultado.problemas) {
      const nivel = problema.nivel === 'error' ? p.rojo('error') : p.amarillo('aviso');
      salida.push(`  ${nivel}  ${problema.mensaje} ${p.gris(`[${problema.regla}]`)}`);
      // Si hay propuesta completa al final, no repetimos encabezados corregidos uno por uno.
      const repetida = resultado.sugerencia && ENCABEZADO.test(problema.sugerencia);
      if (problema.sugerencia && !repetida) salida.push(`         ${p.gris('→')} ${problema.sugerencia}`);
    }
    if (resultado.sugerencia) salida.push(`  ${p.verde('Propuesta:')} ${resultado.sugerencia}`);
  }
  if (revisados === 0) {
    salida.push(p.gris('No había commits que revisar.'));
  } else if (errores + advertencias > 0) {
    salida.push('', `${resumen(errores, advertencias)} en ${plural(revisados, 'commit', 'commits')}.`);
  }
  return salida.join('\n');
}

export function formatoJson(resultados) {
  return JSON.stringify(
    resultados.map(({ resultado, commit }) => ({
      commit: commit ?? null,
      encabezado: resultado.encabezado,
      ignorado: resultado.ignorado,
      errores: resultado.errores,
      advertencias: resultado.advertencias,
      problemas: resultado.problemas,
      sugerencia: resultado.sugerencia ?? null,
    })),
    null,
    2,
  );
}

function escaparGithub(texto) {
  return String(texto).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

/** Comandos de anotación de GitHub Actions, para que los errores aparezcan en el PR. */
export function formatoGithub(resultados) {
  const lineas = [];
  for (const { resultado, commit } of resultados) {
    for (const problema of resultado.problemas) {
      const comando = problema.nivel === 'error' ? 'error' : 'warning';
      const titulo = escaparGithub(`pulcro: ${problema.regla}${commit ? ` en ${commit.slice(0, 7)}` : ''}`).replace(/[,:]/g, ' ');
      const detalle = `${resultado.encabezado}\n${problema.mensaje}${problema.sugerencia ? `\n→ ${problema.sugerencia}` : ''}`;
      lineas.push(`::${comando} title=${titulo}::${escaparGithub(detalle)}`);
    }
  }
  return lineas.join('\n');
}
