"""Allowlist-only judge build without personal media."""
from pathlib import Path
import json, zipfile
files='Start.cmd screenshots/home.png screenshots/signpoint.png screenshots/signform.png README.md JUDGES.md studio.py demo_loader.py judge.py iris.py index.html style.css app.js actions.js reader.html'.split()
target=Path('SignAccess-Studio.zip')
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for name in files:
        z.write(name,name)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert set(z.namelist())==set(files)
    assert all(b's8k_sk_' not in z.read(n) for n in z.namelist())
    print('ZIP verified',target.stat().st_size)
