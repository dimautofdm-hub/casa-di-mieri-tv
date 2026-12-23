"""Build the unsigned Tizen launcher. Signing is handled separately."""
import pathlib, zipfile
root = pathlib.Path(__file__).parent
out = root / "CasaDiMieriTV-2.5.9-unsigned.wgt"
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as z:
    for name in ("config.xml","index.html","main.js","splash-native-1080p.jpg"):
        z.write(root/"tizen"/name,name)
    z.write(root/"mobile"/"apple-touch-icon-v3.png","icon.png")
print(out)
