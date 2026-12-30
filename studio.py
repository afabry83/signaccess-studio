"""SignAccess Studio. Single-user loopback server."""
import json, mimetypes, os, re, shutil, subprocess, threading, uuid, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from base64 import b64encode
import iris
from copy import deepcopy
from math import isfinite

ROOT = Path(__file__).resolve().parent
DATA = ROOT / ".private"
DATA.mkdir(exist_ok=True)
PORT = int(os.getenv("STUDIO_PORT", "18972"))
HOST = f"127.0.0.1:{PORT}"
LOCK = threading.RLock()
media = {}
items = {}
running = set()
JUDGE=False
def frame_times(path):
    if not shutil.which("ffprobe"):
        return []
    # Presentation timestamps, including variable frame rates and B frames.
    result=subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-show_entries",
        "packet=pts_time","-of","csv=p=0",str(path)],capture_output=True,timeout=25)
    return sorted({float(x) for x in result.stdout.splitlines() if re.fullmatch(rb"[0-9]+[.][0-9]+",x)})


def cue_range(item, data, exclude=None):
    a,b,duration=(data.get(k) for k in ("start","end","duration"))
    if not all(type(v) in (float,int) and isfinite(v) for v in (a,b,duration)):
        raise ValueError("Invalid subtitle times.")
    a,b=round(a,3),round(b,3)
    if not 0<=a<b<=duration:
        raise ValueError("Start must precede end and both must be inside the video.")
    if any(s is not exclude and s["start"]<b and s["end"]>a for s in item["segments"]):
        raise ValueError("Overlapping subtitles. Shorten the interval or edit the existing subtitle.")
    return a,b

def revise(item, d):
    if item.get("revision",0)!=d.get("revision",0):
        raise ValueError("Transcript changed. Reload before editing.")
    revised=deepcopy(item)
    segments=revised["segments"]
    removed=revised.setdefault("deleted",[])
    action=d["action"]
    revised.setdefault("original",item.get("text",""))
    if action=="confirm":
        if len(segments)!=len(d["lines"]):
            raise ValueError("Reload the transcript before confirming.")
        for seg,value in zip(segments,d["lines"]):
            if not isinstance(value,str) or not value.strip() or len(value)>5000:
                raise ValueError("Use Delete for empty subtitles. Maximum 5000 characters per subtitle.")
            seg.setdefault("original",seg["text"])
            seg["text"]=value.strip()
    else:
        source=removed if action=="restore" else segments
        if action=="add":
            if item["status"] not in ("idle","completed","failed","canceled"):
                raise ValueError("Wait for the current translation to finish.")
            seg=dict(id="manual_"+uuid.uuid4().hex,manual=True)
        else:
            seg=next(s for s in source if s["id"]==d["segment"])
        if action in ("edit","add"):
            value=d["text"].strip()
            if not value or len(value)>5000:
                raise ValueError("Enter 1 to 5000 characters.")
            a,b=cue_range(revised,d,seg)
            if action=="edit":
                seg.setdefault("original",seg["text"])
                seg.setdefault("originalStart",seg["start"])
                seg.setdefault("originalEnd",seg["end"])
            else:
                segments.append(seg)
            seg.update(start=a,end=b)
            seg["text"]=value
            segments.sort(key=lambda s:s["start"])
        elif action=="delete":
            segments.remove(seg)
            removed.append(seg)
        elif action=="restore":
            cue_range(revised,dict(start=seg["start"],end=seg["end"],duration=d["duration"]))
            removed.remove(seg)
            segments.append(seg)
            segments.sort(key=lambda s:s["start"])
        else:
            raise ValueError("Unknown subtitle action.")
    revised.update(text=" ".join(s["text"] for s in segments),confirmed=action=="confirm",
                   revision=item.get("revision",0)+1)
    save(revised)
    # Keep references held by any running comment translation.
    revised["notes"]=item["notes"]

def save(item):
    if JUDGE:
        items[item["id"]]=item
        return
    tmp = DATA / (item["id"] + ".tmp")
    tmp.write_text(json.dumps(item), encoding="utf8")
    tmp.replace(tmp.with_suffix(".review"))
    items[item["id"]] = item

def add(path, title, source="", result=None):
    key = uuid.uuid4().hex
    media[key] = path
    item = dict(id=key, title=title[:120], source=source, filename=path.name,
                favorite=False, collection="", notes=[], segments=[], status="idle")
    if result:
        complete(item, result)
    save(item)
    return key

def complete(obj, result):
    # Keep manual work if the user later translates a local video.
    manual=[s for s in obj.get("segments",[]) if s.get("manual")]
    segments=result.get("segments") or []
    if manual:
        keep=manual.copy()
        for s in segments:
            if any(s["start"]<m["end"] and s["end"]>m["start"] for m in manual):
                obj.setdefault("deleted",[]).append(s)
            else:
                keep.append(s)
        segments=sorted(keep,key=lambda s:s["start"])
        obj["revision"]=obj.get("revision",0)+1
    obj.update(status="completed", job=result.get("id"), usage=result.get("usage"),
               model=result.get("model"), text=" ".join(s["text"] for s in segments) if manual else result.get("text") or "",
               segments=segments, confirmed=False)

