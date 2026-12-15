// Línea de comandos. bin/pulcro.js la ejecuta; las pruebas la llaman directo.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { generarChangelog } from './changelog.js';
import { cargarConfiguracion, ErrorConfiguracion } from './configuracion.js';
import { formatoGithub, formatoJson, formatoTexto } from './formato.js';
import { commitsDelRango, desinstalarHook, ErrorGit, instalarHook } from './git.js';
import { REGLAS } from './reglas.js';
import { revisar, validarReglas } from './revisar.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

const AYUDA = `pulcro ${VERSION}: revisa mensajes de commit en español.

Uso:
  pulcro [archivo]             Revisa el mensaje de un archivo (lo usa el hook commit-msg).
  pulcro -m "feat: agrega x"   Revisa un mensaje escrito en la línea de comandos.
  echo "fix: …" | pulcro       Revisa un mensaje que llega por la entrada estándar.
  pulcro rango <desde..hasta>  Revisa todos los commits de un rango, como origin/develop..HEAD.
  pulcro instalar              Instala el hook commit-msg en este repositorio.
  pulcro desinstalar           Quita el hook que instaló pulcro.
  pulcro changelog [rango]     Escribe un CHANGELOG en español con los commits del rango.
  pulcro reglas                Lista las reglas y su nivel.

Opciones:
  -m, --mensaje <texto>   Mensaje a revisar.
  -c, --config <ruta>     Archivo de configuración (por defecto .pulcro.json).
  -f, --formato <tipo>    texto, json o github (anotaciones para GitHub Actions).
      --estricto          Las advertencias también hacen fallar la revisión.
      --sin-color         Sin colores.
      --forzar            Con instalar: reemplaza un hook commit-msg que no es de pulcro.
      --todo              Con changelog: incluye docs, pruebas y mantenimiento.
      --titulo <texto>    Con changelog: título de la versión, como "0.2.0 (2027-01-10)".
  -h, --ayuda             Muestra esta ayuda.
  -v, --version           Muestra la versión.

Más información: https://github.com/victorbarrera1/pulcro`;

const OPCIONES = {
  mensaje: { type: 'string', short: 'm' },
  config: { type: 'string', short: 'c' },
  formato: { type: 'string', short: 'f' },
  estricto: { type: 'boolean' },
  'sin-color': { type: 'boolean' },
  forzar: { type: 'boolean' },
  todo: { type: 'boolean' },
  titulo: { type: 'string' },
  ayuda: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
};

const COMANDOS = new Set(['revisar', 'rango', 'instalar', 'desinstalar', 'changelog', 'reglas']);
const FORMATOS = new Set(['texto', 'json', 'github']);

class ErrorUso extends Error {}

function leerEntrada() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function imprimirResultados(resultados, opciones, salida) {
  const formato = opciones.formato ?? (process.env.GITHUB_ACTIONS === 'true' ? 'github' : 'texto');
  if (!FORMATOS.has(formato)) throw new ErrorUso(`El formato "${formato}" no existe. Usa texto, json o github.`);
  if (formato === 'json') {
    salida.out(formatoJson(resultados));
    return;
  }
  const color = !opciones['sin-color'] && !process.env.NO_COLOR && salida.esTerminal;
  if (formato === 'github') {
    const anotaciones = formatoGithub(resultados);
    if (anotaciones) salida.out(anotaciones);
  }
  salida.out(formatoTexto(resultados, { color }));
}

function codigoSalida(resultados, estricto) {
  const falla = resultados.some(({ resultado }) => resultado.errores > 0 || (estricto && resultado.advertencias > 0));
  return falla ? 1 : 0;
}

/** Ejecuta la CLI. Devuelve el código de salida; no llama a process.exit. */
export function ejecutar(argv, salida = consola()) {
  try {
    return ejecutarComando(argv, salida);
  } catch (error) {
    if (error instanceof ErrorUso || error instanceof ErrorConfiguracion || error instanceof ErrorGit) {
      salida.err(`pulcro: ${error.message}`);
      return 2;
    }
    throw error;
  }
}

