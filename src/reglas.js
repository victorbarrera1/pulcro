// Cada regla recibe el mensaje analizado y la configuración, y devuelve una lista de problemas.
// Un problema es { mensaje, sugerencia?, linea? }.
import { clasificar, formaRecomendada, VERBOS_INGLES } from './verbos.js';

const SINONIMOS_TIPO = {
  feature: 'feat', features: 'feat', funcionalidad: 'feat', nuevo: 'feat', nueva: 'feat',
  agrega: 'feat', bug: 'fix', bugfix: 'fix', hotfix: 'fix', arreglo: 'fix', arreglos: 'fix',
  correccion: 'fix', corrección: 'fix', parche: 'fix', doc: 'docs', documentacion: 'docs',
  documentación: 'docs', readme: 'docs', prueba: 'test', pruebas: 'test', tests: 'test',
  testing: 'test', estilo: 'style', formato: 'style', rendimiento: 'perf', refactorizacion: 'refactor',
  refactorización: 'refactor', mantenimiento: 'chore', tarea: 'chore', deps: 'build',
  dependencias: 'build', compilacion: 'build', compilación: 'build', revertir: 'revert',
};

const VAGAS = new Set([
  'cambios', 'arreglos', 'ajustes', 'mejoras', 'varios', 'varios cambios', 'cambios varios',
  'pequeños cambios', 'correcciones', 'actualizaciones', 'actualización', 'actualizacion', 'wip',
  'update', 'updates', 'fix', 'fixes', 'cosas', 'avance', 'avances', 'commit', 'prueba', 'pruebas',
  'test', 'listo', 'arreglado', 'cambio', 'otro', 'otros', 'misc',
]);

const SIN_TILDE = {
  codigo: 'código', pagina: 'página', paginas: 'páginas', boton: 'botón', metodo: 'método',
  metodos: 'métodos', numero: 'número', numeros: 'números', ultimo: 'último', ultima: 'última',
  valido: 'válido', valida: 'válida', invalido: 'inválido', invalida: 'inválida', rapido: 'rápido',
  busqueda: 'búsqueda', menu: 'menú', tambien: 'también', despues: 'después', automatico: 'automático',
  automatica: 'automática', basico: 'básico', basica: 'básica', logica: 'lógica', grafico: 'gráfico',
  graficos: 'gráficos', metrica: 'métrica', metricas: 'métricas', titulo: 'título', titulos: 'títulos',
  catalogo: 'catálogo', modulo: 'módulo', modulos: 'módulos', parametro: 'parámetro',
  parametros: 'parámetros', telefono: 'teléfono', dinamico: 'dinámico', estatico: 'estático',
  unico: 'único', unica: 'única', categoria: 'categoría', categorias: 'categorías',
  energia: 'energía', dias: 'días', dia: 'día', ano: 'año', anos: 'años', contrasena: 'contraseña',
  pequeno: 'pequeño', espanol: 'español', dueno: 'dueño', diseno: 'diseño', tamano: 'tamaño',
  credito: 'crédito', debito: 'débito', minimo: 'mínimo', maximo: 'máximo', publico: 'público',
  publica: 'pública', util: 'útil', utiles: 'útiles', rapida: 'rápida', facil: 'fácil',
  dificil: 'difícil', movil: 'móvil', imagenes: 'imágenes', guia: 'guía', grafica: 'gráfica',
  transito: 'tránsito', vehiculo: 'vehículo', medico: 'médico', clinica: 'clínica',
  politica: 'política', politicas: 'políticas', unicamente: 'únicamente', ademas: 'además',
};

const INGLES_COMUNES = new Set(['the', 'to', 'for', 'and', 'of', 'with', 'in', 'on', 'from', 'when', 'into']);

const URL = /\bhttps?:\/\//;

function largo(texto) {
  return [...texto].length;
}

// La palabra que debería llevar tilde, o null. "valida" es verbo y no se corrige a "válida".
function conTilde(palabra) {
  if (palabra !== palabra.toLowerCase()) return null;
  const verbo = clasificar(palabra);
  if (verbo && verbo.forma !== 'sustantivo') return null;
  if (SIN_TILDE[palabra]) return SIN_TILDE[palabra];
  if (palabra.length > 5 && /[cs]ion$/u.test(palabra)) return `${palabra.slice(0, -3)}ión`;
  return null;
}

