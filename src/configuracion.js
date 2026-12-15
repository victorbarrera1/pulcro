// Configuración por defecto y lectura de .pulcro.json o de la clave "pulcro" en package.json.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const TIPOS = {
  feat: 'Nueva funcionalidad',
  fix: 'Corrección de un error',
  docs: 'Solo documentación',
  style: 'Formato, sin cambiar el comportamiento',
  refactor: 'Cambio de código que no corrige ni agrega nada',
  perf: 'Mejora de rendimiento',
  test: 'Pruebas nuevas o corregidas',
  build: 'Sistema de compilación o dependencias',
  ci: 'Integración continua',
  chore: 'Tareas de mantenimiento',
  revert: 'Revierte un commit anterior',
};

export const NIVELES = ['error', 'advertencia', 'apagada'];

export const MODOS = ['presente', 'infinitivo', 'cualquiera'];

export const PREDETERMINADA = Object.freeze({
  tipos: Object.keys(TIPOS),
  ambitos: [],
  largoEncabezado: 72,
  largoLineaCuerpo: 100,
  modoVerbal: 'presente',
  ignorar: [],
  reglas: {},
});

const ARCHIVOS = ['.pulcro.json', 'pulcro.config.json'];

export class ErrorConfiguracion extends Error {}

/** Busca la configuración en la carpeta dada. Devuelve { config, ruta }. */
export function cargarConfiguracion(carpeta = process.cwd(), rutaExplicita = null) {
  if (rutaExplicita) {
    const ruta = resolve(carpeta, rutaExplicita);
    if (!existsSync(ruta)) throw new ErrorConfiguracion(`No encontré el archivo de configuración ${ruta}.`);
    return { config: normalizar(leerJson(ruta), ruta), ruta };
  }
  for (const nombre of ARCHIVOS) {
    const ruta = join(carpeta, nombre);
    if (existsSync(ruta)) return { config: normalizar(leerJson(ruta), ruta), ruta };
  }
  const paquete = join(carpeta, 'package.json');
  if (existsSync(paquete)) {
    const datos = leerJson(paquete);
    if (datos.pulcro) return { config: normalizar(datos.pulcro, `${paquete} (clave "pulcro")`), ruta: paquete };
  }
  return { config: normalizar({}, null), ruta: null };
}

function leerJson(ruta) {
  try {
    return JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (error) {
    throw new ErrorConfiguracion(`No pude leer ${ruta}: ${error.message}`);
  }
}

/** Mezcla la configuración del usuario con la predeterminada y revisa que tenga sentido. */
export function normalizar(usuario = {}, origen = 'la configuración') {
  const donde = origen ?? 'la configuración';
  const config = { ...PREDETERMINADA, ...usuario, reglas: { ...(usuario.reglas ?? {}) } };
  const listas = ['tipos', 'ambitos', 'ignorar'];
  for (const clave of listas) {
    if (!Array.isArray(config[clave]) || config[clave].some((valor) => typeof valor !== 'string')) {
      throw new ErrorConfiguracion(`En ${donde}, "${clave}" debe ser una lista de textos.`);
    }
  }
  if (config.tipos.length === 0) throw new ErrorConfiguracion(`En ${donde}, "tipos" no puede quedar vacía.`);
  for (const clave of ['largoEncabezado', 'largoLineaCuerpo']) {
    if (!Number.isInteger(config[clave]) || config[clave] < 10) {
      throw new ErrorConfiguracion(`En ${donde}, "${clave}" debe ser un número entero mayor o igual a 10.`);
    }
  }
  if (!MODOS.includes(config.modoVerbal)) {
    throw new ErrorConfiguracion(`En ${donde}, "modoVerbal" debe ser ${MODOS.map((m) => `"${m}"`).join(', ')}.`);
  }
  for (const [regla, nivel] of Object.entries(config.reglas)) {
    if (!NIVELES.includes(nivel)) {
      throw new ErrorConfiguracion(`En ${donde}, la regla "${regla}" debe ser "error", "advertencia" o "apagada".`);
    }
  }
  try {
    config.ignorarRegex = config.ignorar.map((patron) => new RegExp(patron, 'u'));
  } catch (error) {
    throw new ErrorConfiguracion(`En ${donde}, un patrón de "ignorar" no es válido: ${error.message}`);
  }
  return config;
}
