"""Gera os ícones (site e iOS) e a tela de abertura do iOS, sem dependências externas.

Uso: python3 scripts/make-icons.py
"""
import os, struct, sys, zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BG = (0x14, 0x16, 0x1f)
BODY = (0x0c, 0x0d, 0x12)
COLS = [(0xd7, 0x26, 0x3d), (0xff, 0xd5, 0), (0x1e, 0x6f, 0xf2), (0, 0xa8, 0x6b), (0xf4, 0xf4, 0xf4),
        (0xff, 0x7a, 0), (0xff, 0xd5, 0), (0x1e, 0x6f, 0xf2), (0xd7, 0x26, 0x3d)]


def render(size, logo):
    """Imagem quadrada `size` com o logo (desenho de 512 unidades) ocupando `logo` px no centro."""
    off = (size - logo) / 2
    k = 512 / logo
    rows = []
    for y in range(size):
        v = (y - off) * k
        row = bytearray(b'\x00')
        for x in range(size):
            u = (x - off) * k
            c = BG
            if 76 <= u < 436 and 76 <= v < 436:
                c = BODY
                for i in range(3):
                    for j in range(3):
                        x0, y0 = 96 + j * 110, 96 + i * 110
                        if x0 <= u < x0 + 100 and y0 <= v < y0 + 100:
                            c = COLS[i * 3 + j]
            row += bytes(c)
        rows.append(bytes(row))
    return b''.join(rows)


def png(path, size, logo):
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(render(size, logo), 9))
            + chunk(b'IEND', b''))
    with open(os.path.join(ROOT, path), 'wb') as f:
        f.write(data)
    print('ok', path)


png('icons/icon-192.png', 192, 192)
png('icons/icon-512.png', 512, 512)
assets = 'ios/App/App/Assets.xcassets'
if os.path.isdir(os.path.join(ROOT, assets)):
    png(f'{assets}/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024)
    if '--icons-only' not in sys.argv:
        for name in ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']:
            png(f'{assets}/Splash.imageset/{name}', 2732, 520)
