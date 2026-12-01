"""Lee la pantalla del teléfono (uiautomator dump) y encuentra un texto: dónde tocarlo o si está.

Uso: python3 ui.py donde "Texto" ui.xml   → imprime «x y» del centro (sale con 1 si no está)
     python3 ui.py hay "Texto" ui.xml     → sale con 0 si está, 1 si no
Compara sin mayúsculas ni acentos y con el texto completo, o con la etiqueta de accesibilidad (content-desc).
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


if __name__ == '__main__':
    mode, text, path = sys.argv[1:4]
    spot = find(text, path)
    if mode == 'donde' and spot:
        print(*spot)
    sys.exit(0 if spot else 1)
