"""Build the unsigned Tizen launcher. Signing is handled separately."""
import pathlib, zipfile, struct, zlib
root = pathlib.Path(__file__).parent
out = root / "CasaDiMieriTV-2.5.8-unsigned.wgt"
def chunk(t, d):
    return struct.pack(">I",len(d))+t+d+struct.pack(">I",zlib.crc32(t+d)&0xffffffff)
rows = []
for y in range(117):
    row = bytearray([0])
    for x in range(117):
        roof = 24 <= y <= 60 and abs(x-58) <= y-24
        walls = 36 <= x <= 80 and 55 <= y <= 91
        door = 53 <= x <= 64 and 70 <= y <= 91
        row.extend((151,215,255) if (roof or walls) and not door else (16,23,33))
    rows.append(row)
png = b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",117,117,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(b"".join(rows)))+chunk(b"IEND",b"")
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as z:
    for name in ("config.xml","index.html","main.js","splash-native-1080p.jpg"):
        z.write(root/"tizen"/name,name)
    z.writestr("icon.png",png)
print(out)
