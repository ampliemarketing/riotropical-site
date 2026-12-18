"""Gera site/*.html a partir de pages/*.html + pages/_head.html.

Cada arquivo em pages/ começa com 2 linhas:  @@<título>  e  @@<descrição>
seguidas do <body>. O <head> compartilhado fica em pages/_head.html.
Uso (na raiz do repositório):  python3 tools/build.py
"""
import html
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
head = (ROOT / "pages" / "_head.html").read_text()

for p in sorted((ROOT / "pages").glob("*.html")):
    if p.name.startswith("_"):
        continue
    lines = p.read_text().split("\n")
    titulo, descricao = lines[0][2:], lines[1][2:]
    h = head.replace("__TITLE__", html.escape(titulo)).replace("__DESC__", html.escape(descricao))
    if p.stem == "gestao":  # área restrita não deve ser indexada
        h = h.replace('<meta name="theme-color"', '<meta name="robots" content="noindex,nofollow">\n<meta name="theme-color"')
    (ROOT / "site" / p.name).write_text(h + "\n".join(lines[2:]))
    print("ok", p.name)