// Palabras de la descripción, sin el código entre comillas invertidas.
function palabras(texto) {
  return texto.replace(/`[^`]*`/g, ' ').match(/[\p{L}][\p{L}\p{N}_-]*/gu) ?? [];
}

function distancia(a, b) {
  const fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let anterior = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temporal = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = temporal;
    }
  }
  return fila[b.length];
}

function tipoParecido(tipo, tipos) {
  const sinonimo = SINONIMOS_TIPO[tipo];
  if (sinonimo && tipos.includes(sinonimo)) return sinonimo;
  let mejor = null;
  let menor = Infinity;
  for (const candidato of tipos) {
    const d = distancia(tipo, candidato);
    if (d < menor) {
      menor = d;
      mejor = candidato;
    }
  }
  return menor <= 2 ? mejor : null;
}

function conDescripcion(m, descripcion) {
  const ambito = m.ambito === null ? '' : `(${m.ambito})`;
  return `${m.tipo}${ambito}${m.rompe && m.encabezado.includes('!:') ? '!' : ''}: ${descripcion}`;
}

function reemplazarPrimera(descripcion, nueva) {
  return descripcion.replace(/^[\p{L}]+/u, nueva);
}

function primeraPalabra(descripcion) {
  if (descripcion.startsWith('`')) return null;
  return /^[\p{L}]+/u.exec(descripcion)?.[0] ?? null;
}

const NOMBRE_FORMA = {
  participio: 'un participio',
  gerundio: 'un gerundio',
  preterito: 'pasado',
  infinitivo: 'infinitivo',
  presente: 'presente',
};

