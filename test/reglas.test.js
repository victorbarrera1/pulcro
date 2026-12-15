import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { revisar } from '../src/revisar.js';

const reglas = (mensaje, config) => revisar(mensaje, config).problemas.map((p) => p.regla);

describe('mensajes correctos', () => {
  for (const mensaje of [
    'feat(login): agrega el inicio con Google',
    'fix: corrige el redondeo del IVA',
    'docs(readme): explica la instalación en Windows',
    'refactor(api)!: renombra el campo rut a rutCliente',
    'chore: actualiza dependencias de desarrollo',
    'test: cubre el caso del RUT con K',
    'fix: usa `Intl.NumberFormat` para los montos',
  ]) {
    test(mensaje, () => assert.deepEqual(reglas(mensaje), []));
  }
});

test('ignora merges, reverts de git y fixups', () => {
  for (const mensaje of ["Merge branch 'feature/x' into develop", 'Revert "feat: agrega x"', 'fixup! feat: agrega x']) {
    assert.equal(revisar(mensaje).ignorado, true, mensaje);
  }
});

test('un mensaje vacío es un error', () => {
  const r = revisar('# solo comentarios\n');
  assert.equal(r.errores, 1);
  assert.equal(r.problemas[0].regla, 'mensaje-vacio');
});

test('formato: pide un tipo cuando no hay', () => {
  const [problema] = revisar('Agrega el login').problemas;
  assert.equal(problema.regla, 'formato');
  assert.match(problema.sugerencia, /feat: agrega el login/);
});

test('espacio-tras-dos-puntos', () => {
  assert.deepEqual(reglas('fix:corrige x'), ['espacio-tras-dos-puntos']);
  assert.deepEqual(reglas('fix:  corrige x'), ['espacio-tras-dos-puntos']);
});

test('tipo-minuscula no repite tipo-valido si el tipo existe', () => {
  assert.deepEqual(reglas('Fix: corrige x'), ['tipo-minuscula']);
});

test('tipo-valido sugiere el tipo más parecido o el sinónimo', () => {
  assert.match(revisar('feet: agrega x').problemas[0].sugerencia, /«feat»/);
  assert.match(revisar('arreglo: corrige x').problemas[0].sugerencia, /«fix»/);
  assert.match(revisar('documentación: corrige x').problemas[0].sugerencia, /«docs»/);
});

test('ámbitos: vacío, obligatorio y lista permitida', () => {
  assert.deepEqual(reglas('feat(): agrega x'), ['ambito-vacio']);
  assert.deepEqual(reglas('feat: agrega x', { reglas: { 'ambito-obligatorio': 'error' } }), ['ambito-obligatorio']);
  const config = { ambitos: ['api', 'web'] };
  assert.deepEqual(reglas('feat(api,web): agrega x', config), []);
  assert.deepEqual(reglas('feat(app): agrega x', config), ['ambito-valido']);
});

test('descripción vacía', () => {
  assert.deepEqual(reglas('feat: '), ['descripcion-vacia']);
});

test('modo-verbal: participio, pretérito y gerundio son errores', () => {
  for (const [mensaje, propuesta] of [
    ['feat: agregado el login', 'feat: agrega el login'],
    ['fix: corregí el cálculo', 'fix: corrige el cálculo'],
    ['fix: corregi el calculo', 'fix: corrige el calculo'],
    ['docs: actualizando el README', 'docs: actualiza el README'],
  ]) {
    const r = revisar(mensaje);
    assert.deepEqual(r.problemas.map((p) => p.regla), ['modo-verbal'], mensaje);
    assert.equal(r.problemas[0].nivel, 'error');
    assert.equal(r.problemas[0].sugerencia, propuesta);
  }
});

test('modo-verbal respeta el modo infinitivo y el modo cualquiera', () => {
  assert.deepEqual(reglas('fix: corregir el cálculo'), ['modo-verbal']);
  assert.deepEqual(reglas('fix: corregir el cálculo', { modoVerbal: 'infinitivo' }), []);
  assert.deepEqual(reglas('fix: corrige el cálculo', { modoVerbal: 'infinitivo' }), ['modo-verbal']);
  assert.deepEqual(reglas('fix: corregir el cálculo', { modoVerbal: 'cualquiera' }), []);
  assert.deepEqual(reglas('fix: corregido el cálculo', { modoVerbal: 'cualquiera' }), ['modo-verbal']);
});

