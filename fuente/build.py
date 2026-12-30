#!/usr/bin/env python3
"""Arma el juego en un solo HTML sin internet:  python3 fuente/build.py"""
import base64, re
from pathlib import Path
F = Path(__file__).resolve().parent
SALIDA = F.parent / "famacha_ovino_grupo4_v7.html"
b64 = lambda p: base64.b64encode((F / "assets" / p).read_bytes()).decode()
leer = lambda p: (F / p).read_text(encoding="utf8")
css = leer("css/app.css") + leer("css/agua.css")
css = css.replace("@@rubik@@", "data:font/woff2;base64," + b64("fuentes/rubik-latin-wght-normal.woff2")).replace("@@figtree@@", "data:font/woff2;base64," + b64("fuentes/figtree-latin-wght-normal.woff2"))
js = "\n".join(leer(f"js/{n}.js") for n in ("datos", "agua", "oveja", "real", "escena", "juego"))
three = leer("js/three.min.js")
assert "</script" not in js.lower() and "</script" not in three.lower()
MIME = {".webp": "image/webp", ".mp4": "video/mp4"}
media = "\n".join(f'<script type="text/plain" id="m-{p.stem}" data-mime="{MIME[p.suffix]}">{b64(p.name)}</script>' for p in sorted((F / "assets").iterdir()) if p.suffix in MIME and not p.name.startswith("clip_"))
h = leer("index.html")
for marca, txt in (("/*@@CSS@@*/", css), ("<!--@@MEDIA@@-->", media), ("/*@@THREE@@*/", three), ("/*@@JS@@*/", js)):
    assert h.count(marca) == 1, marca
    h = h.replace(marca, txt)
h = re.sub(r"@@([\w.]+\.png)@@", lambda m: "data:image/png;base64," + b64(m[1]), h)
assert "@@" not in re.sub(r"base64,[A-Za-z0-9+/=]+", "", h), "quedó una marca sin reemplazar"
propio = css + js + leer("index.html")
externos = re.findall(r"""(?:src|href)=["']https?:|url\(["']?https?:|fetch\(|import\(|XMLHttpRequest""", propio)
assert not externos, externos
SALIDA.write_text(h, encoding="utf8")
print(SALIDA.name, f"{SALIDA.stat().st_size/1e6:.2f} MB, sin enlaces externos")
