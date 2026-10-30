# Shrinks a model file from Meshy (or anywhere) for the web: every texture is resized to at most --size pixels and
# saved as JPEG (or PNG if it has transparency), and the metal/roughness texture can be dropped, since the game uses
# its own material settings. Mesh, rig and animations are kept as they are.
# Usage: python3 tools/models/shrink_glb.py in.glb out.glb [--size 1024] [--keep-mr]
import io, json, struct, sys
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
src, dst = args[0], args[1]
size = int(sys.argv[sys.argv.index('--size') + 1]) if '--size' in sys.argv else 1024
keep_mr = '--keep-mr' in sys.argv

data = open(src, 'rb').read()
jlen = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + jlen])
bin_start = 20 + jlen + 8
binary = data[bin_start:bin_start + struct.unpack('<I', data[20 + jlen:24 + jlen])[0]]
views = gltf['bufferViews']
chunks = [binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]

if not keep_mr:   # unhook the metal/roughness texture; the image itself is dropped below if nothing else uses it
    for m in gltf.get('materials', []):
        m.get('pbrMetallicRoughness', {}).pop('metallicRoughnessTexture', None)
used = set()
for m in gltf.get('materials', []):
    for k, v in list(m.items()) + list(m.get('pbrMetallicRoughness', {}).items()):
        if isinstance(v, dict) and 'index' in v and k.endswith('Texture'):
            used.add(gltf['textures'][v['index']]['source'])
for i, img in enumerate(gltf.get('images', [])):
    if i not in used:
        chunks[img['bufferView']] = b''
        continue
    im = Image.open(io.BytesIO(chunks[img['bufferView']]))
    im.thumbnail((size, size), Image.LANCZOS)
    out = io.BytesIO()
    if im.mode in ('RGBA', 'LA') and im.getextrema()[-1][0] < 255:
        im.save(out, 'PNG', optimize=True); img['mimeType'] = 'image/png'
    else:
        im.convert('RGB').save(out, 'JPEG', quality=88); img['mimeType'] = 'image/jpeg'
    chunks[img['bufferView']] = out.getvalue()
    print(f"image {img.get('name', i)}: {im.size[0]}x{im.size[1]}, {len(out.getvalue()) // 1024} KB")

# repack the binary chunk with every view 4-byte aligned
new_bin = bytearray()
for v, c in zip(views, chunks):
    while len(new_bin) % 4: new_bin.append(0)
    v['byteOffset'] = len(new_bin); v['byteLength'] = len(c); new_bin += c
while len(new_bin) % 4: new_bin.append(0)
gltf['buffers'] = [{'byteLength': len(new_bin)}]
js = json.dumps(gltf, separators=(',', ':')).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(new_bin)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(new_bin), 0x004E4942)); f.write(new_bin)
print(f'{src} -> {dst}: {len(data) / 1e6:.1f} MB -> {total / 1e6:.1f} MB')
