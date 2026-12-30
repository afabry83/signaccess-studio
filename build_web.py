"""Build the credential-free, static web demo in docs/."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
dest=Path('docs')
dest.mkdir(exist_ok=True)
def load(name):
    return Path(name).read_text(encoding='utf-8-sig')
with ZipFile('SignReview-Web.zip','w',ZIP_DEFLATED) as z:
    for name in ['index.html','app.js','actions.js','style.css','reader.html','browser-demo.js']:
        text=load(name)
        if name=='index.html':
            text=text.replace('</title>','</title><link rel="icon" href="data:,">')
            text=text.replace('<script src="app.js">','<script src="browser-demo.js"></script><script src="app.js">')
            text=text.replace('Local workspace','Browser demo · No live API')
        if name=='app.js':
            a=text.index('async function api(')
            b=text.index('async function refresh()',a)
            text=text[:a]+'const api=browserApi\n'+text[b:]
            text=text.replace("'/media/'+id","mediaUrls.get(id)").replace("'/media/'+n.clip","mediaUrls.get(n.clip)")
            text=text.replace('Choose a task. Sign-Speak IRIS 5 translates ASL videos into searchable English.','Browser demo · Files stay in this browser. Live IRIS 5 requires the Python edition.')
            text=text.replace('groupBar($(\'groups\'))',"""groupBar($('groups'))
 const start=btn('Try the Wi-Fi example',()=>startExample('SignPoint',true),'primary')
 if($('tryWord').hidden)page.querySelector('p').after(start)
 start.style.marginTop='12px'""")
        if name=='actions.js':
            text=text.replace("fetch('/media/'+id)","fetch(mediaUrls.get(id))").replace("fetch('/reader.html')","fetch('reader.html')")
            text=text.replace('src="/media/\'+item.id+\'"','src="\'+mediaUrls.get(item.id)+\'"')
            text=text.replace('Import a local copy (max 100 MB)? With FFmpeg, audio and metadata are removed. Original files stay intact.','Store this video in your browser? Audio and metadata are preserved. Maximum 100 MB.')
            text=text.replace('Translate separately with IRIS 5.','Enter the translation manually in this browser demo.')
        assert 's8k_sk_' not in text
        (dest/name).write_text(text,encoding='utf8')
        z.write(dest/name,name)
    (dest/'.nojekyll').touch()
    z.write(dest/'.nojekyll','.nojekyll')
print('Static demo ready')
