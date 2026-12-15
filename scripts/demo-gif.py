"""Genera docs/demo.gif ejecutando comandos reales de pulcro.

Uso:  python3 scripts/demo-gif.py      (necesita Pillow: pip install pillow)

Cada comando se ejecuta de verdad con Node y su salida se dibuja en una
terminal animada, con los mismos colores que se ven en la consola.
"""

from __future__ import annotations

import os
import shlex
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent

DEMO = [
    'pulcro -m "feat: Agregado el login con Google."',
    'pulcro -m "fix(ui): corrige el botón y agrega el menu"',
    'pulcro -m "feat(login): agrega el inicio con Google"',
]

ANCHO, ALTO = 1120, 560
MARGEN, LINEA, TAM = 22, 23, 16
FONDO, TEXTO, PROMPT, GRIS = (24, 26, 33), (230, 232, 238), (126, 211, 133), (140, 146, 160)
ROJO, AMARILLO, VERDE = (240, 113, 120), (236, 196, 100), (126, 211, 133)
FUENTES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/Library/Fonts/Menlo.ttc",
    "C:/Windows/Fonts/consola.ttf",
]


def fuente() -> ImageFont.FreeTypeFont:
    for ruta in FUENTES:
        if Path(ruta).exists():
            return ImageFont.truetype(ruta, TAM)
    return ImageFont.load_default()


def ejecutar(comando: str) -> list[str]:
    args = shlex.split(comando)
    args = ["node", str(RAIZ / "bin" / "pulcro.js"), *args[1:]]
    entorno = {**os.environ, "NO_COLOR": "1", "GITHUB_ACTIONS": ""}
    r = subprocess.run(args, capture_output=True, text=True, env=entorno, cwd=RAIZ / "docs")
    return (r.stdout + r.stderr).rstrip("\n").splitlines()


def trozos(linea: str) -> list[tuple[str, tuple]]:
    """Divide una línea en partes con color, como la salida a color de la consola."""
    if linea.startswith("$ "):
        return [("$ ", PROMPT), (linea[2:], TEXTO)]
    for marca, col in (("✖", ROJO), ("⚠", AMARILLO), ("✔", VERDE)):
        if linea.startswith(marca):
            return [(marca, col), (linea[1:], TEXTO)]
    sangria = linea[: len(linea) - len(linea.lstrip())]
    cuerpo = linea.lstrip()
    for etiqueta, col in (("error", ROJO), ("aviso", AMARILLO), ("Propuesta:", VERDE), ("→", GRIS)):
        if cuerpo.startswith(etiqueta):
            resto = cuerpo[len(etiqueta):]
            regla = ""
            if resto.endswith("]") and " [" in resto:
                resto, regla = resto.rsplit(" [", 1)
                regla = " [" + regla
            return [(sangria + etiqueta, col), (resto, TEXTO), (regla, GRIS)]
    return [(linea, TEXTO)]


def cuadro(lineas: list[str], fnt, cursor: bool) -> Image.Image:
    img = Image.new("RGB", (ANCHO, ALTO), FONDO)
    d = ImageDraw.Draw(img)
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse((MARGEN + i * 22, 12, MARGEN + i * 22 + 12, 24), fill=c)
    visibles = lineas[-((ALTO - 50) // LINEA):]
    y = 44
    x = MARGEN
    for linea in visibles:
        x = MARGEN
        for texto, col in trozos(linea):
            d.text((x, y), texto, font=fnt, fill=col)
            x += fnt.getlength(texto)
        y += LINEA
    if cursor and visibles:
        d.rectangle((x + 2, y - LINEA + 3, x + 11, y - 3), fill=GRIS)
    return img


def main() -> None:
    fnt = fuente()
    cuadros: list[Image.Image] = []
    tiempos: list[int] = []
    pantalla: list[str] = []

    def agregar(cursor: bool, ms: int) -> None:
        cuadros.append(cuadro(pantalla, fnt, cursor))
        tiempos.append(ms)

    for comando in DEMO:
        salida = ejecutar(comando)
        mostrado = "npx " + comando
        pantalla.append("$ ")
        agregar(True, 500)
        for i in range(3, len(mostrado) + 1, 3):
            pantalla[-1] = "$ " + mostrado[:i]
            agregar(True, 40)
        pantalla[-1] = "$ " + mostrado
        agregar(True, 350)
        pantalla.extend(salida)
        pantalla.append("")
        agregar(False, 3200)
    pantalla.append("$ ")
    agregar(True, 2500)

    destino = RAIZ / "docs" / "demo.gif"
    destino.parent.mkdir(exist_ok=True)
    paleta = [c.quantize(colors=32, method=Image.Quantize.MEDIANCUT) for c in cuadros]
    paleta[0].save(destino, save_all=True, append_images=paleta[1:], duration=tiempos, loop=0, optimize=True)
    print(f"{destino} ({destino.stat().st_size // 1024} KB, {len(cuadros)} cuadros)")


if __name__ == "__main__":
    main()