def thumbnail(key):
    if not shutil.which("ffmpeg"):
        return
    target = DATA / (key+".jpg")
    if target.exists():
        return
    subprocess.run(["ffmpeg","-v","error","-nostdin","-n","-ss","0.5","-i",str(media[key]),
                    "-frames:v","1","-vf","scale=640:-2",str(target)],timeout=30)

def load():
    for path in DATA.glob("*.review"):
        item = json.loads(path.read_text(encoding="utf8"))
        folder = ROOT/"video" if item["source"]=="video" else DATA
        media[item["id"]] = folder / Path(item["filename"]).name
        items[item["id"]] = item
        for note in item["notes"]:
            if note.get("clip"):
                media[note["clip"]] = DATA / (note["clip"]+".mp4")
    known = {(i["source"],i["filename"]) for i in items.values()}
    if (DATA/"wifi.mp4").exists() and ("demo","wifi.mp4") not in known:
        result = DATA/"wifi.json"
        add(DATA/"wifi.mp4","Wi-Fi · ASL test","demo",
            json.loads(result.read_text(encoding="utf-8-sig")) if result.exists() else None)
    for p in sorted((ROOT/"video").glob("*.mp4")):
        if ("video",p.name) not in known and p.is_file() and not p.is_symlink():
            add(p,p.stem,"video")
    for key in items:
        if media[key].exists():
            thumbnail(key)

def key_configured():
    try:
        return bool(iris.local_key(root=ROOT))
    except (OSError, ValueError):
        return False

