// Separa un mensaje de commit en encabezado, cuerpo y pies.

const TIJERAS = /^# -+ >8 -+$/m;
const ENCABEZADO = /^(?<tipo>[^\s():!]+)(?:\((?<ambito>[^()\r\n]*)\))?(?<rompe>!)?:(?<espacio>\s*)(?<descripcion>.*)$/u;
const PIE = /^(?<clave>BREAKING CHANGE|BREAKING-CHANGE|[\p{L}][\p{L}\d-]*)(?:: | #)(?<valor>.*)$/u;

/** Quita los comentarios que agrega git y todo lo que va bajo la línea de tijeras. */
export function limpiarMensaje(texto, caracterComentario = '#') {
  let mensaje = texto.replace(/\r\n/g, '\n');
  const tijeras = mensaje.search(TIJERAS);
  if (tijeras !== -1) mensaje = mensaje.slice(0, tijeras);
  const lineas = mensaje
    .split('\n')
    .filter((linea) => !linea.startsWith(caracterComentario))
    .map((linea) => linea.replace(/\s+$/, ''));
  while (lineas.length && lineas[0] === '') lineas.shift();
  while (lineas.length && lineas.at(-1) === '') lineas.pop();
  return lineas.join('\n');
}

/**
 * Analiza un mensaje ya limpio.
 * Devuelve { encabezado, tipo, ambito, rompe, espacio, descripcion, cuerpo, pies, lineas, valido }.
 */
export function analizar(mensaje) {
  const lineas = mensaje.split('\n');
  const encabezado = lineas[0] ?? '';
  const coincide = ENCABEZADO.exec(encabezado);
  const resto = lineas.slice(1);
  const { cuerpo, pies } = separarPies(resto);
  const base = { encabezado, lineas, cuerpo, pies };
  if (!coincide) return { ...base, valido: false };
  const { tipo, ambito, rompe, espacio, descripcion } = coincide.groups;
  return {
    ...base,
    valido: true,
    tipo,
    ambito: ambito ?? null,
    rompe: Boolean(rompe) || pies.some((pie) => esCambioIncompatible(pie.clave)),
    espacio,
    descripcion,
  };
}

export function esCambioIncompatible(clave) {
  return ['BREAKING CHANGE', 'BREAKING-CHANGE', 'CAMBIO-INCOMPATIBLE'].includes(clave);
}

// Los pies son el último bloque de líneas "Clave: valor" separado por una línea en blanco.
function separarPies(resto) {
  const texto = resto.join('\n').replace(/^\n+/, '');
  if (!texto) return { cuerpo: '', pies: [] };
  const bloques = texto.split(/\n\n+/);
  const ultimo = bloques.at(-1).split('\n');
  const pies = [];
  for (const linea of ultimo) {
    const coincide = PIE.exec(linea);
    if (coincide) {
      pies.push({ clave: coincide.groups.clave, valor: coincide.groups.valor });
    } else if (pies.length) {
      pies.at(-1).valor += `\n${linea}`;
    } else {
      return { cuerpo: texto, pies: [] };
    }
  }
  return { cuerpo: bloques.slice(0, -1).join('\n\n'), pies };
}
