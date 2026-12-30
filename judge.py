"""Loopback-only judge workspace. Separate module state, origin and allowlisted samples."""
import importlib.util
import threading
from copy import deepcopy

def start(root,library,files,port=18974,storage=None):
    spec=importlib.util.spec_from_file_location('demo_studio',root/'studio.py')
    demo=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(demo)
    demo.JUDGE=True
    demo.PORT=port
    demo.HOST=f'127.0.0.1:{port}'
    demo.DATA=storage or root/'.private'/'judge-assets'
    demo.DATA.mkdir(exist_ok=True)
    titles=['Funny but True about Deaf Culture','Ben Jarashow']
    for pos,title in enumerate(titles):
        for key,i in library.items():
            path=files[key].resolve()
            if i.get('source')!='video' or path!=(root/'video'/(title+'.mp4')).resolve() or not path.is_file():
                continue
            sid='lesson'+str(pos+1)
            cues=[]
            for j,s in enumerate(i['segments']):
                if s.get('manual'):continue
                cues.append(dict(id=f'cue{j}',start=s.get('originalStart',s['start']),end=s.get('originalEnd',s['end']),text=s.get('original',s['text'])))
            demo.media[sid]=path
            demo.items[sid]=dict(id=sid,title=title,source='video',collection='',favorite=False,notes=[],segments=cues,
                text=' '.join(s['text'] for s in cues),status='completed',model='iris.5.glance',revision=0,deleted=[])
            break
    if len(demo.items)!=2:return None
    try:
        server=demo.ThreadingHTTPServer(('127.0.0.1',demo.PORT),demo.Handler)
    except OSError:
        return None
    server.guard=LiveBudget(demo.DATA/'live-budget.json')
    server.sample_items=deepcopy(demo.items)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return demo.PORT

# Local guardrail. Sign-Speak reports usage asynchronously, so this is not a provider cap.
import json, re, secrets, time
from urllib.request import Request, build_opener
from urllib.parse import urljoin
import iris

class LiveBudget:
    credits=30
    max_sessions=20
    seconds=60
    voice_limit=3
    def __init__(self, path):
        self.path=path
        self.lock=threading.RLock()
        self.session=None

    def read(self):
        if not self.path.exists():
            return dict(start=int(time.time())-3600, sessions=0, spent=0)
        return json.loads(self.path.read_text(encoding="utf8"))

    def write(self,data):
        tmp=self.path.with_suffix('.tmp')
        tmp.write_text(json.dumps(data),encoding='utf8')
        tmp.replace(self.path)

    def usage(self,start):
        report=iris.service('usage?start_time='+str(start))
        return round(sum(row['credits'] for row in report['data']),4)

    def info(self):
        data=self.read()
        return dict(maxSessions=self.max_sessions,limit=self.credits,seconds=self.seconds,left=max(0,self.max_sessions-data['sessions']),
                    spent=data['spent'],blocked=data['spent']+1.5>self.credits)

    def end(self,sid):
        with self.lock:
            c=self.session
            if not c or c['sid']!=sid:return
            c['timer'].cancel()
            self.session=None
        if c.get('url'):
            try:
                req=Request(c['url'],method='DELETE',headers=c['auth'])
                with build_opener(iris.NoRedirect).open(req,timeout=6):pass
            except OSError:pass

    def request(self,route,d):
        if route=='/end-live':
            self.end(d.get('sid'))
            return self.info()
        with self.lock:
            if route=='/live':
                if self.session:raise ValueError('Another judge session is active. Try again in one minute.')
                data=self.read()
                if data['sessions']>=self.max_sessions:raise ValueError('Live trials used. Try the saved IRIS example.')
                usage=self.usage(data['start'])
                data.setdefault('baseline',usage)
                data['spent']=max(data['spent'],round(usage-data['baseline'],4))
                self.write(data)
                if data['spent']+1.5>self.credits:raise ValueError('Credit guard reached. Use saved translations.')
                minted=iris.talk_api('/live',d,judge=True)
                sid=secrets.token_urlsafe(24)
                timer=threading.Timer(self.seconds,self.end,args=[sid])
                timer.daemon=True
                self.session=dict(sid=sid,timer=timer,deadline=time.monotonic()+self.seconds,
                    auth={'Authorization':'Bearer '+minted['token']},voices=0)
                timer.start()
                return dict(sid=sid,ice=minted['ice'],seconds=self.seconds)
            c=self.session
            if not c or c['sid']!=d.get('sid') or time.monotonic()>=c['deadline']:
                raise ValueError('Live trial inactive.')
            if route=='/speak':
                if not c.get('url') or c['voices']>=self.voice_limit or len(d['text'])>200:
                    raise ValueError('Voice trial limit. Browser voice available.')
                c['voices']+=1
            elif route=='/offer':
                if c.get('started') or not d['sdp'].startswith('v=0') or len(d['sdp'])>100000:
                    raise ValueError('Invalid or repeated offer.')
                c['started']=True
                data=self.read()
                data['sessions']+=1
                self.write(data)
            else:raise ValueError('Unsupported request.')
        if route=='/speak':return iris.talk_api('/speak',d,judge=True)
        endpoint='https://api.sign-speak.com/v1/realtime/calls'
        req=Request(endpoint,data=d['sdp'].encode(),headers={**c['auth'],'Content-Type':'application/sdp'})
        try:
            with build_opener(iris.NoRedirect).open(req,timeout=15) as res:
                url=urljoin(endpoint,res.headers['Location'] or '')
                if not re.fullmatch(r'https://api[.]sign-speak[.]com/v1/realtime/calls/[A-Za-z0-9_-]+',url):
                    raise ValueError('Missing call location.')
                answer=res.read().decode()
            with self.lock:
                if self.session is c:
                    c['url']=url
                    return dict(sdp=answer,**self.info())
            try:
                with build_opener(iris.NoRedirect).open(Request(url,method='DELETE',headers=c['auth']),timeout=5):pass
            except OSError:pass
            raise ValueError('Trial expired.')
        except OSError:
            self.end(c['sid'])
            raise ValueError('WebRTC negotiation failed.') from None