test('empieza-con-verbo avisa cuando empieza con sustantivo', () => {
  const r = revisar('fix: actualización de dependencias');
  assert.deepEqual(r.problemas.map((p) => p.regla), ['empieza-con-verbo']);
  assert.equal(r.problemas[0].nivel, 'advertencia');
  assert.equal(r.sugerencia, 'fix: actualiza dependencias');
  assert.deepEqual(reglas('fix: cambio de color del botón'), ['empieza-con-verbo']);
});

test('idioma avisa si la descripción está en inglés', () => {
  assert.deepEqual(reglas('feat: add login page'), ['idioma']);
  assert.deepEqual(reglas('feat: nueva vista for the users and admins'), ['idioma']);
  assert.deepEqual(reglas('feat: soporte para Python 3.13'), []);
  assert.deepEqual(reglas('feat: agrega soporte para la API'), []);
});

test('un-solo-tema avisa cuando hay dos acciones unidas con «y»', () => {
  assert.deepEqual(reglas('feat(ui): agrega el botón y corrige el menú'), ['un-solo-tema']);
  assert.deepEqual(reglas('feat: agrega pruebas y documentación'), []);
  assert.deepEqual(reglas('fix: corrige el cálculo e incluye el IVA'), ['un-solo-tema']);
});

test('descripcion-vaga', () => {
  assert.deepEqual(reglas('chore: cambios'), ['descripcion-vaga']);
  assert.deepEqual(reglas('fix: arreglos'), ['descripcion-vaga']);
});

test('descripcion-minuscula deja pasar siglas y nombres con mayúsculas internas', () => {
  assert.deepEqual(reglas('fix: Corrige x'), ['descripcion-minuscula']);
  assert.deepEqual(reglas('docs: README en inglés'), []);
  assert.deepEqual(reglas('ci: GitHub Actions en Windows'), []);
});

test('descripcion-punto-final', () => {
  assert.deepEqual(reglas('fix: corrige x.'), ['descripcion-punto-final']);
  assert.deepEqual(reglas('fix: corrige el texto de espera...'), []);
});

test('tildes avisa por cada palabra sin tilde y respeta el código', () => {
  const r = revisar('fix: corrige la configuracion del codigo');
  assert.deepEqual(r.problemas.map((p) => p.regla), ['tildes', 'tildes']);
  assert.equal(r.sugerencia, 'fix: corrige la configuración del código');
  assert.deepEqual(reglas('fix: corrige `validacion` en el formulario'), []);
  assert.deepEqual(reglas('test: valida cada opción y publica el resultado'), ['un-solo-tema']);
  assert.deepEqual(reglas('fix: acepta una fecha valida'), []);
});

test('encabezado-largo usa el largo configurado y cuenta letras con tilde como una', () => {
  const largo = `feat: agrega ${'á'.repeat(59)}`;
  assert.deepEqual(reglas(largo), []);
  assert.deepEqual(reglas(`${largo}x`), ['encabezado-largo']);
  assert.deepEqual(reglas('feat: agrega el botón', { largoEncabezado: 15 }), ['encabezado-largo']);
});

test('cuerpo: línea en blanco y largo de línea, sin contar enlaces', () => {
  assert.deepEqual(reglas('feat: agrega x\ncuerpo'), ['cuerpo-separado']);
  assert.deepEqual(reglas(`feat: agrega x\n\n${'a'.repeat(101)}`), ['cuerpo-largo-linea']);
  assert.deepEqual(reglas(`feat: agrega x\n\nVer https://example.com/${'a'.repeat(100)}`), []);
});

test('las reglas se pueden apagar o subir de nivel', () => {
  assert.deepEqual(reglas('fix: corrige la configuracion', { reglas: { tildes: 'apagada' } }), []);
  const r = revisar('fix: corrige la configuracion', { reglas: { tildes: 'error' } });
  assert.equal(r.errores, 1);
});

test('patrones propios para ignorar', () => {
  assert.equal(revisar('WIP lo que sea', { ignorar: ['^WIP'] }).ignorado, true);
});

test('la propuesta junta todos los arreglos seguros', () => {
  const r = revisar('Fix(ui):Corregida la configuracion del menu.');
  assert.equal(r.sugerencia, 'fix(ui): corrige la configuración del menú');
  assert.equal(revisar('feat: agrega x').sugerencia, null);
});

test('falla con una regla que no existe', () => {
  assert.throws(() => revisar('feat: agrega x', { reglas: { inventada: 'error' } }), /no existe/);
});
