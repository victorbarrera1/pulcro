// Conjugaciones de los verbos más usados en mensajes de commit.
// Solo se clasifica una palabra si está en esta lista: así se evitan falsos positivos.

const REGULARES = [
  'abrir', 'aceptar', 'activar', 'actualizar', 'adaptar', 'agregar', 'agrupar', 'ajustar',
  'aclarar', 'almacenar', 'añadir', 'aplicar', 'arreglar', 'asegurar', 'aumentar', 'automatizar',
  'borrar', 'buscar', 'calcular', 'cambiar', 'cargar', 'centralizar', 'comentar', 'compilar',
  'completar', 'comprimir', 'configurar', 'conectar', 'consolidar', 'consultar', 'controlar',
  'copiar', 'crear', 'cubrir', 'decidir', 'deprecar', 'desactivar', 'descargar', 'describir',
  'deshabilitar', 'detectar', 'definir', 'documentar', 'duplicar', 'editar', 'eliminar',
  'empaquetar', 'enlazar', 'ejecutar', 'escribir', 'especificar', 'estandarizar', 'evitar',
  'exponer', 'exportar', 'filtrar', 'fijar', 'formatear', 'generar', 'guardar', 'habilitar',
  'ignorar', 'implementar', 'importar', 'iniciar', 'instalar', 'integrar', 'invertir', 'limitar',
  'limpiar', 'llamar', 'manejar', 'marcar', 'mejorar', 'migrar', 'modificar', 'mostrar',
  'normalizar', 'notificar', 'ocultar', 'omitir', 'optimizar', 'ordenar', 'organizar', 'parsear',
  'permitir', 'preparar', 'presentar', 'procesar', 'programar', 'proteger', 'publicar', 'quitar',
  'rechazar', 'recibir', 'recuperar', 'redactar', 'refactorizar', 'registrar', 'reemplazar',
  'renombrar', 'reordenar', 'reparar', 'reportar', 'respaldar', 'restaurar', 'retirar', 'revisar',
  'romper', 'saltar', 'separar', 'simplificar', 'sincronizar', 'soportar', 'subir', 'sumar',
  'terminar', 'traducir', 'unificar', 'unir', 'usar', 'utilizar', 'validar', 'verificar',
  'vincular', 'acortar', 'alinear', 'anotar', 'bajar', 'bloquear', 'cachear', 'cerrar', 'dividir',
  'encapsular', 'enviar', 'escapar', 'extraer', 'leer', 'mover', 'probar', 'reducir', 'resolver',
  'revertir', 'convertir', 'corregir', 'construir', 'incluir', 'devolver', 'hacer', 'poner',
  'mantener', 'obtener', 'prevenir', 'comprobar', 'reescribir', 'elegir', 'excluir', 'distribuir',
  'sustituir', 'contener', 'sugerir', 'medir', 'repetir', 'seguir', 'pedir', 'servir',
  'encontrar', 'recordar', 'empezar', 'comenzar', 'cerrar', 'tener', 'dar', 'decir', 'ver',
  'agilizar', 'priorizar', 'rediseñar', 'diseñar', 'inicializar', 'serializar', 'deserializar',
  'tipar', 'mockear', 'loguear', 'testear', 'commitear', 'pushear', 'mergear', 'debuguear',
];

