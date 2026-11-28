"""Lectura estática de un APK: manifiesto binario (AXML) y tablas de cadenas/tipos de los .dex.
No ejecuta nada del APK. Uso: python3 -I apkread.py <apk> <carpeta_salida>"""
import json
import struct
import sys
import zipfile
from collections import Counter
from pathlib import Path


def uleb128(buf, off):
    result = shift = 0
    while True:
        b = buf[off]
        off += 1
        result |= (b & 0x7F) << shift
        if b < 0x80:
            return result, off
        shift += 7


def mutf8(buf, off):
    end = buf.index(0, off)
    return buf[off:end].decode('utf-8', errors='replace')


def dex_tables(data):
    string_ids_size, string_ids_off, type_ids_size, type_ids_off = struct.unpack_from('<IIII', data, 0x38)
    strings = []
    for i in range(string_ids_size):
        (sdo,) = struct.unpack_from('<I', data, string_ids_off + 4 * i)
        _, p = uleb128(data, sdo)
        strings.append(mutf8(data, p))
    types = []
    for i in range(type_ids_size):
        (idx,) = struct.unpack_from('<I', data, type_ids_off + 4 * i)
        types.append(strings[idx])
    return strings, types


# ---------- AXML ----------
def axml(data):
    """Devuelve una lista de (evento, nombre, atributos) del manifiesto binario."""
    pos = 8
    strings = []
    resource_ids = []
    events = []
    while pos < len(data):
        ctype, hsize, csize = struct.unpack_from('<HHI', data, pos)
        if ctype == 0x0001:  # string pool
            count, _styles, flags, s_start, _ = struct.unpack_from('<IIIII', data, pos + 8)
            utf8 = bool(flags & 0x100)
            offs = struct.unpack_from(f'<{count}I', data, pos + 28)
            base = pos + s_start
            for o in offs:
                p = base + o
                if utf8:
                    n = data[p]
                    p += 2 if n & 0x80 else 1
                    ln = data[p]
                    if ln & 0x80:
                        ln = ((ln & 0x7F) << 8) | data[p + 1]
                        p += 2
                    else:
                        p += 1
                    strings.append(data[p:p + ln].decode('utf-8', errors='replace'))
                else:
                    ln = struct.unpack_from('<H', data, p)[0]
                    p += 2
                    if ln & 0x8000:
                        ln = ((ln & 0x7FFF) << 16) | struct.unpack_from('<H', data, p)[0]
                        p += 2
                    strings.append(data[p:p + 2 * ln].decode('utf-16le', errors='replace'))
        elif ctype == 0x0180:
            resource_ids = list(struct.unpack_from(f'<{(csize - 8) // 4}I', data, pos + 8))
        elif ctype == 0x0102:  # start element
            _ns, name, attr_start, attr_size, attr_count = struct.unpack_from('<iiHHH', data, pos + 16)
            attrs = {}
            a = pos + 16 + attr_start
            for k in range(attr_count):
                _ans, aname, araw, _sz, _r, dtype, dval = struct.unpack_from('<iiiHBBI', data, a + k * attr_size)
                key = strings[aname] if 0 <= aname < len(strings) and strings[aname] else f'res:{resource_ids[aname]:#x}' if aname < len(resource_ids) else str(aname)
                if araw >= 0:
                    v = strings[araw]
                elif dtype == 0x03:
                    v = strings[dval]
                elif dtype == 0x12:
                    v = dval != 0
                elif dtype in (0x10, 0x11):
                    v = dval
                elif dtype == 0x01:
                    v = f'@{dval:#x}'
                else:
                    v = dval
                attrs[key] = v
            events.append(('start', strings[name], attrs))
        elif ctype == 0x0103:
            name = struct.unpack_from('<i', data, pos + 20)[0]
            events.append(('end', strings[name], {}))
        pos += csize if csize else hsize
    return events


def manifest_summary(events):
    out = {'permissions': [], 'components': [], 'meta': [], 'queries': [], 'features': []}
    stack = []
    for ev, name, a in events:
        if ev == 'end':
            if stack:
                stack.pop()
            continue
        stack.append((name, a))
        if name == 'manifest':
            out['package'] = a.get('package')
            out['versionName'] = a.get('versionName')
            out['versionCode'] = a.get('versionCode')
        elif name == 'uses-sdk':
            out['sdk'] = {k: v for k, v in a.items() if 'Sdk' in k}
        elif name in ('uses-permission', 'uses-permission-sdk-23'):
            out['permissions'].append(a.get('name'))
        elif name == 'uses-feature':
            out['features'].append(a.get('name'))
        elif name in ('activity', 'service', 'receiver', 'provider', 'activity-alias'):
            out['components'].append({'kind': name, 'name': a.get('name'), 'exported': a.get('exported'), 'permission': a.get('permission'),
                                      'foregroundServiceType': a.get('foregroundServiceType'), 'authorities': a.get('authorities'), 'actions': []})
        elif name == 'action' and out['components'] and any(s[0] == 'intent-filter' for s in stack):
            out['components'][-1]['actions'].append(a.get('name'))
        elif name == 'meta-data':
            parent = stack[-2][0] if len(stack) > 1 else ''
            out['meta'].append({'in': parent, 'name': a.get('name'), 'value': a.get('value')})
        elif name == 'package' and any(s[0] == 'queries' for s in stack):
            out['queries'].append(a.get('name'))
    return out


def main(apk, outdir):
    out = Path(outdir)
    out.mkdir(parents=True, exist_ok=True)
    z = zipfile.ZipFile(apk)
    man = manifest_summary(axml(z.read('AndroidManifest.xml')))
    (out / 'manifest.json').write_text(json.dumps(man, indent=1, ensure_ascii=False))
    all_strings, all_types = set(), set()
    for n in sorted(x for x in z.namelist() if x.startswith('classes') and x.endswith('.dex')):
        s, t = dex_tables(z.read(n))
        all_strings.update(s)
        all_types.update(t)
    (out / 'strings.txt').write_text('\n'.join(sorted(x.replace('\n', '\\n') for x in all_strings)))
    classes = sorted(t[1:-1].replace('/', '.') for t in all_types if t.startswith('L') and t.endswith(';'))
    (out / 'classes.txt').write_text('\n'.join(classes))
    pkgs = Counter('.'.join(c.split('.')[:3]) for c in classes)
    (out / 'packages.txt').write_text('\n'.join(f'{n}\t{p}' for p, n in pkgs.most_common()))
    print(json.dumps({'package': man.get('package'), 'version': man.get('versionName'), 'strings': len(all_strings), 'classes': len(classes),
                      'permissions': len(man['permissions']), 'components': len(man['components'])}))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
