async function saveNote(kind,text,clip,t){
 $('v').pause()
 await api('note',{id:selected,time:t,text,kind,clip,marks})
 if(modal.open)modal.close()
 await refresh();tab=0;setTool('');feed();toast('Saved at '+time(t))
}
function compose(signed,receive=null){
 const v=$('v');v?.pause();const t=v?.currentTime||0
 popup(receive?'Record or import ASL':(signed?'ASL feedback':'Text note')+' · '+time(t),
 signed?'<p>Record without audio or select a signed video. Saving is local. Enter the translation manually in this browser demo.</p><video playsinline muted id="preview"></video><div class="tools"><button id="record">Start camera</button><input type="file" id="clip" aria-label="Select ASL video" accept="video/mp4,video/webm"></div><button id="save" class="primary" disabled>Save ASL feedback</button>':
 '<label>Comment<textarea id="message" rows="5"></textarea></label><button id="save" class="primary">Save comment</button>')
 if(!signed){$('save').onclick=()=>{if($('message').value.trim())saveNote('Text',$('message').value,null,t)};return}
 const p=$('preview'),b=$('record'),s=$('save')
 let stream,rec,blob,url,closed=false
 const stop=()=>stream?.getTracks().forEach(x=>x.stop())
 cleanup=()=>{closed=true;stop();if(url)URL.revokeObjectURL(url)}
 function show(file){if(!file||closed)return;stop();blob=file;p.srcObject=null;p.controls=true;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);p.src=url;s.disabled=false;b.textContent='Start camera';$('clip').disabled=false}
 $('clip').onchange=e=>show(e.target.files[0])
 b.onclick=async()=>{
 if(rec?.state==='recording'){rec.stop();stop();return}
 if(!stream?.active){
 stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
 if(closed){stop();return}
 p.controls=false;p.srcObject=stream;await p.play();b.textContent='● Start recording';s.disabled=true;return
 }
 const chunks=[],mimeType=['video/mp4','video/webm;codecs=vp8'].find(t=>MediaRecorder.isTypeSupported(t))
 rec=new MediaRecorder(stream,mimeType?{mimeType}:{})
 rec.ondataavailable=e=>chunks.push(e.data)
 rec.onstop=()=>show(new Blob(chunks,{type:rec.mimeType}))
 rec.start();$('clip').disabled=true;b.textContent='■ Stop recording'
 }
 if(receive){
  s.textContent='Save and attach'
  $('clip').parentElement.after(Object.assign(document.createElement('p'),{textContent:'This video will also appear in your local library.'}))
 }
 s.onclick=async()=>{s.disabled=true;try{
  const clip=await api('upload',blob,!receive)
  if(receive){await receive(clip);if(s.isConnected)modal.close()}
  else await saveNote('ASL','',clip,t)
 }finally{s.disabled=false}}
}
function download(data,name,type){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function subtitles(){
 const i=current()
 if(!i.segments.length){tab=1;feed();return toast('A timed transcript is required.')}
 popup('Download subtitles','<p>'+state(i)+' · '+i.segments.length+' segments</p><div class="tools" id="formats"></div>')
 $('formats').append(btn('TXT',()=>{download(i.segments.map(s=>s.text).join('\n'),'transcript.txt','text/plain');modal.close()}))
 const exportCues=(rows,fmt,name)=>{
  const stamp=t=>cueTime(t).replace('.',fmt==='srt'?',':'.')
  const data=rows.map((s,j)=>(j+1)+'\n'+stamp(s.start)+' --> '+stamp(s.end)+'\n'+s.text+'\n').join('\n')
  download((fmt==='vtt'?'WEBVTT\n\n':'')+data,name+'.'+fmt,'text/plain');modal.close()
 }
 for(const fmt of ['srt','vtt'])$('formats').append(btn(fmt.toUpperCase(),()=>exportCues(i.segments,fmt,'captions')))
 const originals=[...i.segments,...(i.deleted||[])].filter(s=>!s.manual).map(s=>({
  text:s.original??s.text,start:s.originalStart??s.start,end:s.originalEnd??s.end
 })).sort((a,b)=>a.start-b.start)
 if(originals.length){
  $('formats').append(btn('Original IRIS SRT',()=>exportCues(originals,'srt','iris-original')))
  $('formats').after(Object.assign(document.createElement('p'),{textContent:'SRT and VTT include your edits. Original IRIS SRT restores initial timing and deleted lines, excluding manual additions.'}))
 }
}
async function dataURL(id){
 const res=await fetch(mediaUrls.get(id));if(!res.ok)throw Error('Missing media')
 const blob=await res.blob()
 return new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob)})
}
function share(){
 const i=current()
 popup('Export offline review','<p>The HTML file includes the entire video, signed clips, drawings and current text. Anyone with the file can view it. Share only with permission. Nothing is published automatically.</p><button class="primary" id="make">Create HTML file</button>')
 const b=$('make');b.onclick=async()=>{
 b.disabled=true;b.textContent='Preparing file…'
 const clean=o=>({text:o.text,confirmed:o.confirmed,status:o.status})
 const out={...clean(i),title:i.title,video:await dataURL(i.id),segments:i.segments.map(({start,end,text})=>({start,end,text})),notes:[]}
 for(const n of i.notes)out.notes.push({...clean(n),time:n.time,kind:n.kind,marks:n.marks,video:n.clip?await dataURL(n.clip):null})
 const html=await (await fetch('reader.html')).text()
 if(!b.isConnected)return
 download(html.replace('/*DATA*/null',()=>JSON.stringify(out).replaceAll('<','\\u003c')),'SignReview.html','text/html');modal.close()
 }
}
$('menu').onclick=()=>{document.body.classList.toggle('closed');requestAnimationFrame(paint)}
function theme(dark){document.documentElement.classList.toggle('dark',dark);localStorage.theme=dark?'dark':'light'}
theme(localStorage.theme==='dark')
$('theme').onclick=()=>theme(localStorage.theme!=='dark')
$('search').oninput=()=>{if(section==='SignMemory')library()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 if(!confirm('Store this video in your browser? Audio and metadata are preserved. Maximum 100 MB.'))return
 $('upload').disabled=true;toast('Importing video…')
 try{
 const id=await api('upload',file)
 await api('edit',{id,title:file.name.replace(/\.[^.]+$/,''),collection:group==='Teaching'?'':group})
 section='Library'
 await refresh();$('search').value='';scope='All';filter=0;folder='';review(id);toast('Imported locally')
 }finally{$('upload').disabled=false}
}
if(location.protocol==='file:'){
 page.innerHTML='<section class="panel"><h1>Apri SignAccess Studio</h1><p>Per vedere i tuoi video e appunti avvia Start.cmd nella cartella del progetto.</p><a href="http://127.0.0.1:18972/">Apri il mio archivio locale →</a></section>'
 document.querySelector('header').hidden=true
}else refresh().then(library).catch(()=>{page.textContent='Could not load the library. Restart Studio or reload the page.'})

