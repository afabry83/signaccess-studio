import hashlib,json,urllib.request

def install(data,items,media,save,lock):
    files={}
    for name,(size,digest) in ASSETS.items():
        path=data/name
        if path.exists():
            raw=path.read_bytes()
        else:
            with urllib.request.urlopen("https://www.gianasso.it/signstudio/"+name,timeout=45) as response:
                raw=response.read(size+1)
        if name.endswith('.js'):raw=raw.replace(b'\r',b'').replace(b'\n',b'\r\n')
        if len(raw)!=size or hashlib.sha256(raw).hexdigest()!=digest:
            raise ValueError("Example changed. No files replaced.")
        files[name]=raw
    lessons=json.JSONDecoder().raw_decode(files.pop("browser-demo.js").decode().split("=",1)[1])[0]
    with lock:
        for name,raw in files.items():
            path=data/name
            if not path.exists():
                with path.open("xb") as f:
                    f.write(raw)
            media.setdefault(path.stem,path)
        for obj in lessons:
            if obj["id"] in items:continue
            save(dict(id=obj["id"],filename=obj["url"],source="sample",favorite=False,
                collection=obj.get("collection",""),title=obj["title"],notes=obj.get("notes",[]),
                segments=obj["segments"],text=" ".join(s["text"] for s in obj["segments"]),
                status="completed",model="iris.5.glance"))

ASSETS = {'browser-demo.js': (17113, '3902bf2280c334eb4afcc7a8d811b472d83b7cdbe32e75503983870c39133eef'), 'form-workshop.mp4': (958345, '1a695f8d9b25b94021e95c87b1c4561aadd141ffb2f0b94bea11e4a4d06b53cf'), 'full-1.mp4': (11063754, '145a55add66819916a53309e2598cddc0ac85de9d456c84a6ee2080cbc7a0356'), 'full-2.mp4': (46010884, '6be92f809f9e159aa48a8957efabe6dab1b2b622a96f15703a792e8802e6e8b1'), 'review-asl-1.mp4': (2434730, '176cf75694d96ec0c1ef6871bfacf2c8260dc05d5b22cd7592fd74c73b7f5f2f'), 'review-asl-2.mp4': (1834849, 'e14236e876a6486ae7c0c097c42d19e58dc8fe670957fc588338d7b22cc169ee'), 'wifi-connection.mp4': (1384256, '0ba7337c4949c3e2623d211b0653b25ae5355fbc9822b12adb98eca03eeba01c'), 'wifi-support.mp4': (2038476, '1ba1ca2abb0ffd732b20ff5a4d75d58972d7c4a458c7a1c86a331e16cca4bce8')}