export const REGLAS = [
  {
    id: 'formato',
    nivel: 'error',
    descripcion: 'El encabezado tiene la forma «tipo(ámbito): descripción».',
    revisar(m) {
      if (m.valido) return [];
      const sugerencia = m.encabezado.includes(':')
        ? 'Revisa que el tipo no tenga espacios y que el ámbito vaya entre paréntesis: «fix(api): …».'
        : `Agrega un tipo al inicio, por ejemplo «feat: ${m.encabezado.charAt(0).toLowerCase()}${m.encabezado.slice(1)}».`;
      return [{ mensaje: 'El encabezado no sigue la forma «tipo(ámbito): descripción».', sugerencia }];
    },
  },
  {
    id: 'espacio-tras-dos-puntos',
    nivel: 'error',
    descripcion: 'Después de los dos puntos va exactamente un espacio.',
    revisar(m) {
      if (!m.valido || m.espacio === ' ' || m.descripcion === '') return [];
      return [{
        mensaje: 'Después de «:» va exactamente un espacio.',
        sugerencia: conDescripcion(m, m.descripcion),
      }];
    },
  },
  {
    id: 'tipo-minuscula',
    nivel: 'error',
    descripcion: 'El tipo va en minúsculas.',
    revisar(m) {
      if (!m.valido || m.tipo === m.tipo.toLowerCase()) return [];
      return [{ mensaje: `El tipo «${m.tipo}» va en minúsculas.`, sugerencia: `Escribe «${m.tipo.toLowerCase()}».` }];
    },
  },
  {
    id: 'tipo-valido',
    nivel: 'error',
    descripcion: 'El tipo es uno de los permitidos (feat, fix, docs, …).',
    revisar(m, config) {
      if (!m.valido) return [];
      const tipo = m.tipo.toLowerCase();
      if (config.tipos.includes(tipo)) return [];
      const parecido = tipoParecido(tipo, config.tipos);
      return [{
        mensaje: `«${m.tipo}» no es un tipo permitido.`,
        sugerencia: parecido
          ? `¿Quisiste decir «${parecido}»? Los tipos permitidos son: ${config.tipos.join(', ')}.`
          : `Los tipos permitidos son: ${config.tipos.join(', ')}.`,
      }];
    },
  },
  {
    id: 'ambito-vacio',
    nivel: 'error',
    descripcion: 'Si hay paréntesis, el ámbito no queda vacío.',
    revisar(m) {
      if (!m.valido || m.ambito === null || m.ambito.trim() !== '') return [];
      return [{ mensaje: 'Los paréntesis del ámbito están vacíos.', sugerencia: 'Escribe un ámbito, como «(api)», o quita los paréntesis.' }];
    },
  },
  {
    id: 'ambito-obligatorio',
    nivel: 'apagada',
    descripcion: 'Todo commit lleva ámbito.',
    revisar(m) {
      if (!m.valido || m.ambito !== null) return [];
      return [{ mensaje: 'Falta el ámbito.', sugerencia: `Agrega entre paréntesis qué parte cambia: «${m.tipo}(ámbito): …».` }];
    },
  },
  {
    id: 'ambito-valido',
    nivel: 'error',
    descripcion: 'El ámbito es uno de los configurados en "ambitos" (si hay lista).',
    revisar(m, config) {
      if (!m.valido || !m.ambito || config.ambitos.length === 0) return [];
      const desconocidos = m.ambito.split(/[,/]/).map((a) => a.trim()).filter((a) => a && !config.ambitos.includes(a));
      if (desconocidos.length === 0) return [];
      return [{
        mensaje: `El ámbito «${desconocidos.join(', ')}» no está en la lista del proyecto.`,
        sugerencia: `Usa uno de estos: ${config.ambitos.join(', ')}.`,
      }];
    },
  },
  {
    id: 'descripcion-vacia',
    nivel: 'error',
    descripcion: 'Hay una descripción después de los dos puntos.',
    revisar(m) {
      if (!m.valido || m.descripcion.trim() !== '') return [];
      return [{ mensaje: 'Falta la descripción después de los dos puntos.', sugerencia: 'Escribe qué cambia, por ejemplo «corrige el cálculo del IVA».' }];
    },
  },
  {
    id: 'modo-verbal',
    nivel: 'error',
    descripcion: 'La descripción empieza con el verbo en el modo elegido («agrega» o «agregar»), no en pasado ni gerundio.',
    revisar(m, config) {
      if (!m.valido) return [];
      const palabra = primeraPalabra(m.descripcion);
      const verbo = palabra && clasificar(palabra);
      if (!verbo || ['sustantivo', 'presente1'].includes(verbo.forma)) return [];
      const permitidas = config.modoVerbal === 'cualquiera' ? ['presente', 'infinitivo'] : [config.modoVerbal];
      if (permitidas.includes(verbo.forma)) return [];
      const modo = config.modoVerbal === 'cualquiera' ? 'presente' : config.modoVerbal;
      const recomendada = formaRecomendada(verbo.infinitivo, modo);
      const esMayuscula = /^\p{Lu}/u.test(palabra);
      const nueva = esMayuscula ? recomendada.charAt(0).toUpperCase() + recomendada.slice(1) : recomendada;
      const motivo = ['infinitivo', 'presente'].includes(verbo.forma)
        ? `«${palabra}» está en ${NOMBRE_FORMA[verbo.forma]} y este proyecto usa ${modo}.`
        : `«${palabra}» es ${NOMBRE_FORMA[verbo.forma]}: describe lo que hace el commit, no lo que hiciste.`;
      return [{ mensaje: motivo, sugerencia: conDescripcion(m, reemplazarPrimera(m.descripcion, nueva)) }];
    },
  },
  {
    id: 'empieza-con-verbo',
    nivel: 'advertencia',
    descripcion: 'La descripción empieza con un verbo y no con un sustantivo («actualización de …»).',
    revisar(m, config) {
      if (!m.valido) return [];
      const palabra = primeraPalabra(m.descripcion);
      const verbo = palabra && clasificar(palabra);
      if (!verbo || !['sustantivo', 'presente1'].includes(verbo.forma)) return [];
      // Una sola palabra ("cambios") ya la marca la regla descripcion-vaga.
      if (palabras(m.descripcion).length < 2) return [];
      const modo = config.modoVerbal === 'infinitivo' ? 'infinitivo' : 'presente';
      const recomendada = formaRecomendada(verbo.infinitivo, modo);
      const mensaje = verbo.forma === 'sustantivo'
        ? `«${palabra}» es un sustantivo; empieza con un verbo.`
        : `«${palabra}» se lee como «yo ${palabra.toLowerCase()}» o como sustantivo; empieza con el verbo.`;
      // Solo reescribimos el caso seguro: "actualización de X" -> "actualiza X".
      const seguro = new RegExp(`^${palabra} (de|del) `, 'u').exec(m.descripcion);
      const sugerencia = seguro
        ? conDescripcion(m, m.descripcion.replace(seguro[0], `${recomendada} ${seguro[1] === 'del' ? 'el ' : ''}`))
        : `Por ejemplo «${recomendada} …».`;
      return [{ mensaje, sugerencia }];
    },
  },
  {
    id: 'idioma',
    nivel: 'advertencia',
    descripcion: 'La descripción está en español.',
    revisar(m) {
      if (!m.valido) return [];
      const lista = palabras(m.descripcion).map((p) => p.toLowerCase());
      const inglesas = lista.filter((p) => INGLES_COMUNES.has(p)).length;
      if (!VERBOS_INGLES.has(lista[0]) && inglesas < 2) return [];
      return [{ mensaje: 'La descripción parece estar en inglés.', sugerencia: 'Escríbela en español, por ejemplo «agrega …» o «corrige …».' }];
    },
  },
  {
    id: 'descripcion-vaga',
    nivel: 'advertencia',
    descripcion: 'La descripción dice qué cambia, no solo «cambios» o «arreglos».',
    revisar(m) {
      if (!m.valido) return [];
      const texto = m.descripcion.toLowerCase().replace(/[^\p{L}\s]/gu, '').trim();
      if (!VAGAS.has(texto)) return [];
      return [{ mensaje: `«${m.descripcion}» no dice qué cambia.`, sugerencia: 'Nombra lo que cambia, por ejemplo «corrige el redondeo del total».' }];
    },
  },
  {
    id: 'un-solo-tema',
    nivel: 'advertencia',
    descripcion: 'Un commit trata un solo tema: dos acciones unidas con «y» van en dos commits.',
    revisar(m) {
      if (!m.valido) return [];
      const lista = palabras(m.descripcion);
      for (let i = 1; i < lista.length - 1; i += 1) {
        if (!['y', 'e'].includes(lista[i].toLowerCase())) continue;
        const siguiente = clasificar(lista[i + 1]);
        if (siguiente && siguiente.forma !== 'sustantivo' && siguiente.forma !== 'presente1') {
          return [{
            mensaje: `La descripción junta dos acciones con «${lista[i]} ${lista[i + 1]}».`,
            sugerencia: 'Si son dos cambios distintos, sepáralos en dos commits.',
          }];
        }
      }
      return [];
    },
  },
  {
    id: 'descripcion-minuscula',
    nivel: 'advertencia',
    descripcion: 'La descripción empieza con minúscula (salvo siglas y nombres como «GitHub»).',
    revisar(m) {
      if (!m.valido) return [];
      const primera = /^[\p{L}]+/u.exec(m.descripcion)?.[0];
      if (!primera || !/^\p{Lu}\p{Ll}+$/u.test(primera)) return [];
      const descripcion = primera.charAt(0).toLowerCase() + m.descripcion.slice(1);
      return [{ mensaje: 'La descripción empieza con mayúscula.', sugerencia: conDescripcion(m, descripcion) }];
    },
  },
  {
    id: 'descripcion-punto-final',
    nivel: 'error',
    descripcion: 'La descripción no termina en punto.',
    revisar(m) {
      if (!m.valido || !/[^.]\.$/.test(m.descripcion)) return [];
      return [{ mensaje: 'La descripción no termina en punto.', sugerencia: conDescripcion(m, m.descripcion.slice(0, -1)) }];
    },
  },
  {
    id: 'tildes',
    nivel: 'advertencia',
    descripcion: 'Las palabras comunes llevan su tilde («configuración», «código»).',
    revisar(m) {
      if (!m.valido) return [];
      const problemas = [];
      for (const palabra of palabras(m.descripcion)) {
        const correcta = conTilde(palabra);
        if (correcta) problemas.push({ mensaje: `«${palabra}» lleva tilde.`, sugerencia: `Escribe «${correcta}».` });
      }
      return problemas;
    },
  },
  {
    id: 'encabezado-largo',
    nivel: 'error',
    descripcion: 'El encabezado no pasa de "largoEncabezado" caracteres (72 por defecto).',
    revisar(m, config) {
      const actual = largo(m.encabezado);
      if (actual <= config.largoEncabezado) return [];
      return [{
        mensaje: `El encabezado tiene ${actual} caracteres y el máximo es ${config.largoEncabezado}.`,
        sugerencia: 'Acorta la descripción y deja el detalle para el cuerpo del mensaje.',
      }];
    },
  },
  {
    id: 'cuerpo-separado',
    nivel: 'error',
    descripcion: 'Entre el encabezado y el cuerpo va una línea en blanco.',
    revisar(m) {
      if (m.lineas.length < 2 || m.lineas[1] === '') return [];
      return [{ mensaje: 'Falta una línea en blanco después del encabezado.', sugerencia: 'Deja la segunda línea vacía.', linea: 2 }];
    },
  },
  {
    id: 'cuerpo-largo-linea',
    nivel: 'advertencia',
    descripcion: 'Las líneas del cuerpo no pasan de "largoLineaCuerpo" caracteres (100 por defecto).',
    revisar(m, config) {
      const problemas = [];
      m.lineas.forEach((linea, indice) => {
        if (indice === 0 || URL.test(linea)) return;
        const actual = largo(linea);
        if (actual > config.largoLineaCuerpo) {
          problemas.push({
            mensaje: `La línea ${indice + 1} tiene ${actual} caracteres y el máximo es ${config.largoLineaCuerpo}.`,
            sugerencia: 'Parte la línea en dos.',
            linea: indice + 1,
          });
        }
      });
      return problemas;
    },
  },

];

