"""Lee la pantalla del teléfono (uiautomator dump) y encuentra un texto: dónde tocarlo o si está.

Uso: python3 ui.py donde "Texto" ui.xml   → imprime «x y» del centro (sale con 1 si no está)
     python3 ui.py hay "Texto" ui.xml     → sale con 0 si está, 1 si no
     python3 ui.py empieza "Tu monito" ui.xml → imprime la etiqueta visible que empieza así (la del monito en pantalla)
Compara sin mayúsculas ni acentos y con el texto completo, o con la etiqueta de accesibilidad (content-desc). Solo
cuenta lo que se ve: lo que quedó fuera de la pantalla (otra página de un carrusel) mide cero.
"""
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET


def norm(s: str) -> str:
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode()
    return ' '.join(s.lower().split())


def find(text: str, path: str):
    want = norm(text)
    for node in ET.parse(path).iter('node'):
        if want in (norm(node.get('text')), norm(node.get('content-desc'))):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.get('bounds')))
            if x2 > x1 and y2 > y1:
                return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def starting(prefix: str, path: str):
    want = norm(prefix)
    for node in ET.parse(path).iter('node'):
        label = node.get('content-desc') or ''
        x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.get('bounds')))
        if norm(label).startswith(want) and x2 > x1 and y2 > y1:
            return label
    return None


if __name__ == '__main__':
    mode, text, path = sys.argv[1:4]
    if mode == 'empieza':
        label = starting(text, path)
        print(label or '')
        sys.exit(0 if label else 1)
    spot = find(text, path)
    if mode == 'donde' and spot:
        print(*spot)
    sys.exit(0 if spot else 1)
