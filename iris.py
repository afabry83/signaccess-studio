import argparse
import json
import re
import time
from base64 import b64encode
from pathlib import Path
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.error import HTTPError, URLError

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def local_key(judge=False,root=None):
    lines=((root or Path(__file__).parent)/".env").read_text(encoding="utf-8-sig").splitlines()
    keys=dict(line.strip().split("=",1) for line in lines if "=" in line and not line.startswith("#"))
    value=keys.get("SIGN_SPEAK_JUDGE_KEY") if judge and "SIGN_SPEAK_JUDGE_KEY" in keys else keys.get("SIGN_SPEAK_API_KEY")
    if not value or not value.strip():
        raise ValueError("Check local key configuration.")
    return value.strip()

def request(path="", payload=None):
    key = local_key()
    req = Request("https://api.sign-speak.com/v1/sign/translations" + path,
                  data=json.dumps(payload).encode() if payload else None,
                  headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    try:
        with build_opener(NoRedirect).open(req, timeout=90) as response:
            return json.load(response)
    except HTTPError as exc:
        raise SystemExit(f"HTTP {exc.code}. Verificare lo stato prima di riprovare.")
    except (URLError, TimeoutError):
        raise SystemExit("Errore di rete. Verificare lo stato prima di riprovare.")

def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--id")
    group.add_argument("--submit", type=Path)
    args = parser.parse_args()
    job = args.id
    if args.submit:
        if not 0 < args.submit.stat().st_size <= 100_000_000:
            parser.error("Dimensione file non valida")
        result = request(payload={"model": "iris.5.glance", "input": {
            "mime_type": "video/mp4", "data": b64encode(args.submit.read_bytes()).decode()}})
        job = result["id"]
        print(job, flush=True)
    if not job:
        for item in request()["data"]:
            print(item["id"], item["status"], item["model"])
        return
    if not re.fullmatch(r"slrtx_[a-zA-Z0-9_-]+", job):
        parser.error("ID non valido")
    for _ in range(30):
        result = request("/" + job)
        if result["status"] in ("completed", "failed", "canceled"):
            print(json.dumps({k:result.get(k) for k in ("id","model","status","text","segments","usage")}, indent=2))
            return
        time.sleep(3)
    raise SystemExit("Ancora in attesa. Riprendere con --id " + job)

if __name__ == "__main__":
    main()

def service(route, payload=None,judge=False):
    """Fixed server-side routes only. Do not include upstream bodies in errors."""
    key=local_key(judge)
    req=Request("https://api.sign-speak.com/v1/"+route,data=json.dumps(payload).encode() if payload else None,
                headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    if route=='realtime/client_secrets' and 'slr' in payload['session']:
        req.add_header('Sign-Speak-Beta','sign-activity-detection')
    try:
        with build_opener(NoRedirect).open(req,timeout=20) as res:
            if route=="audio/speech":
                return {"mp3":b64encode(res.read()).decode()}
            return json.load(res)
    except HTTPError as exc:
        try:
            code=json.load(exc)["error"]["code"]
        except Exception:
            code="request_failed"
        if not isinstance(code,str) or not re.fullmatch('[a-z_]{1,48}',code):
            code='request_failed'
        raise ValueError(f'Sign-Speak HTTP {exc.code} · {code}') from None
    except (URLError,TimeoutError):
        raise ValueError("Sign-Speak connection failed.") from None

def talk_api(route,d,judge=False):
    if route=='/live':
        modes=d.get('modes')
        if modes not in (['slr'],['asr'],['slr','asr']):
            raise ValueError('Select camera or microphone.')
        session={'modalities':modes}
        if 'slr' in modes:
            session['slr']={'model':'iris.5.glance','sign_activity_detection':{'enabled':True,'autotrigger':True}}
        if 'asr' in modes:
            session['asr']={'model':'asr.1'}
        data=service('realtime/client_secrets',{'session':session},judge=judge)
        return {'token':data['client_secret']['value'],'ice':data.get('ice_servers',[])}
    if route=='/speak':
        text=d.get('text','')
        if not isinstance(text,str) or not 1<=len(text.strip())<=1500:
            raise ValueError('Enter 1 to 1500 characters.')
        return service('audio/speech',{'model':'tts.1','input':text,'voice':'default-female'},judge=judge)
    if route=='/metrics':
        report=service('usage?group_by=modality&start_time='+str(int(time.time())-7*86400))
        return {'data':report['data'],'quota':report.get('quota',{})}
    raise ValueError('Unknown route')