export const IDS_REGLAS = REGLAS.map((regla) => regla.id);

/**
 * Arma un encabezado corregido con los arreglos seguros de las reglas activas.
 * Devuelve null si no hay nada que corregir o si el encabezado no se pudo analizar.
 */
export function corregirEncabezado(m, config, activa) {
  if (!m.valido || m.descripcion.trim() === '') return null;
  let tipo = m.tipo.toLowerCase();
  if (!config.tipos.includes(tipo)) {
    if (!activa('tipo-valido')) return null;
    tipo = tipoParecido(tipo, config.tipos);
    if (!tipo) return null;
  }
  let descripcion = m.descripcion.trim();
  const palabra = primeraPalabra(descripcion);
  const verbo = palabra && clasificar(palabra);
  const modo = config.modoVerbal === 'infinitivo' ? 'infinitivo' : 'presente';
  const permitidas = config.modoVerbal === 'cualquiera' ? ['presente', 'infinitivo'] : [config.modoVerbal];
  if (verbo && activa('modo-verbal') && !['sustantivo', 'presente1', ...permitidas].includes(verbo.forma)) {
    descripcion = reemplazarPrimera(descripcion, formaRecomendada(verbo.infinitivo, modo));
  } else if (verbo && activa('empieza-con-verbo') && verbo.forma === 'sustantivo') {
    const seguro = new RegExp(`^${palabra} (de|del) `, 'u').exec(descripcion);
    if (seguro) {
      const recomendada = formaRecomendada(verbo.infinitivo, modo);
      descripcion = descripcion.replace(seguro[0], `${recomendada} ${seguro[1] === 'del' ? 'el ' : ''}`);
    }
  }
  if (activa('descripcion-minuscula')) {
    const primera = /^[\p{L}]+/u.exec(descripcion)?.[0];
    if (primera && /^\p{Lu}\p{Ll}+$/u.test(primera)) descripcion = primera.toLowerCase() + descripcion.slice(primera.length);
  }
  if (activa('descripcion-punto-final')) descripcion = descripcion.replace(/([^.])\.$/u, '$1');
  if (activa('tildes')) {
    descripcion = descripcion.replace(/`[^`]*`|[\p{L}][\p{L}\p{N}_-]*/gu, (trozo) => (
      trozo.startsWith('`') ? trozo : conTilde(trozo) ?? trozo
    ));
  }
  const corregido = conDescripcion({ ...m, tipo }, descripcion);
  return corregido === m.encabezado ? null : corregido;
}
