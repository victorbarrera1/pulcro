# pulcro ✍️

**Mensajes de commit en español, bien escritos.**
Revisa el formato `tipo(ámbito): descripción` de [Conventional Commits](https://www.conventionalcommits.org/es/) y, además, lo que ningún otro linter mira: que el verbo esté en presente y no en pasado («agrega», no «agregado»), que cada commit trate un solo tema, que las palabras lleven su tilde y que la descripción diga algo. Te propone el mensaje corregido. CLI, hook de git, pre-commit y GitHub Action, sin dependencias.

[![pruebas](https://github.com/victorbarrera1/pulcro/actions/workflows/pruebas.yml/badge.svg)](https://github.com/victorbarrera1/pulcro/actions/workflows/pruebas.yml)
[![licencia MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
![node](https://img.shields.io/badge/node-20%2B-green)

![demo de pulcro en la terminal](docs/demo.gif)

```bash
npx github:victorbarrera1/pulcro -m "feat: agregado el login."
```

Eso es todo: sin instalar nada más que Node. `pulcro` todavía no está publicado en npm, así que por ahora se usa directo desde GitHub.

> *English summary below.*

## ¿Por qué?

[commitlint](https://commitlint.js.org) revisa la forma del mensaje, pero no entiende español. Por eso pasan cosas como `feat: Agregado el login.`, `fix: corregí el cálculo`, `chore: cambios` o `fix: actualizacion de dependencias y arreglo del menu`, que cumplen el formato y se leen mal en el historial y en el CHANGELOG.

`pulcro` conoce la conjugación de cerca de 190 verbos comunes en commits, así que distingue «agrega» de «agregado», «agregué», «agregando» y «actualización», y te dice cómo dejarlo.

- **Errores y sugerencias en español**, escritos para equipos hispanohablantes, no traducidos.
- **Te propone el mensaje corregido** con todos los arreglos seguros juntos.
- **Sin dependencias**: un paquete pequeño que corre con `npx` en cualquier lado.
- **Configurable**: tipos, ámbitos, largo, presente o infinitivo, y el nivel de cada regla.

## Instalación

**Hook de git** (revisa cada commit antes de que se guarde):

```bash
npx github:victorbarrera1/pulcro instalar
```

**Como dependencia del proyecto**, para que todo el equipo use la misma versión:

```bash
npm install --save-dev github:victorbarrera1/pulcro && npx pulcro instalar
```

**Con [pre-commit](https://pre-commit.com)**:

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/victorbarrera1/pulcro
    rev: v0.1.0
    hooks:
      - id: pulcro
```

Y luego `pre-commit install --hook-type commit-msg`.

**En GitHub Actions** (revisa todos los commits de cada PR y marca los errores en el PR):

```yaml
# .github/workflows/commits.yml
name: commits
on: [pull_request]
jobs:
  revisar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: victorbarrera1/pulcro@v0.1.0
```

La acción acepta `rango`, `config` y `estricto: 'true'` (las advertencias también fallan).

## Uso

```bash
pulcro -m "fix: corrige el redondeo"   # revisa un mensaje
pulcro .git/COMMIT_EDITMSG             # revisa un archivo (así lo llama el hook)
git log -1 --format=%B | pulcro        # o por la entrada estándar
pulcro rango origin/develop..HEAD      # revisa todos los commits de tu rama
pulcro changelog v0.1.0..HEAD --titulo "0.2.0"   # CHANGELOG en español
pulcro reglas                          # lista las reglas y su nivel
```

Opciones: `--estricto`, `--formato texto|json|github`, `--config <ruta>`, `--sin-color`. Sale con código `0` si no hay errores, `1` si los hay y `2` si el comando o la configuración están mal.

## Reglas

| Regla | Nivel | Qué revisa |
| --- | --- | --- |
| `formato` | error | El encabezado tiene la forma `tipo(ámbito): descripción`. |
| `espacio-tras-dos-puntos` | error | Un espacio después de `:`. |
| `tipo-minuscula` | error | `fix`, no `Fix`. |
| `tipo-valido` | error | El tipo está permitido; si no, sugiere el más parecido (`arreglo` → `fix`). |
| `ambito-vacio` | error | Nada de `feat(): …`. |
| `ambito-obligatorio` | apagada | Todo commit lleva ámbito. |
| `ambito-valido` | error | El ámbito está en tu lista `ambitos`, si la definiste. |
| `descripcion-vacia` | error | Hay algo después de los dos puntos. |
| `modo-verbal` | error | El verbo va en presente («agrega») o infinitivo («agregar»), no en participio, pasado ni gerundio. |
| `empieza-con-verbo` | advertencia | «actualiza dependencias», no «actualización de dependencias». |
| `idioma` | advertencia | La descripción está en español. |
| `descripcion-vaga` | advertencia | Nada de `chore: cambios` o `fix: arreglos`. |
| `un-solo-tema` | advertencia | Dos acciones unidas con «y» («agrega X y corrige Y») van en dos commits. |
| `descripcion-minuscula` | advertencia | Empieza con minúscula, salvo siglas y nombres como «GitHub». |
| `descripcion-punto-final` | error | Sin punto al final. |
| `tildes` | advertencia | «configuración», «código», «menú». El código entre `` ` `` no se toca. |
| `encabezado-largo` | error | Máximo 72 caracteres. |
| `cuerpo-separado` | error | Una línea en blanco entre el encabezado y el cuerpo. |
| `cuerpo-largo-linea` | advertencia | Líneas del cuerpo de hasta 100 caracteres (los enlaces no cuentan). |

Los merges, los `Revert "…"` de git y los `fixup!` se ignoran.

## Configuración

Crea un `.pulcro.json` en la raíz del repositorio, o una clave `"pulcro"` en tu `package.json`. Todo es opcional:

```json
{
  "tipos": ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"],
  "ambitos": ["api", "web", "deps"],
  "modoVerbal": "presente",
  "largoEncabezado": 72,
  "largoLineaCuerpo": 100,
  "ignorar": ["^WIP"],
  "reglas": {
    "ambito-obligatorio": "error",
    "tildes": "apagada"
  }
}
```

- `modoVerbal`: `"presente"` (agrega), `"infinitivo"` (agregar) o `"cualquiera"` (los dos, pero nunca pasado).
- `reglas`: cada una puede ser `"error"`, `"advertencia"` o `"apagada"`.
- `ignorar`: expresiones regulares; los commits cuyo encabezado coincida no se revisan.

## Desde JavaScript

```js
import { revisar } from 'pulcro';

const resultado = revisar('feat: agregado el login', { modoVerbal: 'presente' });
resultado.errores;     // 1
resultado.sugerencia;  // 'feat: agrega el login'
```

## Contribuir

Las ideas, los verbos que falten y los falsos positivos son bienvenidos: abre un [issue](https://github.com/victorbarrera1/pulcro/issues) o lee [CONTRIBUTING.md](CONTRIBUTING.md). El proyecto se revisa a sí mismo: cada commit de este repositorio pasa por `pulcro`.

## English summary

`pulcro` is a zero-dependency commit message linter for teams that write commits in Spanish. Besides the Conventional Commits format (`type(scope): description`), it checks Spanish grammar that generic linters miss: verb tense (present "agrega" instead of past participle "agregado" or preterite "agregué"), nouns used instead of verbs, two changes joined with "y" in one commit, missing accents, and vague messages. It proposes a corrected header, and ships as a CLI (`npx github:victorbarrera1/pulcro` until it is on npm), a git `commit-msg` hook, a pre-commit hook and a GitHub Action. MIT licensed.

## Licencia

[MIT](LICENSE) © Víctor Barrera