// Formas que no siguen la regla general.
const IRREGULARES = {
  abrir: { participio: 'abierto' },
  cubrir: { participio: 'cubierto' },
  describir: { participio: 'descrito' },
  escribir: { participio: 'escrito' },
  reescribir: { participio: 'reescrito' },
  romper: { participio: 'roto' },
  resolver: { presente: 'resuelve', presente1: 'resuelvo', participio: 'resuelto' },
  devolver: { presente: 'devuelve', presente1: 'devuelvo', participio: 'devuelto' },
  revertir: { presente: 'revierte', presente1: 'revierto', preterito3: 'revirtió', gerundio: 'revirtiendo' },
  convertir: { presente: 'convierte', presente1: 'convierto', preterito3: 'convirtió', gerundio: 'convirtiendo' },
  invertir: { presente: 'invierte', presente1: 'invierto', preterito3: 'invirtió', gerundio: 'invirtiendo' },
  corregir: { presente: 'corrige', presente1: 'corrijo', preterito3: 'corrigió', gerundio: 'corrigiendo' },
  elegir: { presente: 'elige', presente1: 'elijo', preterito3: 'eligió', gerundio: 'eligiendo' },
  construir: { presente: 'construye', presente1: 'construyo', preterito3: 'construyó', gerundio: 'construyendo' },
  incluir: { presente: 'incluye', presente1: 'incluyo', preterito3: 'incluyó', gerundio: 'incluyendo' },
  excluir: { presente: 'excluye', presente1: 'excluyo', preterito3: 'excluyó', gerundio: 'excluyendo' },
  distribuir: { presente: 'distribuye', presente1: 'distribuyo', preterito3: 'distribuyó', gerundio: 'distribuyendo' },
  sustituir: { presente: 'sustituye', presente1: 'sustituyo', preterito3: 'sustituyó', gerundio: 'sustituyendo' },
  leer: { participio: 'leído', preterito3: 'leyó', gerundio: 'leyendo' },
  extraer: { participio: 'extraído', preterito1: 'extraje', preterito3: 'extrajo', gerundio: 'extrayendo', presente1: 'extraigo' },
  traducir: { presente1: 'traduzco', preterito1: 'traduje', preterito3: 'tradujo' },
  reducir: { presente1: 'reduzco', preterito1: 'reduje', preterito3: 'redujo' },
  mover: { presente: 'mueve', presente1: 'muevo' },
  probar: { presente: 'prueba', presente1: 'pruebo' },
  comprobar: { presente: 'comprueba', presente1: 'compruebo' },
  mostrar: { presente: 'muestra', presente1: 'muestro' },
  encontrar: { presente: 'encuentra', presente1: 'encuentro' },
  recordar: { presente: 'recuerda', presente1: 'recuerdo' },
  cerrar: { presente: 'cierra', presente1: 'cierro' },
  empezar: { presente: 'empieza', presente1: 'empiezo' },
  comenzar: { presente: 'comienza', presente1: 'comienzo' },
  hacer: { presente: 'hace', presente1: 'hago', participio: 'hecho', preterito1: 'hice', preterito3: 'hizo' },
  poner: { presente: 'pone', presente1: 'pongo', participio: 'puesto', preterito1: 'puse', preterito3: 'puso' },
  exponer: { presente: 'expone', presente1: 'expongo', participio: 'expuesto', preterito1: 'expuse', preterito3: 'expuso' },
  tener: { presente: 'tiene', presente1: 'tengo', preterito1: 'tuve', preterito3: 'tuvo' },
  mantener: { presente: 'mantiene', presente1: 'mantengo', preterito1: 'mantuve', preterito3: 'mantuvo' },
  obtener: { presente: 'obtiene', presente1: 'obtengo', preterito1: 'obtuve', preterito3: 'obtuvo' },
  contener: { presente: 'contiene', presente1: 'contengo', preterito1: 'contuve', preterito3: 'contuvo' },
  prevenir: { presente: 'previene', presente1: 'prevengo', preterito1: 'previne', preterito3: 'previno', gerundio: 'previniendo' },
  sugerir: { presente: 'sugiere', presente1: 'sugiero', preterito3: 'sugirió', gerundio: 'sugiriendo' },
  medir: { presente: 'mide', presente1: 'mido', preterito3: 'midió', gerundio: 'midiendo' },
  repetir: { presente: 'repite', presente1: 'repito', preterito3: 'repitió', gerundio: 'repitiendo' },
  seguir: { presente: 'sigue', presente1: 'sigo', preterito3: 'siguió', gerundio: 'siguiendo' },
  pedir: { presente: 'pide', presente1: 'pido', preterito3: 'pidió', gerundio: 'pidiendo' },
  servir: { presente: 'sirve', presente1: 'sirvo', preterito3: 'sirvió', gerundio: 'sirviendo' },
  dar: { presente: 'da', presente1: 'doy', preterito1: 'di', preterito3: 'dio' },
  decir: { presente: 'dice', presente1: 'digo', participio: 'dicho', preterito1: 'dije', preterito3: 'dijo', gerundio: 'diciendo' },
  ver: { presente: 've', presente1: 'veo', participio: 'visto', preterito1: 'vi', preterito3: 'vio' },
  enviar: { presente: 'envía', presente1: 'envío', preterito1: 'envié', preterito3: 'envió' },
};

// Sustantivos que suelen ponerse en lugar del verbo: "actualización de dependencias".
const SUSTANTIVOS = {
  actualización: 'actualizar', corrección: 'corregir', creación: 'crear', eliminación: 'eliminar',
  implementación: 'implementar', integración: 'integrar', migración: 'migrar',
  optimización: 'optimizar', configuración: 'configurar', documentación: 'documentar',
  validación: 'validar', modificación: 'modificar', refactorización: 'refactorizar',
  traducción: 'traducir', instalación: 'instalar', publicación: 'publicar',
  simplificación: 'simplificar', separación: 'separar', unificación: 'unificar',
  reorganización: 'organizar', organización: 'organizar', generación: 'generar',
  adición: 'añadir', inclusión: 'incluir', exclusión: 'excluir', reducción: 'reducir',
  conversión: 'convertir', limpieza: 'limpiar', renombrado: 'renombrar', arreglos: 'arreglar',
  cambios: 'cambiar', ajustes: 'ajustar', mejoras: 'mejorar', correcciones: 'corregir',
  actualizaciones: 'actualizar',
};