def translate(key, obj, mid):
    with LOCK:
        if mid in running or obj["status"] in ("completed","uncertain"):
            raise ValueError("Check existing request before resubmitting.")
        if not (ROOT/".env").exists():
            raise ValueError("Configure .env on the server first.")
        if not 0 < media[mid].stat().st_size <= 100_000_000:
            raise ValueError("IRIS inline limit is 100 MB.")
        running.add(mid)
        job = obj.get("job")
        obj["status"] = "processing" if job else "uncertain"
        save(items[key])
    try:
        if job:
            if not re.fullmatch(r"slrtx_[\w-]+",job):
                raise ValueError("Invalid job ID")
            result = iris.request("/"+job)
        else:
            result = iris.request(payload={"model":"iris.5.glance","input":{
                "mime_type":"video/mp4","data":b64encode(media[mid].read_bytes()).decode()}})
        with LOCK:
            obj.update(job=result["id"],status=result["status"])
            if result["status"] == "completed":
                complete(obj,result)
            elif result["status"] in ("failed","canceled"):
                obj.pop("job",None)
            save(items[key])
    except (SystemExit,Exception):
        raise ValueError("IRIS unavailable. Check your job list before retrying.") from None
    finally:
        with LOCK:
            running.discard(mid)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self,data,code=200):
        raw=json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        try:
            if self.headers.get("Host")!=HOST:
                return self.reply({},403)
            route=urlsplit(self.path).path
            if route=="/favicon.ico":
                self.send_response(204)
                self.end_headers()
                return
            if route=="/api":
                with LOCK:
                    return self.reply(dict(items=[dict(i,available=media[k].exists()) for k,i in items.items()],
                        judge=JUDGE,trial=self.server.guard.info() if JUDGE and (ROOT/'.env').exists() else None,judgePort=getattr(self.server,"judge_port",None),
                        ready=not JUDGE and key_configured(),ffmpeg=not JUDGE and bool(shutil.which("ffmpeg"))))
            if route.startswith("/frames/"):
                key=route.split("/")[-1]
                if key not in items or not media[key].is_file():
                    return self.reply({},404)
                return self.reply(frame_times(media[key]))
            if route in ("/","/app.js","/actions.js","/style.css","/reader.html"):
                path=ROOT/(route[1:] or "index.html")
            else:
                kind,key=route.strip("/").split("/")
                if key not in media or kind not in ("media","poster"):
                    return self.reply({},404)
                path=media[key] if kind=="media" else DATA/(key+".jpg")
            size=path.stat().st_size
            start,end=0,size-1
            byte_range=self.headers.get("Range")
            if byte_range:
                a,b=re.fullmatch(r"bytes=(\d*)-(\d*)",byte_range).groups()
                start=int(a) if a else max(0,size-int(b))
                if b and a:
                    end=min(end,int(b))
                if start>end:
                    return self.reply({},416)
            self.send_response(206 if byte_range else 200)
            self.send_header("Content-Type",mimetypes.guess_type(path)[0] or "application/octet-stream")
            self.send_header("Content-Length",str(end-start+1))
            self.send_header("Accept-Ranges","bytes")
            self.send_header("Cache-Control","no-store")
            self.send_header("Content-Security-Policy","default-src 'self'; connect-src 'self' https://api.sign-speak.com; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'")
            if byte_range:
                self.send_header("Content-Range",f"bytes {start}-{end}/{size}")
            self.end_headers()
            with path.open("rb") as f:
                f.seek(start)
                while start<=end:
                    chunk=f.read(min(131072,end-start+1))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    start+=len(chunk)
        except (ConnectionError,TimeoutError):
            pass
        except (ValueError,AttributeError,OSError):
            self.reply({},404)

    def do_POST(self):
        if self.headers.get("Host")!=HOST or self.headers.get("Origin")!="http://"+HOST or self.headers.get("X-Studio")!="1":
            return self.reply({},403)
        if JUDGE and self.path not in ("/subtitle","/note","/edit","/confirm","/reset-demo","/live","/offer","/end-live","/speak"):
            return self.reply(dict(error="Only the limited SignTalk trial is enabled in judge mode."),403)
        if JUDGE and self.path=="/reset-demo":
            with LOCK:
                items.clear()
                items.update(deepcopy(self.server.sample_items))
            return self.reply(True)
        try:
            n=int(self.headers["Content-Length"])
            if not 0<n<=(100_000_000 if self.path=="/upload" else 2_000_000):
                raise ValueError("Invalid size. Video limit 100 MB.")
            body=self.rfile.read(n)
            if self.path=="/load-demo":
                import demo_loader
                demo_loader.install(DATA,items,media,save,LOCK)
                return self.reply(True)
            if JUDGE and self.path in ("/live","/offer","/end-live","/speak"):
                return self.reply(self.server.guard.request(self.path,json.loads(body)))
            if self.path in ("/live","/metrics","/speak"):
                return self.reply(iris.talk_api(self.path,json.loads(body)))
            if self.path=="/upload":
                token=uuid.uuid4().hex
                dst=DATA/(token+".mp4")
                tmp=DATA/(token+".incoming")
                tmp.write_bytes(body)
                if shutil.which("ffmpeg"):
                    proc=subprocess.run(["ffmpeg","-nostdin","-v","error","-n","-protocol_whitelist","file",
                        "-f","mov" if body[4:8]==b"ftyp" else "matroska","-i",str(tmp),
                        "-map","0:v:0","-an","-map_metadata","-1","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p",
                        "-c:v","libx264","-preset","veryfast","-movflags","+faststart",str(dst)],
                        capture_output=True,timeout=240)
                    tmp.unlink(missing_ok=True)
                    if proc.returncode:
                        raise ValueError("Could not decode video.")
                elif body[4:8]==b"ftyp":
                    tmp.rename(dst)
                else:
                    tmp.unlink()
                    raise ValueError("Install FFmpeg or upload an MP4.")
                with LOCK:
                    if self.headers.get("X-Clip")=="1":
                        media[token]=dst
                        return self.reply(token)
                    key=add(dst,"Imported video")
                thumbnail(key)
                return self.reply(key)
            d=json.loads(body)
            key=d["id"]
            with LOCK:
                item=items[key]
                obj=item
                if d.get("note"):
                    obj=next(i for i in item["notes"] if i["id"]==d["note"])
                if self.path=="/edit":
                    for k in ("title","collection","favorite"):
                        if k in d:
                            item[k]=bool(d[k]) if k=="favorite" else str(d[k])[:120]
                elif self.path=="/note":
                    clip=d.get("clip")
                    if clip and (clip not in media or clip in items):
                        raise ValueError("Invalid video")
                    note=dict(id=uuid.uuid4().hex,time=max(0,float(d["time"])),kind=d["kind"],
                              text=str(d["text"])[:5000],marks=d["marks"],clip=clip,status="idle")
                    item["notes"].append(note)
                    save(item)
                    return self.reply(note["id"])
                elif self.path=="/subtitle" or (self.path=="/confirm" and obj is item and (item["segments"] or item.get("deleted"))):
                    if self.path=="/confirm":
                        d["action"]="confirm"
                    revise(item,d)
                    return self.reply(True)
                elif self.path=="/confirm":
                    obj.setdefault("original",obj.get("text",""))
                    obj.update(text=str(d["text"])[:5000],confirmed=True)
                elif self.path!="/translate":
                    return self.reply({},404)
                if self.path!="/translate":
                    save(item)
                    return self.reply(True)
            translate(key,obj,obj.get("clip") or key)
            self.reply(obj["status"])
        except (KeyError,StopIteration,TypeError,ValueError,OSError,subprocess.TimeoutExpired) as e:
            self.reply(dict(error=str(e) if type(e)==ValueError else "Unable to process request."),400)

if __name__=="__main__":
    load()
    server=ThreadingHTTPServer(("127.0.0.1",PORT),Handler)
    if PORT==18972 and (ROOT/"judge.py").exists():
        import judge
        server.judge_port=judge.start(ROOT,items,media)
    if not os.getenv("STUDIO_HEADLESS"):
        webbrowser.open("http://"+HOST)
    server.serve_forever()