function ejecutarComando(argv, salida) {
  let valores;
  let posicionales;
  try {
    ({ values: valores, positionals: posicionales } = parseArgs({ args: argv, options: OPCIONES, allowPositionals: true }));
  } catch (error) {
    throw new ErrorUso(`${error.message.replace(/\. To specify.*$/s, '')}. Usa --ayuda para ver las opciones.`);
  }
  if (valores.ayuda) {
    salida.out(AYUDA);
    return 0;
  }
  if (valores.version) {
    salida.out(VERSION);
    return 0;
  }
  const comando = COMANDOS.has(posicionales[0]) ? posicionales.shift() : 'revisar';
  const carpeta = salida.carpeta ?? process.cwd();

  if (comando === 'instalar') {
    const ruta = instalarHook(carpeta, { forzar: valores.forzar });
    salida.out(`Hook commit-msg instalado en ${ruta}.`);
    return 0;
  }
  if (comando === 'desinstalar') {
    salida.out(desinstalarHook(carpeta) ? 'Hook commit-msg quitado.' : 'No había un hook de pulcro instalado.');
    return 0;
  }

  const { config } = cargarConfiguracion(carpeta, valores.config);
  validarReglas(config);

  if (comando === 'reglas') {
    for (const regla of REGLAS) {
      const nivel = config.reglas[regla.id] ?? regla.nivel;
      salida.out(`${regla.id.padEnd(26)} ${nivel.padEnd(12)} ${regla.descripcion}`);
    }
    return 0;
  }
  if (comando === 'changelog') {
    const rango = posicionales[0] ?? 'HEAD';
    const texto = generarChangelog(commitsDelRango(rango, carpeta), { titulo: valores.titulo, todo: valores.todo });
    salida.out(texto || 'No hay cambios que anotar en ese rango.');
    return 0;
  }
  if (comando === 'rango') {
    if (!posicionales[0]) throw new ErrorUso('Falta el rango, por ejemplo: pulcro rango origin/develop..HEAD');
    const resultados = commitsDelRango(posicionales[0], carpeta)
      .filter((commit) => commit.padres.length < 2)
      .map((commit) => ({ commit: commit.hash, resultado: revisar(commit.mensaje, config) }));
    imprimirResultados(resultados, valores, salida);
    return codigoSalida(resultados, valores.estricto);
  }

  // revisar
  let texto;
  let archivo = null;
  if (valores.mensaje !== undefined) {
    texto = valores.mensaje;
  } else if (posicionales[0]) {
    archivo = posicionales[0];
    try {
      texto = readFileSync(archivo, 'utf8');
    } catch (error) {
      throw new ErrorUso(`No pude leer ${archivo}: ${error.code === 'ENOENT' ? 'no existe' : error.message}`);
    }
  } else if (!salida.entradaEsTerminal) {
    texto = salida.leerEntrada();
  } else {
    salida.out(AYUDA);
    return 2;
  }
  const resultados = [{ resultado: revisar(texto, config) }];
  imprimirResultados(resultados, valores, salida);
  const codigo = codigoSalida(resultados, valores.estricto);
  if (codigo !== 0 && archivo && /COMMIT_EDITMSG$/.test(archivo)) {
    salida.err('\nTu mensaje quedó guardado. Para corregirlo sin escribirlo de nuevo:\n  git commit -e -F .git/COMMIT_EDITMSG');
  }
  return codigo;
}

function consola() {
  return {
    out: (texto) => process.stdout.write(`${texto}\n`),
    err: (texto) => process.stderr.write(`${texto}\n`),
    esTerminal: Boolean(process.stdout.isTTY),
    entradaEsTerminal: Boolean(process.stdin.isTTY),
    leerEntrada,
  };
}
