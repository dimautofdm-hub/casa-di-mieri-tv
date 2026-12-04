from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent
icon = root.parent / "mobile" / "apple-touch-icon-v3.png"
out = root / "CasaDiMieriTV-Universal-0.1.0-unsigned.wgt"
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    for name in ("config.xml", "index.html", "style.css", "main.js"):
        z.write(root / name, name)
    z.write(icon, "icon.png")
print(out)
