"""
TabBar 图标生成器
运行方式: python gen_icons.py
输出: images/ 目录下 8 个 81x81 占位 PNG
"""
import struct, zlib, os

def create_png(width, height, r, g, b, a=255):
    raw = b''
    for _ in range(height):
        raw += b'\x00'
        for _ in range(width):
            raw += bytes([r, g, b, a])
    def chunk(ct, d):
        c = ct + d
        return struct.pack('>I', len(d)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')

BASE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(BASE, 'images')
os.makedirs(IMG, exist_ok=True)

# 未选中: 灰蓝 #7b8da6,  选中: 金色 #c8a55e
inactive = (0x7b, 0x8d, 0xa6)
active   = (0xc8, 0xa5, 0x5e)

icons = {
    'tab-groups':   inactive, 'tab-groups-a':   active,
    'tab-schedule': inactive, 'tab-schedule-a': active,
    'tab-info':     inactive, 'tab-info-a':     active,
    'tab-my':       inactive, 'tab-my-a':       active,
}

for name, (r, g, b) in icons.items():
    path = os.path.join(IMG, f'{name}.png')
    with open(path, 'wb') as f:
        f.write(create_png(81, 81, r, g, b))
    print(f'✅ {path}')

print('\nDone! 把 images/ 目录拖进微信开发者工具即可。')
