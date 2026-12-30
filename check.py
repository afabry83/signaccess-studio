"""Local Chrome regression with isolated review state. No API billing."""
import sys, tempfile, threading, shutil, json, os
from pathlib import Path
sys.path.insert(0,str(Path('.private/testlibs').resolve()))
os.environ['STUDIO_PORT']='18971'
from playwright.sync_api import sync_playwright
import studio as s

def run(root):
    s.DATA=root
    import subprocess
    subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=size=480x270:rate=25','-t','6','-c:v','libx264',str(root/'wifi.mp4')],check=True)
    sample=dict(text='Can connect to the Wi-Fi. Can you help?',segments=[
       dict(id='test1',start=.8,end=3.433,text='Can connect to the Wi-Fi.'),
       dict(id='test2',start=3.867,end=5.167,text='Can you help?')])
    (root/'wifi.json').write_text(json.dumps(sample))
    s.load()
    http=s.ThreadingHTTPServer(('127.0.0.1',s.PORT),s.Handler)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    url='http://'+s.HOST
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        page=browser.new_page(viewport={'width':1360,'height':860})
        page.set_default_timeout(10000)
        issues=[]
        page.on('pageerror',lambda error:issues.append(str(error)))
        page.on('console',lambda msg:print(msg.text[:120]) if msg.type=='error' else None)
        page.goto(url)
        assert page.request.get(url+'/.env').status==404
        assert page.request.post(url+'/edit',data={}).status==403
        page.wait_for_selector('.idea')
        print('videos',page.locator('article').count())
        page.wait_for_timeout(600)
        page.screenshot(path='.private/library.png')
        assert page.locator('.idea').count()==4
        page.click('#teaching .idea:first-child button')
        page.wait_for_selector('h1:text-is("SignMemory")')
        assert 'Wi-Fi · ASL test' not in page.inner_text('#grid')
        page.fill('#search','connect to the Wi-Fi')
        assert page.locator('.hit').count()==0
        page.click('#nav button:text-is("SignReview")')
        page.wait_for_selector('h1:text-is("SignReview")')
        assert 'Wi-Fi · ASL test' not in page.inner_text('#mine')
        assert not page.locator('#search').is_visible()
        def examples(index=0):
            page.get_by_role('button',name='Library',exact=True).click()
            page.locator('#browse button').filter(has_text='Examples').click()
            page.locator('article .thumb').first.click()
            page.get_by_role('button',name='Transcript',exact=True).click()
            page.locator('.cue .block').nth(index).click()
        examples()
        page.locator('#v').evaluate('v=>v.readyState||new Promise(resolve=>v.addEventListener("loadedmetadata",()=>resolve(true)))')
        assert page.request.get(page.locator('#v').evaluate('v=>v.src'),headers={'Range':'bytes=2-13'}).status==206
        click=lambda name:page.get_by_role('button',name=name,exact=True).first.click()
        page.click('#editHere')
        page.fill('#cueText','Temporary caption ABC')
        page.fill('#cueStart','0,650')
        page.fill('#cueEnd','00:00:03.200')
        click('▶ Preview range')
        page.click('#saveCue')
        page.wait_for_selector('#caption:text-is("Temporary caption ABC")')
        page.reload()
        examples(0)
        page.wait_for_selector('#caption:text-is("Temporary caption ABC")')
        click('Subtitles')
        with page.expect_download() as dl: click('VTT')
        assert '00:00:00.650 --> 00:00:03.200' in dl.value.path().read_text()
        assert 'Temporary caption ABC' in dl.value.path().read_text()
        page.click('#editHere')
        page.click('#removeCue')
        page.click('#deleteCue')
        page.click('#feed summary')
        assert page.locator('.cue').count()==1
        assert page.inner_text('#caption')==''
        click('Restore')
        page.wait_for_selector('#caption:text-is("Temporary caption ABC")')
        page.click('#editHere')
        page.click('#modal summary')
        page.click('#original')
        page.click('#saveCue')
        page.wait_for_selector('#caption:has-text("Wi-Fi")')
        page.click('#addCue')
        assert page.input_value('#cueStart')=='00:00:03.433'
        page.fill('#cueText','A missing line')
        page.fill('#cueEnd','3')
        page.click('#saveCue')
        assert 'before end' in page.inner_text('#error')
        page.fill('#cueEnd','4')
        page.click('#saveCue')
        assert 'Overlaps' in page.inner_text('#error')
        page.fill('#cueEnd','3.8')
        page.click('#saveCue')
        page.wait_for_selector('#caption:text-is("A missing line")')
        page.reload()
        examples(1)
        page.wait_for_selector('#caption:text-is("A missing line")')
        assert page.locator('.cue').count()==3
        click('Subtitles')
        with page.expect_download() as dl:click('SRT')
        assert '00:00:03,433 --> 00:00:03,800' in dl.value.path().read_text()
        click('Review text');click('Confirm text')
        page.wait_for_selector('#modal',state='hidden')
        click('Circle')
        box=page.locator('canvas').bounding_box()
        page.mouse.move(box['x']+20,box['y']+50);page.mouse.down()
        page.mouse.move(box['x']+140,box['y']+150,steps=6);page.mouse.up()
        click('Text note');page.fill('#message','Review hand position </script>');click('Save comment')
        page.wait_for_selector('.entry')
        click('Bookmark')
        page.wait_for_selector('.entry:nth-child(2)')
        click('＋ ASL feedback');click('Start camera');click('● Start recording');page.wait_for_timeout(1450)
        click('■ Stop recording');click('Save ASL feedback')
        page.wait_for_selector('.entry video')
        page.screenshot(path='.private/review.png')
        click('Subtitles')
        with page.expect_download() as dl: click('SRT')
        assert '00:00:00,800' in dl.value.path().read_text()
        click('Export review')
        with page.expect_download() as dl:click('Create HTML file')
        dl.value.save_as(root/'review.html')
        page.goto((root/'review.html').as_uri())
        page.click('#list button:first-child')
        assert 'hand position' in page.inner_text('#list')
        page.goto(url)
        page.set_viewport_size({'width':390,'height':844})
        examples()
        page.click('#tabs button:first-child')
        page.wait_for_selector('.entry video')
        assert page.evaluate('document.documentElement.scrollWidth<=390')
        page.set_viewport_size({'width':1360,'height':860})
        click('Library')
        page.on('dialog',lambda dialog:dialog.accept())
        page.set_input_files('#file',str(root/'wifi.mp4'))
        page.wait_for_selector('h1:text-is("wifi")')
        page.click('#back')
        page.locator('article').last.get_by_text('Edit').click()
        page.fill('#group','Lesson 1')
        page.click('#save')
        click('Lesson 1')
        assert page.locator('article').count()==1
        click('Toggle favorite for wifi')
        page.wait_for_selector('article button:has-text("★")')
        click('Favorites')
        assert page.locator('article').count()==1
        if not page.get_by_text('Image projects',exact=True).is_visible():page.locator('summary:text-is("SignPoint")').click()
        click('Image projects')
        click('Wi-Fi · Cannot connect')
        page.wait_for_selector('.pin')
        page.wait_for_timeout(650)
        page.screenshot(path='.private/signpoint.png')
        page.fill('#response','Display the new platform.')
        page.click('#approve')
        click('Next ›')
        page.fill('#response','Please show captions.')
        page.click('#approve')
        click('Next ›')
        page.fill('#fieldLabel','Additional feedback')
        page.fill('#response','Check this spot <local>')
        page.click('#approve')
        page.wait_for_selector('#saved:text-is("Saved locally")')
        page.reload()
        if not page.get_by_text('Image projects',exact=True).is_visible():page.locator('summary:text-is("SignPoint")').click()
        click('Image projects')
        click('Open project')
        page.wait_for_selector('.pin')
        assert page.locator('.pin').count()==3
        page.click('#exportWork')
        page.check('#includeClips')
        with page.expect_download() as dl:page.click('#generate')
        dl.value.save_as(root/'point.html')
        page.goto((root/'point.html').as_uri())
        assert page.locator('figure a').count()==3 and page.locator('video').count()==0
        assert 'Check this spot <local>' in page.inner_text('body')
        page.goto(url)
        if not page.get_by_text('Image projects',exact=True).is_visible():page.locator('summary:text-is("SignPoint")').click()
        click('Image projects')
        page.set_input_files('#startWork input',str(Path('.private/signpoint.png').resolve()))
        page.wait_for_selector('.pinStage canvas')
        click('＋ Add center pin')
        page.locator('.pin').press('ArrowRight')
        if not page.get_by_text('Form projects',exact=True).is_visible():page.locator('summary:text-is("SignForm")').click()
        click('Form projects')
        click('＋ Create form')
        assert 'Wi-Fi · ASL test' not in page.inner_text('#attach')
        page.fill('#response','I want to learn ASL.')
        page.click('#approve')
        page.locator('.fieldRow').nth(1).click()
        page.fill('#response','Saturday morning.')
        page.click('#approve')
        page.locator('.fieldRow').last.click()
        page.click('#recordAnswer')
        page.set_input_files('#clip',str(root/'wifi.mp4'))
        page.click('#save')
        page.wait_for_selector('#linked video')
        # Exercise the new field-to-IRIS path with no remote submission.
        original_request=s.iris.request
        try:
            s.iris.request=lambda **kw:dict(id='slrtx_test',status='completed',text='Please email me.',segments=[])
            if (s.ROOT/'.env').exists():
                page.locator('#linked button').click()
                page.wait_for_selector('#linked button:text-is("Use transcript")')
                assert page.input_value('#response')=='Please email me.'
        finally:
            s.iris.request=original_request
        page.fill('#response','Email only.')
        page.click('#approve')
        page.evaluate('window.scrollTo(0,0)')
        page.screenshot(path='.private/signform.png')
        page.click('#exportWork')
        with page.expect_download() as dl:page.click('#generate')
        report=dl.value.path().read_text(encoding='utf8')
        assert 'Email only.' in report and '<video' not in report and 'Saturday morning.' in report
        click('Library')
        assert 'ASL workshop registration ·' not in page.inner_text('#grid')
        page.locator('#browse button').filter(has_text='SignForm').click()
        assert page.locator('article').count()==1
        assert 'ASL workshop registration ·' in page.inner_text('#grid')
        assert not page.locator('#search').is_visible()
        click('Home')
        assert 'Technical support ·' not in page.inner_text('#grid')
        page.evaluate('''() => {
            window.SpeechRecognition=class {
              start(){this.onresult({results:[[{transcript:"My reply"}]]});this.onend()}
            }
            window.speechSynthesis.speak=u=>window.testSpeech=u.text
        }''')
        click('SignTalk')
        click('Record or import ASL')
        page.set_input_files('#clip',str(root/'wifi.mp4'))
        page.click('#save')
        page.wait_for_selector('#talkPreview video')
        try:
            s.iris.request=lambda **kw:dict(id='slrtx_test',status='completed',text='Please email me.',segments=[])
            if (s.ROOT/'.env').exists():
                page.click('#talkTranslate button')
                page.wait_for_selector('#talkStatus:text("IRIS 5 draft ready")')
                assert page.input_value('#talkLeft')=='Please email me.'
        finally:
            s.iris.request=original_request
        page.fill('#talkLeft','Reviewed text')
        if (s.ROOT/'.env').exists():
            page.select_option('#voiceProvider','browser')
        else:
            assert not page.locator('#liveStart').count()
            assert page.locator('#liveSetup').is_visible()
        click('Speak now')
        assert page.evaluate('window.testSpeech')=='Reviewed text'
        click('Browser dictation')
        assert page.input_value('#talkRight')=='My reply'
        click('Share reply')
        assert page.locator('#talkLog .turn').count()==2
        click('Home')
        assert 'SignTalk · 20' not in page.inner_text('#grid')
        page.set_viewport_size({'width':390,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=390')
        assert not issues,issues
        print('Chrome OK')
        from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
        from functools import partial
        site=root/'public'
        shutil.copytree('docs',site/'signreview')
        web=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(site)))
        threading.Thread(target=web.serve_forever,daemon=True).start()
        page.set_viewport_size({'width':1360,'height':860})
        page.goto('http://127.0.0.1:'+str(web.server_port)+'/signreview/')
        page.locator('summary:text-is("SignPoint")').click()
        click('Wi-Fi · Cannot connect')
        page.wait_for_selector('.pin')
        assert page.locator('.pin').count()==3
        click('Home')
        page.set_input_files('#file',str(root/'wifi.mp4'))
        page.wait_for_selector('h1:text-is("wifi")')
        page.locator('#v').evaluate('v=>v.readyState||new Promise(resolve=>v.onloadeddata=()=>resolve(true))')
        page.click('#addCue')
        page.fill('#cueText','Web test caption')
        page.click('#saveCue')
        page.wait_for_selector('#caption:text-is("Web test caption")')
        page.reload()
        page.wait_for_selector('article')
        click('SignMemory')
        page.fill('#search','Web test caption')
        page.click('article .hit')
        page.wait_for_selector('.hit.playing')
        assert not issues,issues
        web.shutdown()
        print('Static subfolder OK')
        browser.close()
    http.shutdown()

if __name__=='__main__':
    Path('.private').mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir='.private') as folder:
        run(Path(folder).resolve())
    if Path('SignAccess-Studio.zip').exists():
        import zipfile
        with tempfile.TemporaryDirectory(dir='.private') as folder:
            root=Path(folder).resolve()
            with zipfile.ZipFile('SignAccess-Studio.zip') as archive:
                archive.extractall(root)
            s.items.clear()
            s.media.clear()
            s.ROOT=root
            s.DATA=root/'.private'
            s.load()
            assert not s.items and not (root/'.env').exists()
            http=s.ThreadingHTTPServer(('127.0.0.1',s.PORT),s.Handler)
            threading.Thread(target=http.serve_forever,daemon=True).start()
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel='chrome',headless=True)
                page=browser.new_page()
                page.goto('http://'+s.HOST)
                page.locator('summary:text-is("SignPoint")').click()
                page.get_by_text('Image projects',exact=True).click()
                page.locator('#startWork button').first.click()
                page.wait_for_selector('.pin')
                assert page.locator('.pin').count()==3
                assert page.inner_text('#connection')=='Offline review'
                browser.close()
            http.shutdown()
            print('Extracted build OK')
