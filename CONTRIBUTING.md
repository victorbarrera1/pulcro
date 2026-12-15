# Cómo contribuir

¡Gracias por querer ayudar! Esta guía explica cómo está organizado el repositorio.

## Preparar el entorno

Necesitas Node 20 o más nuevo. No hay dependencias que instalar.

```bash
git clone https://github.com/victorbarrera1/pulcro.git
cd pulcro
npm test
node bin/pulcro.js instalar   # el proyecto revisa sus propios commits
```

## Ramas (git flow)

- `main`: lo publicado. Cada versión tiene su tag `vX.Y.Z`.
- `develop`: la próxima versión. Los PR van contra esta rama.
- `feature/<tema>`: una rama por cambio, creada desde `develop`.
- `release/X.Y.Z`: prepara una versión (número y CHANGELOG); se une a `main` y de vuelta a `develop`.
- `hotfix/X.Y.Z`: corrige algo urgente desde `main`.

Las ramas se unen con `git merge --no-ff` para que el historial muestre cada funcionalidad completa.

## Commits

Usamos el formato que revisa `pulcro`: `tipo(ámbito): descripción`, en español, con el verbo en presente.

- Un commit trata un solo tema. Si el mensaje necesita «y» para describir dos cosas, son dos commits.
- Haz el commit apenas esa parte funcione y pasen las pruebas.
- Separa código, pruebas, documentación y formato en commits distintos.
- Los ámbitos permitidos están en [`.pulcro.json`](.pulcro.json).

## Agregar un verbo

Si `pulcro` no reconoce un verbo común, agrégalo a la lista `REGULARES` de [`src/verbos.js`](src/verbos.js). Si es irregular, agrega sus formas en `IRREGULARES`, y suma un caso en `test/verbos.test.js`.

## Reportar un falso positivo

Abre un issue con el mensaje exacto, lo que dijo `pulcro` y lo que esperabas. Preferimos callar ante la duda: una regla que molesta sin razón es peor que una que deja pasar algo.

## Regenerar el GIF del README

```bash
pip install pillow
npm run demo
```