function preteritoPrimera(raiz, terminacion) {
  if (terminacion !== 'ar') return `${raiz}í`;
  if (raiz.endsWith('c')) return `${raiz.slice(0, -1)}qué`;
  if (raiz.endsWith('g')) return `${raiz}ué`;
  if (raiz.endsWith('z')) return `${raiz.slice(0, -1)}cé`;
  return `${raiz}é`;
}

function presenteTercera(raiz, terminacion) {
  return terminacion === 'ar' ? `${raiz}a` : `${raiz}e`;
}

/** Todas las formas conocidas de un verbo, a partir de su infinitivo. */
export function conjugar(infinitivo) {
  const terminacion = infinitivo.slice(-2);
  const raiz = infinitivo.slice(0, -2);
  const ar = terminacion === 'ar';
  const formas = {
    infinitivo,
    presente: presenteTercera(raiz, terminacion),
    presente1: `${raiz}o`,
    participio: ar ? `${raiz}ado` : `${raiz}ido`,
    gerundio: ar ? `${raiz}ando` : `${raiz}iendo`,
    preterito1: preteritoPrimera(raiz, terminacion),
    preterito3: ar ? `${raiz}ó` : `${raiz}ió`,
  };
  return { ...formas, ...(IRREGULARES[infinitivo] ?? {}) };
}

function sinTildes(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
}

function variantesParticipio(participio) {
  const base = participio.slice(0, -1);
  return [participio, `${base}a`, `${base}os`, `${base}as`];
}

// Índice palabra -> { infinitivo, forma }. Se llena una sola vez.
const INDICE = new Map();

function indexar(palabra, infinitivo, forma, conTildes) {
  const clave = conTildes ? palabra : sinTildes(palabra);
  if (!INDICE.has(clave)) INDICE.set(clave, { infinitivo, forma });
}

// El orden importa: la primera forma registrada gana cuando dos coinciden.
const ORDEN = ['infinitivo', 'presente', 'participio', 'gerundio', 'preterito1', 'preterito3', 'presente1'];

// Primero las formas bien escritas y después las que perdieron la tilde, para que
// "cambio" sea "cambio" (presente) y no "cambió" (pretérito) sin tilde.
for (const conTildes of [true, false]) {
  for (const infinitivo of new Set(REGULARES)) {
    const formas = conjugar(infinitivo);
    for (const forma of ORDEN) {
      const palabras = forma === 'participio' ? variantesParticipio(formas.participio) : [formas[forma]];
      for (const palabra of palabras) indexar(palabra, infinitivo, forma, conTildes);
    }
  }
}

const FORMA_PRETERITO = new Set(['preterito1', 'preterito3']);

// Sustantivos que coinciden con un pasado sin tilde ("soporte" por "soporté").
// Son mucho más comunes como sustantivo, así que no se clasifican.
const AMBIGUOS = new Set(['soporte', 'ajuste', 'reporte', 'importe', 'aporte', 'recorte', 'corte', 'respaldo', 'uso', 'registro', 'inicio', 'envio', 'cambios']);

/**
 * Clasifica una palabra. Devuelve null si no es un verbo conocido.
 * forma: infinitivo | presente | presente1 | participio | gerundio | preterito | sustantivo
 */
export function clasificar(palabra) {
  const limpia = palabra.toLowerCase().replace(/[^\p{L}]/gu, '');
  if (!limpia || AMBIGUOS.has(limpia)) return null;
  if (SUSTANTIVOS[limpia]) return { infinitivo: SUSTANTIVOS[limpia], forma: 'sustantivo' };
  const sinAcento = sinTildes(limpia);
  for (const [sustantivo, infinitivo] of Object.entries(SUSTANTIVOS)) {
    if (sinTildes(sustantivo) === sinAcento) return { infinitivo, forma: 'sustantivo' };
  }
  const encontrado = INDICE.get(limpia) ?? INDICE.get(sinAcento);
  if (!encontrado) return null;
  const forma = FORMA_PRETERITO.has(encontrado.forma) ? 'preterito' : encontrado.forma;
  return { infinitivo: encontrado.infinitivo, forma };
}

/** La forma recomendada de un verbo para el modo elegido. */
export function formaRecomendada(infinitivo, modo) {
  if (modo === 'infinitivo') return infinitivo;
  return conjugar(infinitivo).presente;
}

export const VERBOS_INGLES = new Set([
  'add', 'adds', 'added', 'adding', 'fix', 'fixes', 'fixed', 'fixing', 'update', 'updates',
  'updated', 'remove', 'removes', 'removed', 'delete', 'deleted', 'change', 'changed', 'changes',
  'improve', 'improved', 'bump', 'bumped', 'create', 'created', 'implement', 'implemented',
  'rename', 'renamed', 'move', 'moved', 'use', 'make', 'set', 'allow', 'support', 'handle',
  'upgrade', 'enable', 'disable', 'replace', 'drop', 'introduce', 'clean', 'cleanup', 'refactor',
  'refactored', 'merge', 'initial', 'release', 'prevent', 'ensure', 'return', 'show', 'hide',
]);

export { sinTildes };