// SignPoint and SignForm share one browser-local project store.
// Video records and IRIS jobs remain in the existing loopback library.
const workStore=new Promise((resolve,reject)=>{
 const req=indexedDB.open('SignReviewProjects',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function workDB(project){
 const conn=await workStore
 return new Promise((resolve,reject)=>{
  const tx=conn.transaction('projects',project?'readwrite':'readonly')
  const store=tx.objectStore('projects')
  const op=project?store.put(project):store.getAll()
  tx.oncomplete=()=>resolve(op.result)
  tx.onabort=()=>reject(new Error('Could not save in this browser. Check available storage.'))
 })
}
function enterWork(kind){
 section=kind;group=kind
 generation++;selected='';filter=kind==='SignPoint'?4:5;folder='';scope='All';$('search').value='';sidebar()
 window.scrollTo(0,0)
 return generation
}
const templates={
 'ASL workshop registration':['Why do you want to join this workshop?','Which session works best for you?','What would help you participate?'],
 'Technical support':['What problem are you having?','What have you tried?','How should we contact you?'],
 'Course feedback':['What helped you learn?','What was difficult to follow?','What would you change?'],
 'Accessibility report':['Where did you encounter the barrier?','What happened?','What change would help?'],
 'Custom form':['Your question']
}
function newField(label,x,y){return {label,x,y,text:'',video:'',approved:false}}
const wifiTitle='Wi-Fi · Cannot connect'
const stationTitle='Accessible station · Passenger feedback'
async function startExample(kind,wifi=false,preview=false){
 const title=kind==='SignPoint'?wifiTitle:'ASL workshop registration'
 const existing=(db.judge?[]:await workDB()).filter(p=>p.kind===kind&&p.title===title)
 if(!existing.length&&!db.judge&&db.items.some(i=>i.id==='wifi-connection')){
  const point=kind==='SignPoint'
  const fields=(point?['Network · Which network did you select?','Connection · What happened when you tried?','Support · How can we reach you?']:templates[title]).map((q,j)=>newField(q,.83,.31+j*.25))
  const ids=point?['','wifi-connection','wifi-support']:['form-workshop','','']
  fields.forEach((f,j)=>{if(ids[j]){f.video=ids[j];f.text=db.items.find(i=>i.id===f.video)?.text||''}})
  const sample={id:"signed-sample-"+kind,kind,title,fields,updated:Date.now(),image:point?await new Promise(r=>wifiExample().toBlob(r)):null}
  await workDB(sample)
  existing.push(sample)
 }
 const score=p=>p.fields.filter(f=>f.approved||f.text||f.video).length
 existing.sort((a,b)=>score(b)-score(a)||b.updated-a.updated)
 if(preview||db.judge){
  const point=kind==='SignPoint'
  const project=existing[0]||{kind,title,fields:(point?['Network','Connection error','Support']:templates[title]).map((q,j)=>newField(q,.83,.31+j*.25))}
  if(!existing.length){
   if(point)project.image=await new Promise(resolve=>wifiExample().toBlob(resolve))
   const answers=point?['I selected Guest Wi-Fi.','The connection failed even with the correct password.','Please contact me by text.']:['I want to learn new ways to teach ASL.','Saturday morning works best.','Please share slides in advance.']
   project.fields.forEach((f,j)=>f.text=answers[j])
  }
  if($('tour')||db.judge)return openWork({...project,preview:true})
  return
 }
 if(existing.length)return openWork(existing[0])
 if(kind==='SignForm')return createWork(kind,title,templates[title].map(q=>newField(q)))
 return createWork(kind,title,[
   newField('Network · Which network did you select?',.83,.31),
   newField('Connection · What happened when you tried?',.83,.56),
   newField('Support · How can we reach you?',.83,.81)
 ],wifiExample())
}
async function workList(kind){
 if(db.judge)return startExample(kind)
 const g=enterWork(kind),point=kind==='SignPoint'
 const projects=(await workDB()).filter(p=>p.kind===kind&&(!point||p.title!==stationTitle)).sort((a,b)=>b.updated-a.updated)
 if(g!==generation)return
 page.innerHTML='<h1>'+kind+'</h1><p>'+(point?'Pin signed feedback to an exact place on a screenshot.':'Answer a form in ASL and review the English before sharing.')+'</p>'+
 '<section class="panel workStart"><h2>'+(point?'Start with an image':'Start with a form')+'</h2><div class="tools" id="startWork"></div><p>Projects stay in this browser. New signed clips are stored in the local video library.</p></section>'+
 '<h2>Recent projects</h2><div id="projects" class="grid"></div>'
 if(point){
  const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true
  file.onchange=async()=>{
   const image=file.files[0];if(!image)return
   if(image.size>20000000||!['image/png','image/jpeg','image/webp'].includes(image.type))return toast('Use a PNG, JPEG or WebP under 20 MB.')
   const bitmap=await createImageBitmap(image)
   const canvas=document.createElement('canvas'),ratio=Math.min(1,2400/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
   if(g===generation)createWork(kind,image.name,[],canvas)
  }
  $('startWork').append(file,btn('＋ Upload screenshot',()=>file.click(),'primary'))
 }else{
  const select=document.createElement('select');select.setAttribute('aria-label','Form template')
  for(const name in templates)select.add(new Option(name,name))
  $('startWork').append(select,btn('＋ Create form',()=>createWork(kind,select.value,templates[select.value].map(q=>newField(q))),'primary'))
 }
 if(point)$('startWork').prepend(btn('Wi-Fi · Cannot connect',()=>startExample(kind,true),'primary'))
 const guide=document.createElement('p')
 guide.textContent=point?'Open Wi-Fi or upload your own image. Choose a pin, sign your feedback, then confirm the text.':'Choose a template, open a question and record an answer or type it. Confirm every answer to export.'
 $('startWork').after(guide)
 const seen=new Set()
 for(const p of projects){
  if(point&&p.title===wifiTitle&&p.fields.length===3&&p.fields.every(f=>!f.text&&!f.video&&!f.approved)){
   const key=JSON.stringify([p.title,p.fields])
   if(seen.has(key))continue
   seen.add(key)
  }
  const card=document.createElement('section');card.className='panel'
  card.innerHTML='<h2>'+esc(p.title)+'</h2><p>'+p.fields.filter(f=>f.approved).length+' of '+p.fields.length+' confirmed</p>'
  card.append(btn('Open project',()=>openWork(p),'link'));$('projects').append(card)
 }
 if(!projects.length)$('projects').textContent='Your saved projects will appear here.'
 const bottom=document.createElement('div')
 bottom.className='row libraryHead'
 bottom.innerHTML='<h2>'+kind+' library</h2>'
 bottom.append(btn('Browse videos · '+groupItems(kind).length,()=>browseGroup(kind)))
 page.append(bottom)
}
function wifiExample(){
 const c=document.createElement('canvas');c.width=960;c.height=640
 const ctx=c.getContext('2d')
 ctx.fillStyle='#eef1fa';ctx.fillRect(0,0,960,640)
 ctx.fillStyle='#1b2946';ctx.fillRect(0,0,960,116)
 ctx.font='600 35px system-ui';ctx.fillStyle='#fff';ctx.fillText('Wi-Fi   /   Cannot connect',42,72)
 for(const [j,label] of ['Wi-Fi networks','Connection failed','Need help?'].entries()){
  const y=135+j*160
  ctx.fillStyle='white';ctx.fillRect(30,y,900,134)
  ctx.fillStyle='#1b2946';ctx.font='600 32px system-ui';ctx.fillText(label,56,y+53)
  ctx.fillStyle='#963d22';ctx.font='500 28px system-ui';ctx.fillText(['Guest Wi-Fi   ·   Strong signal','Unable to join this network','Contact support   ·   Voice call only'][j],56,y+100)
 }
 return c
}
async function createWork(kind,title,fields,canvas){
 const g=generation
 const image=canvas?await new Promise(resolve=>canvas.toBlob(resolve,'image/png')):null
 if(canvas&&!image)throw Error('Could not save image.')
 const p={id:crypto.randomUUID(),kind,title,fields,image,updated:Date.now()}
 await workDB(p)
 if(g===generation)openWork(p)
}
async function openWork(p){
 const g=enterWork(p.kind),point=p.kind==='SignPoint'
 const bitmap=point?await createImageBitmap(p.image):null
 if(g!==generation){bitmap?.close();return}
 let active=0,mode=false
 page.innerHTML='<button class="link" id="workBack">‹ '+p.kind+'</button><div class="row"><input id="projectTitle" aria-label="Project name" maxlength="120"><div class="tools"><span id="saved" role="status">Saved locally</span><button id="exportWork" class="primary">Export report</button></div></div>'+
 '<div class="work projectsWork"><section class="panel" id="workspace"></section><section class="panel" id="answer"></section></div>'
 const workspace=$('workspace'),answer=$('answer'),status=$('saved')
 if(p.preview)status.textContent='Tour copy · Changes are temporary'
 $('projectTitle').value=p.title
 $('projectTitle').oninput=e=>{p.title=e.target.value.trim()||p.kind;save()}
 $('workBack').onclick=()=>workList(p.kind)
 $('exportWork').onclick=()=>exportWork(p)
 async function save(){
  if(p.preview)return
  p.updated=Date.now();status.textContent='Saving…'
  try{await workDB(p);status.textContent='Saved locally'}catch(e){status.textContent='Not saved';throw e}
 }
 function choose(j){active=j;mode=false;drawList();drawAnswer()}
 function add(x,y){
  p.fields.push(newField((point?'Point ':'Question ')+(p.fields.length+1),x,y))
  save();choose(p.fields.length-1);$('fieldLabel').focus();$('fieldLabel').select()
 }
 function drawList(){
  workspace.innerHTML='<div class="row"><h2>'+(point?'Screenshot':'Questions')+'</h2><span id="progress"></span></div>'
  if(point){
   const stage=document.createElement('div');stage.className='pinStage'
   const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d').drawImage(bitmap,0,0)
   c.setAttribute('aria-label','Screenshot for review')
   c.onclick=e=>{
    const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    if(mode){Object.assign(p.fields[active],{x,y});save();choose(active)}else add(x,y)
   }
   stage.append(c)
   p.fields.forEach((f,j)=>{
    const pin=btn(j+1,()=>choose(j),'pin'+(j===active?' chosen':''),'Point '+(j+1)+' · '+f.label)
    pin.style.left=(100*f.x)+'%';pin.style.top=(100*f.y)+'%'
    pin.onkeydown=e=>{
     const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return
     e.preventDefault();f.x=Math.max(0,Math.min(1,f.x+d[0]*.01));f.y=Math.max(0,Math.min(1,f.y+d[1]*.01))
     pin.style.left=(100*f.x)+'%';pin.style.top=(100*f.y)+'%';save()
    }
    stage.append(pin)
   })
   workspace.append(stage)
   const help=document.createElement('p');help.textContent=mode?'Click the new position.':'Click the image to add a point. Use arrow keys on a pin to move it.'
   workspace.append(help)
  }
  $('progress').textContent=p.fields.filter(f=>f.approved).length+' / '+p.fields.length+' confirmed'
  p.fields.forEach((f,j)=>workspace.append(btn((j+1)+'. '+esc(f.label)+(f.approved?' ✓':''),()=>choose(j),'block fieldRow'+(j===active?' active':''))))
  workspace.append(btn(point?'＋ Add center pin':'＋ Add question',()=>{add(.5,.5);if(point)workspace.querySelector('.chosen')?.focus()},'link'))
 }
 function drawAnswer(){
  const f=p.fields[active]
  if(!f){answer.innerHTML='<p class="empty">Add a '+(point?'point':'question')+' to start.</p>';return}
  answer.innerHTML='<div class="row"><h2>'+(point?'Point ':'Answer ')+(active+1)+'</h2><div id="fieldTools"></div></div>'+
   '<label>'+(point?'Label':'Question')+'<input id="fieldLabel" maxlength="240" class="block"></label>'+
   '<label>Signed video<select class="block" id="attach"><option value="">Choose from library</option></select></label>'+
   '<button class="primary" id="recordAnswer">Record or import ASL</button><div id="linked"></div>'+
   '<label>'+(point?'Feedback':'English answer')+'<textarea id="response" rows="4" maxlength="10000"></textarea></label>'+
   '<div class="row"><span id="reviewStatus"></span><button class="primary" id="approve">Confirm text</button></div>'
  if(point)$('fieldTools').append(btn(mode?'Cancel move':'Move pin',()=>{mode=!mode;drawList();drawAnswer()},'link'))
  $('fieldTools').append(btn('Remove',()=>{
   if(!confirm('Remove this entry? Its video stays in the library.'))return
   p.fields.splice(active,1);save();choose(Math.max(0,active-1))
  },'link'))
  function draft(){
   f.approved=false;$('reviewStatus').textContent='Draft'
   $('approve').disabled=!f.text.trim()||!f.label.trim()
   save();drawList()
  }
  $('fieldLabel').value=f.label
  const prompt=document.createElement('p');prompt.className='recordPrompt'
  prompt.textContent=point?'Record what you see and what should change at this point.':'Record your answer in ASL or type it below.'
  if(p.preview){
   $('recordAnswer').hidden=true
   prompt.textContent='Try editing the text or playing an attached video. Open the project outside the tour to record.'
  }
  $('recordAnswer').before(prompt)
  $('fieldLabel').oninput=e=>{f.label=e.target.value;draft()}
  $('response').value=f.text
  $('response').oninput=e=>{f.text=e.target.value;draft()}
  $('reviewStatus').textContent=f.approved?'✓ Confirmed':'Draft'
  $('approve').disabled=!f.text.trim()||!f.label.trim()
  $('approve').onclick=()=>{
   f.approved=true;save();drawList();$('reviewStatus').textContent='✓ Confirmed'
   if(p.fields.every(x=>x.approved))toast('All entries confirmed. Export report is ready.')
  }
  const step=document.createElement('div');step.className='row stepControls'
  const prev=btn('‹ Previous',()=>choose(active-1)),next=btn('Next ›',()=>choose(active+1))
  prev.disabled=active===0;next.disabled=active===p.fields.length-1
  step.append(prev,document.createTextNode((active+1)+' / '+p.fields.length),next);answer.append(step)
  for(const i of db.items.filter(x=>x.available&&(groupOf(x)===p.kind||x.id===f.video)))$('attach').add(new Option(i.title,i.id))
  $('attach').value=f.video
  function attach(id){
   f.video=id;f.approved=false
   const i=db.items.find(x=>x.id===id)
   if(i?.text&&(!f.text.trim()||confirm('Replace the current text with this transcript?')))f.text=i.text
   save();drawList();drawAnswer()
  }
  $('attach').onchange=e=>attach(e.target.value)
  $('recordAnswer').onclick=()=>compose(true,async id=>{
   await api('edit',{id,title:(p.title+' · '+f.label).slice(0,120),collection:p.kind})
   await refresh();if(g===generation&&p.fields[active]===f)attach(id)
  })
  const item=db.items.find(x=>x.id===f.video)
  if(!item?.available){if(f.video)$('linked').textContent='Video unavailable. Choose a replacement.';return}
  const link=$('linked')
  link.innerHTML='<video controls playsinline preload="metadata" src="'+mediaUrls.get(item.id)+'"></video><p>'+state(item)+'</p>'
  if(item.status==='completed'){
   link.append(btn('Use transcript',()=>attach(item.id),'link'))
  }else if(p.preview)return
  else if(!db.ready||item.status==='uncertain')link.append(db.ready?' Check the existing job.':' Type the English text below. Live IRIS translation requires the Python edition with a configured key.')
  else{
   const translate=btn(item.job?'Check status':'Translate ASL',async()=>{
    if(!item.job&&!confirm('Send this entire authorized clip to Sign-Speak IRIS 5? This uses credits. The screenshot and form stay local.'))return
    translate.disabled=true
    const initial=f.text
    try{
     for(let j=0;j<90;j++){
      if(g!==generation||!translate.isConnected)return
      translate.textContent='Translating…'
      const result=await api('translate',{id:item.id})
      await refresh()
      if(g!==generation||!translate.isConnected)return
      if(result==='completed'){
       if(f.text===initial)attach(item.id);else drawAnswer()
       return
      }
      if(['failed','canceled'].includes(result)){drawAnswer();return}
      await new Promise(resolve=>setTimeout(resolve,4000))
     }
    }finally{
     if(g===generation&&translate.isConnected){await refresh();if(translate.isConnected)drawAnswer()}
    }
   },'link')
   link.append(translate)
  }
 }
 drawList();drawAnswer()
}
async function exportWork(p){
 if(!p.fields.length||p.fields.some(f=>!f.approved||!f.text.trim()||!f.label.trim()))return toast('Confirm every entry before exporting.')
 popup('Export report','<p>Download a self-contained HTML report with confirmed text'+(p.image?' and the entire screenshot':'')+'. Nothing is sent automatically.</p><label><input type="checkbox" id="includeClips"> Include full signed videos (requires permission)</label><button id="generate" class="primary">Download HTML</button> <button id="plain">Text only</button>')
 const title=p.kind+' · '+p.title
 $('plain').onclick=()=>{
  download([title,...p.fields.map((f,j)=>(j+1)+'. '+f.label+'\n'+f.text)].join('\n\n'),p.kind+'.txt','text/plain')
  modal.close()
 }
 $('generate').onclick=async()=>{
  const b=$('generate'),include=$('includeClips').checked
  b.disabled=true;b.textContent='Preparing…'
  try{
   let html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{font:16px/1.6 system-ui;background:#f4f6fb;color:#17243e;max-width:920px;margin:auto;padding:20px;overflow-wrap:anywhere}section{border-radius:16px;padding:18px;background:white;margin:16px 0}section:target{outline:3px solid #5155ce}h2{font-size:19px}p{white-space:pre-wrap}figure{position:relative;margin:20px}img{display:block;width:100%}a{position:absolute;background:#4548bd;color:white;font-weight:bold;padding:4px 10px;border:2px solid white;border-radius:20px;transform:translate(-50%,-50%)}video{max-width:100%;max-height:420px}</style><h1>'+esc(title)+'</h1>'
   if(p.image){
    const src=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(p.image)})
    html+='<figure><img alt="Annotated screenshot" src="'+src+'">'+p.fields.map((f,j)=>'<a href="#item'+j+'" style="left:'+100*f.x+'%;top:'+100*f.y+'%">'+(j+1)+'</a>').join('')+'</figure>'
   }
   for(const [j,f] of p.fields.entries()){
    if(!b.isConnected)return
    html+='<section id="item'+j+'"><h2>'+(j+1)+'. '+esc(f.label)+'</h2><p>'+esc(f.text)+'</p>'
    if(include&&f.video)html+='<video controls playsinline src="'+await dataURL(f.video)+'"></video>'
    html+='</section>'
   }
   if(!b.isConnected)return
   download(html+'</html>',p.kind+'.html','text/html');modal.close()
  }finally{b.disabled=false;b.textContent='Download HTML'}
 }
}

