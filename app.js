'use strict'
const $=id=>document.getElementById(id), page=$('page'), modal=$('modal')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const time=t=>new Date(Math.max(0,t||0)*1000).toISOString().slice(11,21)
const paths=['M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z','M12 3l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z','M5 3h14v18l-7-5-7 5z','M3 4h7l3 3h8v13H3z','M3 5h18v14H3z M10 9l5 3-5 3z','M3 4h18v13H9l-6 4z M7 9h10M7 13h6','M4 5h16M4 12h16M4 19h11']
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
function btn(label,fn,cls='',title=''){
 const b=document.createElement('button');b.innerHTML=label;b.className=cls;b.title=title
 if(title)b.setAttribute('aria-label',title)
 b.onclick=fn;return b
}
let db,selected='',filter=0,folder='',tab=0,marks=[],tool='',timer,cleanup=()=>{},generation=0
const current=()=>db.items.find(x=>x.id===selected)
function toast(s){clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',6000)}
window.addEventListener('unhandledrejection',e=>{if(modal.open)$('error').textContent=e.reason.message;else toast(e.reason.message)})
async function api(path,data,clip=false){
 const r=await fetch('/'+path,data?{method:'POST',headers:{'X-Studio':'1','X-Clip':clip?'1':'0'},body:data instanceof Blob?data:JSON.stringify(data)}:{})
 const result=await r.json();if(!r.ok)throw Error(result.error||'Server error');return result
}
async function refresh(){db=await api('api');db.items=db.items.filter(i=>i.collection!=='__archived__');$('connection').textContent=typeof browserApi==='function'?'Web demo · Separate browser library':db.ready?'Key configured':'Offline review';sidebar()}
const groups=['Teaching','SignPoint','SignForm','Examples','SignTalk']
const groupOf=i=>i.source==='demo'?'Examples':groups.slice(1).includes(i.collection)?i.collection:'Teaching'
const groupItems=g=>db.items.filter(i=>groupOf(i)===g)
let section='Home',group='Teaching'
function impactPicture(index){
 const [bg,ink,pop]=[
  ['#e9e9ff','#4948b6','#ffc95a'],['#dcf6ef','#087766','#ff955f'],
  ['#fff0dd','#9f4d28','#44b99b'],['#e3efff','#2655a9','#ffc55c']
 ][index]
 const scenes=[
  '<rect x="41" y="17" width="157" height="89" rx="10" fill="white"/><rect x="50" y="26" width="139" height="61" rx="5" fill="#262b57"/><path d="M111 42l26 15-26 15z" fill="white"/><path d="M56 96h126" stroke="#c6c7ec"/><path d="M56 96h55" stroke="currentColor"/><circle cx="111" cy="96" r="5" fill="currentColor"/><circle cx="182" cy="78" r="20" fill="'+pop+'" stroke="currentColor" stroke-width="5"/><path d="M196 93l16 16" stroke="currentColor" stroke-width="7"/>',
  '<rect x="47" y="18" width="145" height="88" rx="10" fill="white"/><path d="M48 38h143" stroke="#acddd4"/><circle cx="59" cy="28" r="3"/><circle cx="69" cy="28" r="3"/><path d="M87 59q28-24 56 0M97 70q18-15 36 0M108 81q7-6 14 0" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="115" cy="91" r="3"/><path d="M166 78Q142 52 142 40a24 24 0 1 1 48 0q0 12-24 38" fill="'+pop+'"/><circle cx="166" cy="40" r="9" fill="white"/>',
  '<rect x="66" y="13" width="102" height="100" rx="9" fill="white"/><rect x="94" y="8" width="46" height="14" rx="6"/><path d="M99 43h48m-48 21h36M99 85h29" stroke="#d3a68d"/><path d="M78 42l5 5 8-11m-13 27 5 5 8-11m-13 27 5 5 8-11" fill="none" stroke="currentColor"/><circle cx="164" cy="83" r="25" fill="'+pop+'"/><rect x="148" y="74" width="21" height="18" rx="4" fill="white"/><path d="M171 80l9-6v18l-9-6" fill="white"/>',
  '<path d="M54 19h89q12 0 12 12v30q0 12-12 12H76L56 88V73q-15 0-15-12V31q0-12 13-12"/><path d="M64 46h1m9-9v18m10-26v34m10-24v14m10-20v26m10-17v8m10-15v22m10-11h1" stroke="white"/><path d="M108 58h79q12 0 12 12v20q0 12-12 12h-2v13l-18-13h-59q-12 0-12-12V70q0-12 12-12" fill="'+pop+'"/><path d="M114 75h67m-67 12h44" stroke="#263456"/>'
 ]
 return '<svg class="impactArt" aria-hidden="true" viewBox="0 0 240 124" style="background:'+bg+';color:'+ink+'" fill="currentColor" stroke-width="4" stroke-linecap="round"><circle cx="120" cy="62" r="60" opacity=".07"/><path d="M26 48h12m-6-6v12m173 9h12m-6-6v12" stroke="currentColor" opacity=".5"/>'+scenes[index]+'</svg>'
}
function openIdea(name){
 if(name==='SignPoint'||name==='SignForm')return workList(name)
 section=name;group='Teaching';home()
 if(name==='SignMemory')$('search').focus()
}
const expanded=new Set(['Video studio'])
function sidebar(){
 if(section!=='SignTalk'||selected)stopTalk()
 const nav=$('nav')
 const label=s=>{const el=document.createElement('small');el.textContent=s;nav.append(el)}
 const hints={SignMemory:'Search and compare',SignReview:'Comment and edit',SignPoint:'Annotate screenshots',SignForm:'Answer in ASL',Library:'Browse by category'}
 const link=(name,index,fn,on)=>{
  const b=btn(icon(index)+esc(name),fn,on?'active':'')
  if(hints[name]){b.dataset.hint=hints[name];b.title=hints[name];b.setAttribute('aria-label',name)}
  if(on)b.setAttribute('aria-current','page')
  nav.append(b)
 }
 nav.replaceChildren()
 link('Home',0,()=>openIdea('Home'),section==='Home')
 link('How it works',3,impactGuide,false)
 if(db.judgePort)link('Judge mode',1,()=>window.open('http://127.0.0.1:'+db.judgePort+'/', '_blank','noopener'),false)
 if(db.judge){
  $('connection').textContent=db.trial?'Judge mode · Limited live':'Judge mode · Replay only'
  document.body.classList.add('judge')
  link('Reset examples',1,resetJudge,false)
  if(!localStorage.getItem(signKey)){
   const samples=groupItems('Teaching').flatMap(i=>{
    const s=i.segments.find(x=>/\bdeaf\b/i.test(x.text))
    return s?[{id:i.id,segment:s.id,concept:'DEAF',variant:'IRIS sentence · Set the sign boundaries'}]:[]
   })
   localStorage.setItem(signKey,JSON.stringify(samples))
  }
 }
 label('TOOLS')
 for(const [name,index] of [['Video studio',4],['SignPoint',5],['SignForm',6]]){
  const video=name==='Video studio'
  const details=document.createElement('details')
  const active=video?['SignMemory','SignReview','Classroom','Visual dictionary','Comparisons'].includes(section):section===name
  details.open=expanded.has(name)||active
  details.innerHTML='<summary>'+icon(index)+name+'</summary>'
  details.ontoggle=()=>{if(details.isConnected)details.open?expanded.add(name):expanded.delete(name)}
  const entry=(text,action,on=false)=>details.append(btn(text,action,on?'active':''))
  if(video){
   entry('SignMemory',()=>openIdea('SignMemory'),section==='SignMemory')
   entry('SignReview',()=>openIdea('SignReview'),section==='SignReview')
   entry('Classroom',()=>classroom(),section==='Classroom')
   entry('Visual dictionary',()=>dictionary(),section==='Visual dictionary')
   entry('Comparisons',()=>showPairs('Teaching'),section==='Comparisons')
  }else{
   entry(name==='SignPoint'?'Image projects':'Form projects',()=>workList(name),active)
   if(name==='SignPoint')entry('Wi-Fi · Cannot connect',()=>startExample(name,true))
   if(name==='SignForm')entry('Workshop example',()=>startExample(name))
   entry('Videos',()=>browseGroup(name))
  }
  nav.append(details)
 }
 link('SignTalk',5,()=>openIdea('SignTalk'),section==='SignTalk')
 if(db.ready)link('API dashboard',0,metrics,false)
 label('MY FILES')
 link('Library',3,()=>browseGroup('Teaching'),section==='Library'&&!filter&&!folder)
 const folders=group==='Teaching'&&section==='Library'?[...new Set(groupItems(group).map(i=>i.collection).filter(Boolean))]:[]
 $('folders').replaceChildren(...folders.map(s=>btn(icon(3)+esc(s),()=>home(0,s),folder===s?'active':'')))
 const project=['SignPoint','SignForm','SignTalk'].includes(section)
 document.querySelector('header').classList.toggle('projectHead',project)
 $('where').textContent=selected?'SignReview':section
 $('memorySearch').hidden=section!=='SignMemory'||!!selected
 $('tryWord').hidden=!groupItems('Teaching').some(i=>i.segments.some(s=>/\bdeaf\b/i.test(s.text)))
}
function browseGroup(name){
 section='Library';group=name;home()
}
function groupBar(el){
 for(const name of groups){
  const b=btn((name==='Teaching'?'Video studio':name)+' · '+groupItems(name).length,()=>browseGroup(name),name===group?'active':'')
  b.setAttribute('aria-pressed',String(name===group));el.append(b)
 }
}
function guide(){
 page.innerHTML='<div class="studioIntro"><span>SignAccess Studio &nbsp; / &nbsp; Sign-Speak IRIS 5</span><h1>Start in ASL. Stay in control.</h1><p>Find a lesson, report a problem, register for a workshop or talk to someone who doesn’t sign. Sign-Speak translates. You decide what to share.</p></div>'+
 '<section class="impactBlock"><h2>Real-life impact</h2><div id="teaching"></div></section>'+
 '<section class="creator panel"><div class="monogram" aria-hidden="true">FG</div><div><h2>Fabrizio Gianasso</h2><strong>Deaf software developer · Italian Sign Language (LIS) teacher</strong><p>I teach LIS, and I also use ASL. In my classes, a written translation can’t show how two people sign the same idea. That’s why I built SignAccess Studio around the original video. Sign-Speak helps people find a moment, check its meaning and decide what to share.</p></div></section>'+
 '<div class="row libraryHead"><h2>Library</h2><div class="tools" id="groups"></div></div><div id="grid" class="grid"></div>'
 const situations=[
  ['Education','Find a sign in a lesson','IRIS 5 adds timestamps to English translations. A teacher can replay two examples and let students interpret the signing before revealing the text.','Search lessons',()=>openIdea('SignMemory')],
  ['Customer support','Get help without a call','When Wi-Fi fails, point to the error and explain it in ASL. Check the IRIS translation and ask support to reply by text.','Open Wi-Fi support',()=>startExample('SignPoint')],
  ['Everyday services','Register for a workshop','Answer each question in ASL. Review the English draft from IRIS before sharing a request for slides in advance.','Open registration',()=>startExample('SignForm')],
  ['Communication','Talk across languages','Sign-Speak turns ASL into English speech and captions the spoken reply. Choose automatic voice or check the words first.','Start conversation',()=>openIdea('SignTalk')]
 ]
 situations.forEach(([category,title,copy,action,run],j)=>{
  const card=document.createElement('section')
  card.className='panel idea impactCard'
  card.innerHTML=impactPicture(j)+'<small>'+category+'</small><h3>'+title+'</h3><p>'+copy+'</p>'
  card.append(btn(action+' →',run,'link'))
  $('teaching').append(card)
 })
 const heading=page.querySelector('.impactBlock h2')
 const shortcuts=document.createElement('div')
 shortcuts.className='tools impactLinks'
 shortcuts.append(btn('Review a video',()=>openIdea('SignReview')),btn('Open classroom',()=>classroom()))
 heading.insertAdjacentHTML('beforebegin','<div class="row impactHead"></div>')
 page.querySelector('.impactHead').append(heading,shortcuts)
 if(db.judge){
  const intro=page.querySelector('.studioIntro')
  intro.querySelector('span').textContent='JUDGE MODE · SAVED IRIS 5 RESULTS'
  intro.querySelector('h1').textContent='SignAccess Studio'
  intro.querySelector('p').textContent='Start with two full ASL lessons. Explore saved translations for free or try a limited live conversation.'
  if(db.trial)intro.append(btn('Try SignTalk Live',()=>openIdea('SignTalk'),'primary'))
  intro.append(btn('Try Sign Precision',()=>dictionary()))
 }
 page.querySelector('.studioIntro').append(btn('How Sign-Speak helps →',impactGuide,'link'))

 if(typeof browserApi==='undefined'&&!db.judge&&!db.items.some(i=>i.id==='full-1')){
  page.querySelector('.studioIntro').append(btn('Load demo workspace',async e=>{
   const b=e.currentTarget
   b.disabled=true;b.textContent='Downloading examples…'
   try{await api('load-demo',{});await refresh();home();toast('Examples ready. Search for DEAF in SignMemory.')}
   catch{toast('Could not load examples. Check your connection and retry.')}
   finally{b.disabled=false;b.textContent='Load demo workspace'}
  },'primary'))
 }
 groupBar($('groups'))
 if(!$('tryWord').hidden){
  const demo=document.createElement('section')
  demo.className='demoLaunch'
  demo.innerHTML='<div><strong>How do two signers express “DEAF”?</strong><p>Saved IRIS 5 translations · No camera or API key needed</p></div>'
  const examples=groupItems('Teaching').filter(i=>i.available&&i.segments.some(s=>/\bdeaf\b/i.test(s.text)))
  const faces=document.createElement('div')
  faces.className='pairPosters'
  for(const item of examples.slice(0,2)){
   const v=previewPlayer(item)
   v.removeAttribute('poster')
   v.onloadedmetadata=()=>v.currentTime=item.segments.find(s=>/\bdeaf\b/i.test(s.text)).start+.2
   faces.append(v)
  }
  demo.append(faces)
  demo.firstChild.innerHTML='<small>GUIDED DEMO &nbsp; / &nbsp; ASL</small><h2>How do signers express “DEAF”?</h2><p>Watch the same concept in two conversations. Slow down the videos and compare handshape, movement and facial expression.</p><div class="tools"></div>'
  const actions=demo.querySelector('.tools')
  actions.append(btn('Guided tour',tour))
  actions.prepend(btn('▶ Preview “DEAF”',()=>{openIdea('SignMemory');$('tryWord').click();$('grid').querySelector('.hit')?.click()},'primary'))
  const route=document.createElement('p')
  route.className='tourRoute'
  route.textContent='8 guided steps · No camera needed for saved examples'
  actions.after(route)
  if(examples.length>1)actions.append(btn('Compare now',()=>{openIdea('SignMemory');$('tryWord').click();$('compare').click()}))
  else demo.querySelector('h2').textContent='Find “DEAF” in a signed video'
  page.querySelector('.impactBlock').before(demo)
 }
}
let matches=[],scope='All',position=-1,returnY=0
function highlight(value){
 const term=$('search').value.trim()
 if(!term)return esc(value)
 const literal=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 return String(value).split(new RegExp('('+literal+')','giu')).map((part,k)=>k%2?'<mark>'+esc(part)+'</mark>':esc(part)).join('')
}
function openMatch(k){
 if(!selected)returnY=window.scrollY
 const {id,n}=matches[k]
 review(id,n.start??n.time,n.kind?0:1,n.marks,k)
}
function matchBar(v,k){
 const bar=document.createElement('div')
 bar.className='matchbar row'
 const {n}=matches[k]
 const controls=document.createElement('div')
 controls.className='tools'
 const prev=btn('‹ Previous',()=>openMatch(k-1)),next=btn('Next ›',()=>openMatch(k+1))
 prev.disabled=k===0;next.disabled=k===matches.length-1
 controls.append(prev,next)
 if(n.end>n.start){
  const loop=btn('Loop segment',async()=>{
   if(loop.getAttribute('aria-pressed')==='true'){v.pause();reset();return}
   v.currentTime=n.start;loop.setAttribute('aria-pressed','true');loop.classList.add('active')
   try{await v.play()}catch(e){reset();throw e}
  })
  function reset(){loop.setAttribute('aria-pressed','false');loop.classList.remove('active')}
  reset()
  let frame
  function repeat(){
   if(!v.isConnected||!loop.classList.contains('active'))return
   if(v.currentTime>=n.end)v.currentTime=n.start
   frame=requestAnimationFrame(repeat)
  }
  v.addEventListener('playing',()=>{cancelAnimationFrame(frame);repeat()})
  v.addEventListener('pause',()=>{if(!v.ended)reset()})
  v.addEventListener('ended',()=>{
   if(loop.classList.contains('active')&&v.isConnected){v.currentTime=n.start;v.play().catch(reset)}
  })
  controls.append(loop)
 }
 bar.innerHTML='<strong role="status">Match '+(k+1)+' of '+matches.length+' · '+time(n.start??n.time)+'</strong>'
 bar.append(controls)
 page.firstChild.after(bar)
 bar.querySelector('strong').tabIndex=-1
 bar.querySelector('strong').focus({preventScroll:true})
}
function home(i=0,f=''){filter=i;folder=f;scope='All';$('search').value='';library();window.scrollTo(0,0)}
function library(){
 endPreview()
 generation++;selected='';sidebar();matches=[];position=-1
 const q=$('search').value.trim().toLowerCase(),all=groupItems(group)
 if(section==='SignTalk')return conversation()
 if(section==='Visual dictionary')return dictionary()
 if(section==='SignMemory')return memoryResults(all,q)
 if(section==='SignReview')return reviewList(all)
 const heading=filter===1?'Favorites':filter===2?'Bookmarks':folder||section
 if(section==='Home')guide()
 else{
  page.innerHTML='<h1>'+esc(heading)+'</h1><p>Choose a category to browse its videos.</p><div class="tools" id="browse"></div><div id="grid" class="grid"></div>'
  groupBar($('browse'))
  for(const [j,label] of ['All videos','Favorites','Bookmarks'].entries())$('browse').append(btn(label,()=>home(j),!folder&&filter===j?'active':''))
 }
 for(const i of all){
  if((folder&&i.collection!==folder)||(filter===1&&!i.favorite))continue
  const hits=filter===2?i.notes.filter(n=>n.kind==='Bookmark'):[]
  if(filter===2&&!hits.length)continue
  const card=document.createElement('article'),open=()=>review(i.id)
  const thumb=btn((db.ffmpeg&&i.available?'<img alt="" src="/poster/'+i.id+'">':'')+'<span>▶ '+(i.available?'Open review':'File missing')+'</span>',open,'thumb','Open '+i.title)
  thumb.disabled=!i.available
  card.append(thumb)
  const info=document.createElement('div');info.className='info'
  info.innerHTML='<div class="row"></div><p>'+esc(i.collection||(group==='Teaching'?'Video studio':group))+' · '+i.notes.length+' notes</p><div class="row"><span class="'+(i.status==='completed'?'good':'muted')+'">'+state(i)+'</span></div>'
  info.firstChild.append(btn(highlight(i.title),open,'link'),btn(i.favorite?'★':'☆',async()=>{await api('edit',{id:i.id,favorite:!i.favorite});await refresh();library()},'','Toggle favorite for '+i.title))
  info.lastChild.append(btn('Edit',()=>edit(i),'link'))
  if(hits.length)info.querySelector('p').textContent=hits.length?hits.length+' timed '+(hits.length===1?'match':'matches'):'Title match'
  for(const n of hits){
   const k=matches.push({id:i.id,n})-1
   const b=btn('<time>'+time(n.start??n.time)+' · '+esc(n.kind||'Transcript')+'</time>'+highlight(n.text||n.kind),()=>openMatch(k),'block hit')
   b.disabled=!i.available;info.append(b)
  }
  card.append(info);$('grid').append(card)
 }
 const count=$('grid').children.length
 if(!count){
  const empty=document.createElement('section');empty.className='panel'
  empty.innerHTML='<h2>'+(q?'No matching videos':'No videos in '+(group==='Teaching'?'Video studio':group))+'</h2><p>'+(q?'Try another word or filter.':'Import a clip here, or start a guided project without a video.')+'</p>'
  if(!q)empty.append(btn('Open Wi-Fi feedback →',()=>workList('SignPoint'),'link'))
  $('grid').append(empty)
 }
}
const pairKey='signreview.comparisons.v1'
function savedPairs(){
 try{return JSON.parse(localStorage.getItem(pairKey)||'[]')}catch{return []}
}
function storePairs(entries){
 try{localStorage.setItem(pairKey,JSON.stringify(entries));return true}
 catch{return false}
}
function showPairs(category=group){
 section='Comparisons';group=category
 generation++;selected='';filter=3;folder='';scope='All';$('search').value='';sidebar()
 page.innerHTML='<h1>Saved comparisons</h1><p>Saved in this browser on this device. Clearing site data removes these comparisons.</p><div class="grid" id="pairList"></div>'
 const list=$('pairList')
 if(group==='Examples')page.querySelector('h1').textContent='Example comparisons'
 const allowed=new Set(groupItems(group).map(i=>i.id))
 for(const pair of savedPairs()){
  if(!pair.ranges.every(ref=>allowed.has(ref.id)))continue
  const card=document.createElement('section')
  card.className='panel savedPair'
  card.innerHTML='<h2>'+esc(pair.name)+'</h2><p>'+esc(pair.rate)+'× · '+(pair.sync?'Restart together':'Independent loops')+'</p>'
  const clips=[]
  let changed=false
  for(const [j,ref] of pair.ranges.entries()){
   const item=groupItems(group).find(i=>i.id===ref.id)
   const n=item?.segments.find(s=>s.id===ref.segment)
   const line=document.createElement('div')
   line.className='entry'
   line.innerHTML='<strong>'+(j?'B':'A')+' · '+esc(item?.title||'Missing video')+'</strong><p>'+cueTime(ref.a)+' – '+cueTime(ref.b)+'</p>'
   if(n&&item.available){
    changed ||= ref.a<n.start||ref.b>n.end
    clips.push({id:item.id,n,ref})
    line.append(document.createTextNode(n.text))
   }else line.append('Video or subtitle unavailable. Restore it to reopen this comparison.')
   card.append(line)
  }
  if(pair.note){const note=document.createElement('p');note.className='observation';note.textContent=pair.note;card.append(note)}
  if(changed)card.append('Subtitle timing changed. Saved loop times are preserved.')
  const tools=document.createElement('div');tools.className='tools'
  const open=btn('Open comparison',()=>compareClips(clips,pair),'primary')
  open.disabled=clips.length!==2
  tools.append(open,btn('Remove',()=>{
   if(!confirm('Remove this saved comparison? Videos and subtitles will stay unchanged.'))return
   if(storePairs(savedPairs().filter(x=>x.key!==pair.key)))showPairs()
   else toast('Unable to update browser storage.')
  },'danger'))
  card.append(tools);list.append(card)
 }
 if(!list.children.length)list.innerHTML='<div class="panel">Search for a word with two timed results. Choose Compare in loop, then Save comparison.</div>'
 window.scrollTo(0,0)
}
function compareClips(clips,saved=null){
 const box=document.createElement('dialog')
 box.className='compare'
 box.setAttribute('aria-labelledby','compareTitle')
 box.innerHTML='<div class="row"><h2 id="compareTitle">Compare · '+esc(saved?.name||$('search').value.trim())+'</h2><button id="leave">Close ✕</button></div>'+
  '<p>IRIS times the whole sentence. Pause, scrub and set the start and end to isolate a sign.</p>'+
  '<div class="tools"><button id="both" class="primary">Play both</button><button id="restart">↺ Restart both</button>'+
  '<label>Speed <select id="rate"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value=".75">0.75×</option><option value="1" selected>1×</option></select></label>'+
  '<label><input id="syncLoops" type="checkbox"> Restart together</label><button id="savePair" disabled>Save comparison</button></div>'+
  '<form id="pairForm" hidden><label>Name<input class="block" id="pairName" required maxlength="100"></label><label>Observation (optional)<textarea rows="2" maxlength="1500" id="pairNote" placeholder="What changes between A and B?"></textarea></label><div class="tools"><button class="primary" id="commitPair">Save</button><button type="button" id="cancelPair">Cancel</button></div><p>Stored in this browser only.</p></form>'+
  '<div class="pair"></div><p role="status" id="pairStatus"></p>'
 document.body.append(box)
 if(saved){$('rate').value=saved.rate;$('syncLoops').checked=saved.sync}
 $('pairName').value=saved?.name||$('search').value.trim().slice(0,100)
 $('pairNote').value=saved?.note||''
 const title=m=>db.items.find(i=>i.id===m.id).title
 const panes=['A','B'].map(letter=>{
  const card=document.createElement('section')
  card.className='panel'
  card.innerHTML='<label class="picker"><strong>'+letter+'</strong><select aria-label="Clip '+letter+'"></select></label>'+
   '<video muted playsinline aria-label="Signed video '+letter+'"></video>'+
   '<input type="range" step="0.01" aria-label="Scrub '+letter+'"><div class="row"><output></output><time></time></div>'+
   '<div class="tools"><button>Set start</button><button>Set end</button><button>Reset</button></div><div class="quote"></div>'
  box.querySelector('.pair').append(card)
  const pick=card.querySelector('select'),v=card.querySelector('video'),slider=card.querySelector('input')
  clips.forEach((m,j)=>pick.add(new Option(title(m)+' · '+time(m.n.start)+' · '+m.n.text.slice(0,55),j)))
  const [start,end,reset]=card.querySelectorAll('button')
  const pane={pick,v,slider,card,start,end,reset,letter}
  v.muted=true
  return pane
 })
 let playing=false,frame,run=0
 function pause(){
  run++;playing=false;cancelAnimationFrame(frame)
  for(const p of panes)p.v.pause()
  $('both').textContent='Play both'
 }
 function display(p){
  p.slider.value=p.v.currentTime
  p.card.querySelector('output').textContent=time(p.v.currentTime)
  p.card.querySelector('time').textContent=time(p.a)+' – '+time(p.b)
 }
 function failed(){
  pause();$('pairStatus').textContent='Playback unavailable. Choose another clip or press Play both to retry.'
 }
 function animate(){
  if(!playing||!box.open)return
  const together=$('syncLoops').checked
  for(const p of panes){
   if(p.v.currentTime>=p.b||p.v.ended){
    if(together){p.v.pause();p.waiting=true}
    else restart(p)
   }
   display(p)
  }
  if(together&&panes.every(p=>p.waiting))panes.forEach(restart)
  frame=requestAnimationFrame(animate)
 }
 function playVideo(p){
  const token=run
  p.v.playbackRate=Number($('rate').value)
  p.v.play().catch(()=>{if(token===run)failed()})
 }
 function restart(p){
  p.waiting=false;p.v.currentTime=p.a;playVideo(p)
 }
 function play(rewind){
  pause();playing=true;$('both').textContent='Pause both';$('pairStatus').textContent=''
  for(const p of panes){
   if(rewind||p.v.currentTime<p.a||p.v.currentTime>=p.b||p.waiting)restart(p)
   else playVideo(p)
  }
  frame=requestAnimationFrame(animate)
 }
 function loadPair(){
  pause()
  const token=run
  $('pairStatus').textContent='Loading clips…'
  $('both').disabled=$('restart').disabled=$('savePair').disabled=$('commitPair').disabled=true
  for(const p of panes){
   const {id,n,ref}=clips[p.pick.selectedIndex]
   const keepRange=p.n===n&&p.ready
   p.n=n;p.ready=false;p.waiting=false
   p.card.querySelector('.quote').innerHTML=highlight(n.text)
   p.card.querySelectorAll('button,input').forEach(el=>el.disabled=true)
   p.v.onerror=()=>{if(token===run)failed()}
   p.v.onloadedmetadata=()=>{
    if(token!==run)return
    if(!keepRange){p.a=ref?.a??n.start;p.b=Math.min(ref?.b??n.end,p.v.duration)}
    if(!(p.b>p.a))return failed()
    p.slider.min=Math.min(n.start,p.a);p.slider.max=Math.min(Math.max(n.end,p.b),p.v.duration)
    p.v.currentTime=p.a;display(p)
   }
   p.v.oncanplay=()=>{
    if(token!==run||p.v.seeking||p.ready)return
    p.ready=true
    if(panes.every(x=>x.ready)){
     for(const x of panes)x.card.querySelectorAll('button,input').forEach(el=>el.disabled=false)
     $('both').disabled=$('restart').disabled=$('savePair').disabled=$('commitPair').disabled=false
     if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('pairStatus').textContent='Ready. Press Play both to start.'
     else play(true)
    }
   }
   p.v.src='/media/'+id
  }
 }
 const other=clips.findIndex(m=>m.id!==clips[0].id)
 panes[1].pick.selectedIndex=other<0?1:other
 for(const p of panes){
  p.pick.onchange=()=>{
   const peer=panes.find(x=>x!==p)
   if(peer.pick.value===p.pick.value)peer.pick.selectedIndex=Number(p.pick.dataset.previous)
   for(const x of panes)x.pick.dataset.previous=x.pick.value
   loadPair()
  }
  p.pick.dataset.previous=p.pick.value
  p.slider.oninput=()=>{pause();p.v.currentTime=+p.slider.value;display(p)}
  function trim(side){
   pause()
   const t=p.v.currentTime
   if(side==='start'&&t+.1<p.b)p.a=t
   else if(side==='end'&&t-.1>p.a)p.b=t
   else if(side==='reset'){p.a=p.n.start;p.b=Math.min(p.v.duration,p.n.end);p.v.currentTime=p.a}
   else{$('pairStatus').textContent='Keep at least 0.1 seconds between start and end.';return}
   $('pairStatus').textContent='Loop '+p.letter+' updated. Restart both to compare.'
   display(p)
  }
  p.start.onclick=()=>trim('start');p.end.onclick=()=>trim('end');p.reset.onclick=()=>trim('reset')
 }
 let savedKey=saved?.key
 $('savePair').textContent=savedKey?'Update comparison':'Save comparison'
 $('savePair').onclick=()=>{
  pause();$('pairForm').hidden=false;$('pairName').focus();$('pairName').select()
 }
 $('cancelPair').onclick=()=>{$('pairForm').hidden=true;$('savePair').focus()}
 $('pairForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('pairName').value.trim()
  if(!name){$('pairName').focus();return}
  const ranges=panes.map(p=>({id:clips[p.pick.selectedIndex].id,segment:p.n.id,a:p.a,b:p.b}))
  const pair={key:savedKey||crypto.randomUUID(),name,note:$('pairNote').value.trim(),ranges,rate:$('rate').value,sync:$('syncLoops').checked}
  if(!storePairs([pair,...savedPairs().filter(x=>x.key!==pair.key)])){
   $('pairStatus').textContent='Browser storage unavailable. Check your site settings.';return
  }
  if(saved){
   savedKey=pair.key
   panes.forEach((p,j)=>clips[p.pick.selectedIndex].ref=ranges[j])
   $('compareTitle').textContent='Compare · '+name
  }
  $('pairForm').hidden=true;$('savePair').focus()
  $('pairStatus').textContent='Saved in Comparisons · '+name
 }
 $('leave').onclick=()=>box.close()
 $('both').onclick=()=>playing?pause():play(false)
 $('restart').onclick=()=>play(true)
 $('rate').onchange=()=>panes.forEach(p=>p.v.playbackRate=Number($('rate').value))
 $('syncLoops').onchange=()=>{if(playing)play(true)}
 box.onclose=()=>{pause();for(const p of panes){p.v.removeAttribute('src');p.v.load()}box.remove();if(saved&&section==='Comparisons')showPairs()}
 box.showModal();loadPair()
}
function state(o){return o.status==='completed'?(o.confirmed?'✓ Reviewed':'IRIS 5 · Draft'):o.status==='idle'?'Local video':esc(o.status)}
function popup(title,body){
 modal.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button id="close" aria-label="Close">✕</button></div>'+body+'<p role="alert" id="error"></p>'
 $('close').onclick=()=>modal.close();modal.showModal()
}
modal.onclose=()=>{cleanup();cleanup=()=>{};modal.innerHTML=''}
function edit(i){
 popup('Video details','<label>Title<input id="name" class="block"></label><label>Collection<input class="block" id="group" placeholder="e.g. Lessons"></label><button class="primary" id="save">Save changes</button>')
 const label=document.createElement('label')
 label.innerHTML='Library category<select class="block" id="category"></select>'
 $('group').parentElement.before(label)
 for(const name of groups)$('category').add(new Option(name==='Teaching'?'Video studio':name,name))
 $('category').value=groupOf(i)
 $('category').disabled=i.source==='demo'
 $('category').onchange=()=>{$('group').parentElement.style.display=$('category').value==='Teaching'?'block':'none'}
 $('category').onchange()
 $('name').value=i.title;$('group').value=groupOf(i)==='Teaching'?i.collection:''
 $('save').onclick=async()=>{
  const target=$('category').value,collection=target==='Teaching'?$('group').value.trim():target
  if(target==='Teaching'&&groups.slice(1).includes(collection))return $('error').textContent='Use the category menu for SignPoint or SignForm.'
  await api('edit',{id:i.id,title:$('name').value.trim()||i.title,collection})
  modal.close();await refresh()
  if(group!==target||folder!==''||section==='Home')browseGroup(target)
  else library()
 }
}
async function review(id,t=0,p=0,overlay=[],k=-1){
 if(!selected)returnY=window.scrollY
 const g=++generation;selected=id;tab=p;marks=overlay||[];tool='';position=k;sidebar()
 const i=current()
 page.innerHTML='<div class="row"><div><button class="link" id="back">‹ Library</button><h1>'+esc(i.title)+'</h1></div><div class="tools" id="exports"></div></div>'+
 '<div class="work"><section class="panel"><div class="stage" id="stage"><video id="v" controls playsinline preload="metadata"></video><canvas aria-label="Drawing area" id="canvas"></canvas></div><div class="caption" id="caption"></div><div id="track" class="track"></div><div class="tools" id="draw"></div><div class="tools" id="actions"></div><p>Pause to mark a detail. Save your drawing with a comment or bookmark. Captions appear below the video.</p></section><section class="panel"><div class="row" id="tabs"></div><div id="feed" class="feed"></div></section></div>'
 $('back').textContent=$('search').value.trim()?'‹ Back to results':'‹ '+section
 $('back').onclick=()=>{library();window.scrollTo(0,returnY);document.querySelectorAll('.hit')[k]?.focus({preventScroll:true})}
 const v=$('v')
 const editHere=btn('✎ Edit subtitle',()=>{
  const s=current().segments.find(x=>x.start<=v.currentTime&&v.currentTime<x.end)
  if(s)editSubtitle(s)
  else{tab=1;feed();$('tabs').scrollIntoView({block:'center'})}
 },'link')
 editHere.id='editHere'
 editHere.textContent='View transcript'
 const strip=document.createElement('div')
 $('exports').append(btn('Before &amp; After',()=>changes(current())))
 strip.className='subtitleStrip'
 $('caption').setAttribute('aria-live','polite');$('caption').setAttribute('aria-atomic','true')
 $('caption').before(strip);strip.append($('caption'),editHere)
 const addCue=btn('＋ Add subtitle',()=>editSubtitle(),'link')
 addCue.id='addCue';strip.append(addCue)
 if(k>=0)matchBar(v,k)
 const speed=document.createElement('select')
 speed.setAttribute('aria-label','Playback speed')
 for(const r of [.25,.5,.75,1,1.25,1.5,2])speed.add(new Option(r+'×',r,r===1,r===1))
 speed.onchange=()=>v.playbackRate=Number(speed.value)
 $('draw').append(speed,btn('− 0.1s',()=>jump(Math.max(0,v.currentTime-.1))),btn('+ 0.1s',()=>jump(Math.min(v.duration,v.currentTime+.1))))
 v.onloadedmetadata=()=>{if(g!==generation)return;v.currentTime=t;timeline();paint()}
 v.onerror=()=>toast('Video unavailable. Check the original file or import an H.264 MP4.')
 v.src='/media/'+id
 v.onplay=()=>{marks=[];setTool('');document.querySelectorAll('.entry video').forEach(x=>x.pause())}
 v.ontimeupdate=()=>{
  const pos=v.currentTime,seg=current()?.segments.find(s=>s.start<=pos&&pos<s.end)
  if(g!==generation)return
  if($('caption').textContent!==(seg?.text||''))$('caption').innerHTML=highlight(seg?.text||'')
  editHere.textContent=seg?'✎ Edit subtitle':'View transcript'
  for(const x of document.querySelectorAll('#feed [data-start]')){
   const active=+x.dataset.start<=pos&&+x.dataset.end>pos
   const entering=active&&!x.classList.contains('current')
   x.classList.toggle('current',active)
   if(active)x.setAttribute('aria-current','true')
   else x.removeAttribute('aria-current')
   if(entering&&$('followCue')?.checked){
    const f=$('feed')
    f.scrollTop+=x.getBoundingClientRect().top-f.getBoundingClientRect().top-f.clientHeight/3
   }
  }
 }
 $('exports').append(btn('Export review',share),btn('Subtitles',subtitles))
 for(const name of ['Circle','Arrow','Pen'])$('draw').append(btn(name,()=>setTool(tool===name?'':name)))
 $('draw').append(btn('Undo',()=>{marks=marks.slice(0,-1);paint()}),btn('Clear',()=>{marks=[];setTool('')}))
 if(!db.judge)$('actions').append(btn('＋ ASL feedback',()=>compose(true),'primary'))
 $('actions').append(btn('Text note',()=>compose(false)),btn('Bookmark',()=>saveNote('Bookmark','Bookmark',null,v.currentTime)))
 setupCanvas();feed();window.scrollTo(0,0)
 if(i.job&&['queued','processing','in_progress'].includes(i.status))poll(i,null,g)
}
function jump(t,m=[]){$('v').pause();$('v').currentTime=t;marks=m||[];setTool('')}
function timeline(){
 const v=$('v');if(!v||!v.duration)return
 $('track').replaceChildren(...current().notes.map((n,j)=>{const b=btn(j+1,()=>{jump(n.time,n.marks);tab=0;feed();$('n'+n.id).scrollIntoView({block:'nearest'})},'',n.kind+' '+time(n.time));b.style.left=100*n.time/v.duration+'%';return b}))
}
function setTool(s){
 tool=s;if(tool)$('v').pause()
 $('stage').classList.toggle('draw',!!tool)
 for(const b of $('draw').querySelectorAll('button')){b.classList.toggle('active',b.textContent===tool);if(['Circle','Arrow','Pen'].includes(b.textContent))b.setAttribute('aria-pressed',String(b.textContent===tool))}
 paint()
}
function setupCanvas(){
 const c=$('canvas');let stroke
 function point(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);stroke={tool,points:[point(e)]};marks=[...marks,stroke]}
 c.onpointermove=e=>{if(stroke){if(tool!=='Pen')stroke.points.length=1;stroke.points.push(point(e));paint()}}
 c.onpointerup=c.onpointercancel=()=>stroke=null
}
function paint(){
 const c=$('canvas');if(!c)return
 const v=$('v'),w=v.videoWidth,h=v.videoHeight
 if(!w||!h)return
 const r=Math.min(v.clientWidth/w,v.clientHeight/h)
 Object.assign(c.style,{width:w*r+'px',height:h*r+'px',left:(v.clientWidth-w*r)/2+'px',top:(v.clientHeight-h*r)/2+'px'})
 c.width=w;c.height=h
 const ctx=c.getContext('2d');ctx.lineWidth=Math.max(w,h)/150;ctx.lineCap='round';ctx.strokeStyle='#ffdc42';ctx.shadowColor='black';ctx.shadowBlur=4
 for(const m of marks){
 const pts=m.points.map(([x,y])=>[x*w,y*h]),[x,y]=pts[0],[u,v]=pts.at(-1)
 ctx.beginPath();if(m.tool==='Circle')ctx.ellipse((x+u)/2,(y+v)/2,Math.abs(u-x)/2,Math.abs(v-y)/2,0,0,7)
 else{ctx.moveTo(x,y);for(const p of pts)ctx.lineTo(...p)
 if(m.tool==='Arrow')for(const a of [-.55,.55]){const angle=Math.atan2(v-y,u-x)+a;ctx.moveTo(u,v);ctx.lineTo(u-ctx.lineWidth*4*Math.cos(angle),v-ctx.lineWidth*4*Math.sin(angle))}}
 ctx.stroke()}
}
window.addEventListener('resize',paint)
let followTranscript=true
function feed(){
 const i=current(),f=$('feed');f.replaceChildren()
 $('tabs').replaceChildren(...['Feedback · '+i.notes.length,'Transcript'].map((s,j)=>btn(s,()=>{tab=j;feed()},tab===j?'active':'')))
 if(tab){
  const label=document.createElement('label')
  label.innerHTML='<input type="checkbox" id="followCue"> Follow playback'
  $('tabs').append(label)
  $('followCue').checked=followTranscript
  $('followCue').onchange=e=>followTranscript=e.target.checked
 }
 if(!tab){
 if(!i.notes.length)f.innerHTML='<p class="empty">Pause at a moment and leave your first comment in ASL or text.</p>'
 for(const n of [...i.notes].sort((a,b)=>a.time-b.time)){
 const e=document.createElement('div');e.className='entry';e.id='n'+n.id
 e.append(btn(time(n.time)+' · '+esc(n.kind)+(n.marks.length?' · Drawing':''),()=>jump(n.time,n.marks),'link'))
 if(n.clip){const clip=document.createElement('video');clip.controls=true;clip.playsInline=true;clip.preload='metadata';clip.src='/media/'+n.clip;clip.onplay=()=>jump(n.time,n.marks);e.append(clip)}
 const text=document.createElement('div');text.innerHTML=highlight(n.text);e.append(text)
 if(n.clip)translationControls(e,i,n)
 else e.append(btn('Edit',()=>confirmText(i,n),'link'))
 f.append(e)
 }
 }else{
 translationControls(f,i)
 if(i.deleted?.length){
  const bin=document.createElement('details')
  bin.innerHTML='<summary>Deleted subtitles ('+i.deleted.length+')</summary>'
  for(const s of i.deleted){
   const row=document.createElement('div');row.className='entry'
   row.append(time(s.start)+' · '+s.text,btn('Restore',()=>changeSubtitle(i,s,'restore'),'link'))
   bin.append(row)
  }
  f.append(bin)
 }
 if(!i.segments.length)f.append(document.createTextNode(i.deleted?.length?'No active subtitles.':i.text||'Translate this video to search its signed content.'))
 for(const s of i.segments){
 const b=btn('<time>'+cueTime(s.start)+' – '+cueTime(s.end)+(s.manual?' · Manual':'')+'</time><br>'+highlight(s.text),()=>jump(s.start),'block')
 const row=document.createElement('div');row.className='cue'
 b.dataset.start=s.start;b.dataset.end=s.end
 row.append(btn('Edit',()=>editSubtitle(s),'link','Edit subtitle at '+time(s.start)),b);f.append(row)
 }}
 timeline()
 const target=matches[position]?.n
 if(target){
  const el=target.kind?$('n'+target.id):f.querySelector('[data-start="'+target.start+'"]')
  if(el)f.scrollTop+=el.getBoundingClientRect().top-f.getBoundingClientRect().top
 }
}
function translationControls(e,i,n){
 const o=n||i,d=document.createElement('div');d.className='tools';d.innerHTML='<span class="muted">'+state(o)+'</span>'
 if(o.status==='completed'){
  if(n||i.segments.length||!i.deleted?.length)d.append(btn('Review text',()=>confirmText(i,n),'link'))
 }
 else if(o.status==='uncertain')d.append('Verify job in portal.')
 else if(db.ready)d.append(btn(o.job?'Check status':'Translate ASL',()=>o.job?poll(i,n,generation):consent(i,n),'link'))
 else d.append('Live ASL needs a server key. Try the Wi-Fi example.')
 e.append(d)
}
function consent(i,n){
 popup('Translate ASL to English','<p>This sends the '+(n?'signed comment':'entire video')+' to Sign-Speak IRIS 5 and uses API credit. Results are drafts. Only proceed with authorization from everyone shown.</p><button id="send" class="primary">Authorized · Translate</button>')
 $('send').onclick=()=>{modal.close();poll(i,n,generation)}
}
const busy=new Set()
async function poll(i,n,g){
 const key=n?.id||i.id;if(busy.has(key))return
 busy.add(key);toast('IRIS 5 is processing the video…')
 try{
 for(let j=0;j<90;j++){
 const status=await api('translate',{id:i.id,note:n?.id})
 await refresh()
 if(g!==generation)return
 if(j===0||['completed','failed','canceled'].includes(status))feed()
 if(['completed','failed','canceled'].includes(status)){toast('IRIS 5 · '+status);return}
 await new Promise(r=>setTimeout(r,4000))
 if(g!==generation)return
 }
 toast('Still processing. Use Check status later.')
 }finally{busy.delete(key)}
}
function redrawSubtitles(){
 document.querySelector('.matchbar')?.remove()
 position=-1
 tab=1;feed();$('v').ontimeupdate()
}
async function changeSubtitle(i,s,action,text){
 const controls=[...document.querySelectorAll('#modal button,#feed details button')]
 controls.forEach(b=>b.disabled=true)
 try{
  await api('subtitle',{id:i.id,revision:i.revision||0,segment:s.id,action,text,start:s.start,end:s.end,duration:$('v').duration})
  await refresh()
  if(selected!==i.id)return
  if(modal.open)modal.close()
  if(action==='add'||(action==='edit'&&($('v').currentTime<s.start||$('v').currentTime>=s.end)))jump(s.start)
  redrawSubtitles()
  const el=$('feed').querySelector('[data-start="'+s.start+'"]')
  if(el)el.focus({preventScroll:true})
  if(el&&$('feed').scrollHeight>$('feed').clientHeight)$('feed').scrollTop+=el.getBoundingClientRect().top-$('feed').getBoundingClientRect().top
  toast(action==='delete'?'Subtitle removed. Restore it in Deleted subtitles.':action==='restore'?'Subtitle restored':'Subtitle saved')
 }finally{controls.forEach(b=>b.disabled=false)}
}
const cueTime=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23)
function cueSeconds(raw){
 const parts=raw.trim().replace(',','.').split(':')
 if(parts.length>3||!parts.every((x,j)=>j===parts.length-1?/^\d+(\.\d{1,3})?$/.test(x):/^\d+$/.test(x))||
    parts.slice(1).some(x=>Number(x)>=60))return NaN
 return Math.round(parts.reduce((v,x)=>v*60+Number(x),0)*1000)/1000
}
function editSubtitle(s){
 const i=current(),v=$('v'),adding=!s
 v.pause()
 if(!Number.isFinite(v.duration)){
  if(v.error)return toast('Video unavailable.')
  toast('Loading video…')
  v.addEventListener('loadedmetadata',()=>{if(v.isConnected&&!modal.open&&Number.isFinite(v.duration))editSubtitle(s)},{once:true})
  return
 }
 if(adding){
  let start=Math.floor(v.currentTime*1000)/1000
  for(const other of i.segments)if(other.start<=start&&start<other.end)start=other.end
  const end=Math.min(Math.floor(v.duration*1000)/1000,start+3,i.segments.find(x=>x.start>start)?.start??Infinity)
  if(end<=start)return toast('No gap here. Move earlier or shorten the last subtitle.')
  s={start,end,text:'',manual:true}
 }else if(v.currentTime<s.start||v.currentTime>=s.end)jump(s.start)
 popup(adding?'Add subtitle':'Edit subtitle',
  '<video id="cuePreview" muted controls playsinline aria-label="Subtitle preview"></video>'+
  '<p>Enter seconds or HH:MM:SS.mmm. Use the preview to pick exact times.</p>'+
  '<div class="cueTimes"><label>Start<input id="cueStart"><button id="pickStart">Use current time</button></label>'+
  '<label>End<input id="cueEnd"><button id="pickEnd">Use current time</button></label></div>'+
  '<button id="playCue">▶ Preview range</button>'+
  '<label>English subtitle<textarea id="cueText" rows="3" maxlength="5000"></textarea></label>'+
  (adding?'':'<details><summary>'+(s.manual?'Initial manual subtitle':'Original IRIS translation')+'</summary><p>'+esc(s.original??s.text)+'</p><button id="original">Use original</button></details>')+
  '<div class="tools"><button id="saveCue" class="primary">Save subtitle</button>'+(adding?'':'<button id="removeCue" class="danger">Delete subtitle</button>')+'</div>'+
  '<div id="warning" hidden><p>Remove this subtitle from playback, search and future exports? You can restore it later.</p><button id="deleteCue" class="danger">Confirm deletion</button> <button id="cancelDelete">Cancel</button></div>')
 const field=$('cueText'),preview=$('cuePreview'),a=$('cueStart'),b=$('cueEnd')
 const setTimes=(start,end)=>{a.value=cueTime(start);b.value=cueTime(end)}
 setTimes(s.start,s.end)
 field.value=s.text;field.focus({preventScroll:true})
 preview.src=v.src
 preview.onloadedmetadata=()=>{preview.currentTime=s.start;preview.playbackRate=v.playbackRate}
 let stopAt=null,frame
 function watch(){
  if(preview.paused||!preview.isConnected)return
  if(stopAt!==null&&preview.currentTime>=stopAt){preview.pause();preview.currentTime=stopAt;return}
  frame=requestAnimationFrame(watch)
 }
 preview.onplaying=()=>{cancelAnimationFrame(frame);watch()}
 preview.onpause=()=>{stopAt=null;cancelAnimationFrame(frame)}
 cleanup=()=>{preview.pause();cancelAnimationFrame(frame)}
 $('pickStart').onclick=()=>{preview.pause();a.value=cueTime(preview.currentTime)}
 $('pickEnd').onclick=()=>{preview.pause();b.value=cueTime(Math.floor(preview.currentTime*1000)/1000)}
 function range(){
  const start=cueSeconds(a.value),end=cueSeconds(b.value)
  if(!(0<=start&&start<end&&end<=v.duration)){
   $('error').textContent='Start must be before end, within 00:00:00.000 – '+cueTime(Math.floor(v.duration*1000)/1000)+'.'
   return
  }
  $('error').textContent=''
  return {...s,start,end}
 }
 $('playCue').onclick=async()=>{
  const r=range();if(!r)return
  preview.currentTime=r.start;stopAt=r.end;await preview.play()
 }
 $('saveCue').onclick=()=>{
  const r=range();if(!r)return
  const conflict=i.segments.find(x=>x!==s&&x.start<r.end&&x.end>r.start)
  if(conflict){$('error').textContent='Overlaps '+cueTime(conflict.start)+' – '+cueTime(conflict.end)+'. Adjust the times first.';return}
  return changeSubtitle(i,r,adding?'add':'edit',field.value)
 }
 if(adding)return
 $('original').onclick=()=>{field.value=s.original??s.text;setTimes(s.originalStart??s.start,s.originalEnd??s.end);field.focus()}
 $('removeCue').onclick=()=>{$('warning').hidden=false;$('cancelDelete').focus()}
 $('deleteCue').onclick=()=>changeSubtitle(i,s,'delete')
 $('cancelDelete').onclick=()=>{$('warning').hidden=true;$('removeCue').focus()}
}
function confirmText(i,n){
 const o=n||i,lines=n||!i.segments.length?[o]:i.segments
 popup('Review text','<p>Check the meaning against the original ASL before confirming.</p><div id="lines"></div><button class="primary" id="ok">Confirm text</button>')
 for(const s of lines){const label=document.createElement('label');label.textContent=time(s.start??s.time);const a=document.createElement('textarea');a.value=s.text||'';label.append(a);$('lines').append(label)}
 $('ok').onclick=async()=>{const lines=[...$('lines').querySelectorAll('textarea')].map(a=>a.value);await api('confirm',{id:i.id,revision:i.revision||0,note:n?.id,text:lines.join(' '),lines});modal.close();await refresh();if(n)feed();else redrawSubtitles()}
}

function mediaSource(id){
 return typeof mediaUrls==='undefined'?'/media/'+id:mediaUrls.get(id)
}
function previewPlayer(item){
 const v=document.createElement('video')
 v.className='inlineFilm';v.muted=true;v.playsInline=true;v.preload='metadata'
 v.setAttribute('aria-label',item.title)
 if(db.ffmpeg)v.poster='/poster/'+item.id
 v.src=mediaSource(item.id)
 return v
}
let endPreview=()=>{}
function viewSource(i,at){
 endPreview()
 popup(i.title,'<video playsinline controls id="sourceVideo"></video><p id="sourceCaption"></p><div id="sourceLines"></div>')
 const v=$('sourceVideo'),caption=$('sourceCaption')
 v.before(btn('Edit subtitles in SignReview',()=>{modal.close();openCaptions(i,v.currentTime)}))
 v.src=mediaSource(i.id)
 v.onloadedmetadata=()=>v.currentTime=at
 v.ontimeupdate=()=>{caption.innerHTML=highlight(i.segments.find(s=>v.currentTime>=s.start&&v.currentTime<s.end)?.text||'')}
 for(const s of i.segments)$('sourceLines').append(btn(time(s.start)+' · '+highlight(s.text),()=>{v.currentTime=s.start;v.play()},'block'))
 cleanup=()=>{v.ontimeupdate=null;v.pause()}
}
function memoryResults(all,q){
 const dictionaryRows=signs()
 endPreview()
 page.innerHTML='<div class="row"><p id="found" role="status"></p><div id="matchTools" class="tools"></div></div><div class="grid" id="grid"></div>'
 if(typeof browserApi==='function')$('found').parentElement.before(Object.assign(document.createElement('p'),{textContent:'Web demo · Videos and changes are specific to this browser. Your desktop library stays on your computer.'}))
 const clips=[]
 for(const i of all){
  const hits=q?i.segments.filter(s=>s.text.toLowerCase().includes(q)&&s.end>s.start):[]
  if(q&&!hits.length)continue
  const card=document.createElement('article')
  const film=previewPlayer(i)
  const info=document.createElement('div')
  info.className='info'
  info.innerHTML='<h2>'+esc(i.title)+'</h2><p>'+(q?hits.length+' matching sentence'+(hits.length===1?'':'s'):i.segments.length+' sentences')+'</p>'
  let at=hits[0]?.start||0
  const detail=btn('Full video ↗',()=>viewSource(i,at),'link')
  detail.disabled=!i.available
  info.append(detail,btn('Edit subtitles',()=>openCaptions(i,at),'editCaptions'))
  for(const s of hits){
   const savedSign=dictionaryRows.find(x=>x.id===i.id&&x.segment===s.id&&x.concept.toLowerCase()===q&&verified(x,s))
   if(i.available)clips.push({id:i.id,n:s,ref:savedSign?{a:savedSign.a,b:savedSign.b}:undefined})
   const hit=btn('<time><span>▶ Play</span> · '+time(s.start)+' – '+time(s.end)+'</time>'+highlight(s.text),play,'block hit')
   hit.disabled=!i.available
   const label=hit.querySelector('span')
   function play(){
    const toggle=hit.classList.contains('playing')
    endPreview()
    if(toggle)return
    at=s.start
    let frame
    function stop(){
     cancelAnimationFrame(frame)
     film.onended=film.ontimeupdate=film.onerror=null
     film.pause();hit.classList.remove('playing');label.textContent='▶ Play'
     endPreview=()=>{}
    }
    function check(){
     if(!film.isConnected){stop();return}
     if(film.currentTime>=s.end||film.ended){
      if($('loopPreview')?.checked){film.currentTime=at;if(film.paused)film.play().catch(stop)}
      else{stop();return}
     }
     frame=requestAnimationFrame(check)
    }
    endPreview=stop
    label.textContent='■ Stop';hit.classList.add('playing')
    film.onended=()=>{if(!$('loopPreview')?.checked)stop()}
    film.onerror=()=>{stop();toast('Cannot play this video.')}
    film.ontimeupdate=()=>{if(film.currentTime>=s.end&&!$('loopPreview')?.checked)stop()}
    film.currentTime=at
    film.play().then(()=>{if(endPreview===stop)check()}).catch(()=>{if(endPreview===stop)film.onerror()})
    const r=film.getBoundingClientRect()
    if(r.top<80||r.bottom>innerHeight)film.scrollIntoView({block:'center'})
   }
   if(savedSign){
    const stamp=document.createElement('p');stamp.className='verifiedBadge'
    stamp.textContent='Teacher verified · '+savedSign.teacher+' · Compare uses the marked sign'
    info.append(stamp)
   }
   info.append(hit,btn('＋ Save sign',()=>saveSign(i,s,q),'saveSign'),btn('Sign Precision',()=>precision(i,s,q),'link'),btn('Teach this',()=>classroom(i,s),'link'))
  }
  if(!q){film.controls=true;film.onplay=()=>{for(const other of page.querySelectorAll('video'))if(other!==film)other.pause()}}
  card.append(film,info);$('grid').append(card)
 }
 const count=$('grid').children.length
 $('grid').classList.add('memoryCards')
 if(clips.length){
  let k=-1
  const buttons=[...$('grid').querySelectorAll('button.hit:enabled')]
  buttons.forEach((b,j)=>b.addEventListener('click',()=>{k=j}))
  if(buttons.length>1){
   const step=dir=>buttons[(k<0?(dir===1?0:buttons.length-1):(k+dir+buttons.length)%buttons.length)].click()
   $('matchTools').append(btn('‹ Previous',()=>step(-1)),btn('Next ›',()=>step(1)))
  }
  const loop=document.createElement('label')
  loop.innerHTML='<input id="loopPreview" type="checkbox"> Loop preview'
  $('matchTools').append(loop)
 }
 $('found').textContent=count+' video'+(count===1?'':'s')+(q?' · '+clips.length+' timed matches':'')
 if(clips.length>1){
  const compare=btn('Compare in loop',()=>{endPreview();compareClips(clips)},'primary')
  compare.id='compare';$('matchTools').append(compare)
 }
 $('matchTools').append(btn('Saved comparisons',()=>showPairs('Teaching')))
 if(q)$('matchTools').append(btn('Clear search',()=>openIdea('SignMemory'),'link'))
 if(!count)$('grid').innerHTML='<p class="panel">'+(q?'No translated sentence matches this search.':'Import a video, then add or translate its captions in SignReview.')+'</p>'
}
function reviewList(all){
 const worked=all.filter(i=>i.notes.length||i.revision||i.confirmed)
 page.innerHTML='<h1>SignReview</h1><p>Return to your feedback, drawings, bookmarks and subtitle edits.</p><div class="tools" id="reviewActions"></div><section id="mine"></section>'
 const chooser=document.createElement('select')
 chooser.setAttribute('aria-label','Video to review')
 for(const i of all.filter(i=>i.available))chooser.add(new Option(i.title,i.id))
 if(chooser.length)$('reviewActions').append(chooser,btn('Open editor',()=>review(chooser.value),'primary'))
 else $('reviewActions').append(btn('Import video',()=>$('file').click(),'primary'))
 if(chooser.length)$('reviewActions').append(btn('Edit subtitles',()=>review(chooser.value,0,1)))
 $('mine').innerHTML='<h2>My reviews · '+worked.length+'</h2>'
 if(!worked.length)$('mine').append(typeof browserApi==='function'?'No reviews in this browser yet. Desktop notes stay on the original computer.':'No saved feedback yet. Open a video to leave your first comment.')
 for(const i of worked){
  const row=document.createElement('section');row.className='panel myReview'
  row.innerHTML='<div class="row"><h2>'+esc(i.title)+'</h2></div><p>'+i.notes.length+' notes · '+(i.revision||0)+' transcript updates</p>'
  row.firstChild.append(btn('Continue review',()=>review(i.id,0,i.notes.length?0:1),'link'))
  for(const n of [...i.notes].sort((a,b)=>a.time-b.time)){
   row.append(btn(time(n.time)+' · '+esc(n.kind)+' · '+esc(n.text||'Play signed comment'),()=>{
    review(i.id,n.time,0,n.marks)
    $('n'+n.id)?.scrollIntoView({block:'nearest'})
   },'block'))
  }
  $('mine').append(row)
 }
}
$('tryWord').onclick=()=>{$('search').value='DEAF';library()}

function openCaptions(i,t=0){
 endPreview()
 section='SignReview';group='Teaching';$('search').value=''
 review(i.id,t,1)
}
function changes(i){
 $('v').pause()
 popup('Before & After','<p>Removed words are struck through. Added words are underlined. Select a time to check the video.</p><div id="diff"></div>')
 const list=$('diff')
 for(const s of [...i.segments,...(i.deleted||[])]){
  const removed=!i.segments.includes(s)
  const before=s.original??s.text,a=s.originalStart??s.start,b=s.originalEnd??s.end
  if(!removed&&!s.manual&&before===s.text&&a===s.start&&b===s.end)continue
  const row=document.createElement('section')
  row.className='panel'
  row.innerHTML='<strong>'+(s.manual?'Manual entry':'IRIS 5 · '+cueTime(a)+' – '+cueTime(b))+'</strong><p>'+esc(before)+'</p><strong>'+(removed?'Removed':'Current · '+cueTime(s.start)+' – '+cueTime(s.end))+'</strong><p>'+esc(removed?'—':s.text)+'</p>'
  const [left,right]=row.querySelectorAll('p')
  const [oldText,newText]=wordDiff(before,removed?'':s.text)
  left.innerHTML=oldText
  if(!removed)right.innerHTML=newText
  row.append(btn('Check at '+time(s.start),()=>{modal.close();tab=1;feed();jump(s.start)}))
  list.append(row)
 }
 if(!list.children.length)list.textContent='No changes yet. Open Transcript and choose Edit next to a sentence.'
}
const signKey='studio.signs.v1'
function signs(){return JSON.parse(localStorage.getItem(signKey)||'[]')}
function saveSign(i,s,q){
 endPreview()
 popup('Save to visual dictionary','<label>Concept<input class="block" id="concept" maxlength="80"></label><label>Variant or observation<input id="variant" class="block" maxlength="160"></label><p>'+esc(i.title)+' · '+time(s.start)+'</p><p>'+esc(s.text)+'</p><p>Saved in this browser. The example follows the subtitle timing.</p>')
 $('concept').value=q
 $('error').before(btn('Save example',()=>{
  const concept=$('concept').value.trim(),variant=$('variant').value.trim()
  if(!concept)return $('error').textContent='Enter a concept.'
  const rows=signs().filter(x=>x.id!==i.id||x.segment!==s.id||x.concept.toLowerCase()!==concept.toLowerCase())
  if(rows.length!==signs().length)return $('error').textContent='Already saved. Open Sign Precision to edit this example.'
  rows.push({concept,variant,id:i.id,segment:s.id})
  localStorage.setItem(signKey,JSON.stringify(rows));modal.close();toast('Saved to Visual dictionary')
 },'primary'))
}
function dictionary(sample=null,only=false){
 endPreview();section='Visual dictionary';group='Teaching';selected='';$('search').value='';sidebar()
 page.innerHTML='<h1>Visual dictionary</h1><p>Save a sentence in SignMemory to collect examples of the same concept. Variants are your observations.</p>'
 page.append(btn('Find signs',()=>openIdea('SignMemory'),'primary'))
 const rows=sample||signs(),groups=new Map()
 if(sample)page.append(' Tour examples only · Your dictionary stays unchanged.')
 if(!sample){
  const filter=btn(only?'Show all':'Verified only',()=>dictionary(null,!only))
  filter.setAttribute('aria-pressed',String(only));page.append(filter)
 }
 for(const x of rows){
  const cue=groupItems('Teaching').find(i=>i.id===x.id)?.segments.find(s=>s.id===x.segment)
  if(only&&(!cue||!verified(x,cue)))continue
  const key=x.concept.toLowerCase()
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(x)
 }
 if(!groups.size)page.append(Object.assign(document.createElement('p'),{textContent:only?'No teacher-verified examples yet.':'Search a word, then choose Sign Precision to mark the sign.'}))
 for(const [key,examples] of groups){
  const h=document.createElement('h2'),grid=document.createElement('div'),clips=[]
  h.textContent=key;grid.className='grid';page.append(h,grid)
  for(const x of examples){
   const i=groupItems('Teaching').find(v=>v.id===x.id),n=i?.segments.find(s=>s.id===x.segment)
   const card=document.createElement('article');grid.append(card)
   const body=document.createElement('div');body.className='info'
   if(i?.available&&n){
    const a=x.a??n.start,b=x.b??n.end
    clips.push({id:i.id,n,ref:{a,b}})
    const v=previewPlayer(i);card.append(v)
    v.onloadedmetadata=()=>v.currentTime=a
    body.innerHTML='<strong>'+esc(i.title)+'</strong><p>'+esc(x.variant)+'</p><p>'+esc(n.text)+'</p>'
    const stamp=document.createElement('p')
    stamp.className=verified(x,n)?'verifiedBadge':'draftBadge'
    stamp.textContent=(verified(x,n)?'✓ Teacher verified · '+x.teacher+' · '+x.date.slice(0,10):'Draft · Not verified')+' · '+cueTime(a)+' – '+cueTime(b)
    body.prepend(stamp)
    body.append(btn('Sign Precision',()=>precision(i,n,x.concept,x,sample),'link'))
    const play=btn('▶ Loop example',()=>{
     if(!v.paused){endPreview();return}
     endPreview();v.currentTime=a
     v.ontimeupdate=()=>{if(v.currentTime>=b)v.currentTime=a}
     play.textContent='Stop';endPreview=()=>{v.pause();v.ontimeupdate=null;play.textContent='▶ Loop example';endPreview=()=>{}}
     v.play().catch(()=>toast('Cannot play this video.'))
    })
    body.append(play,btn('Full video',()=>viewSource(i,a)))
   }else body.textContent='Video or subtitle unavailable. '
   if(!sample)body.append(btn('Remove example',()=>{localStorage.setItem(signKey,JSON.stringify(rows.filter(r=>r!==x)));dictionary()},'link'))
   card.append(body)
  }
  if(clips.length>1)h.after(btn('Compare variants',()=>{endPreview();compareClips(clips)},'primary'))
 }
}
const walkthrough=[
 ['SignMemory','Find a moment without replaying a whole lesson.','IRIS 5 translates ASL into timed English sentences. SignAccess searches those sentences.','Play a DEAF result. The time range covers a sentence, not an isolated sign.'],
 ['Compare signers','Study how different people express the same idea.','SignAccess loops two passages using IRIS timestamps. You decide whether the signs match.','Try half speed, then close the comparison to continue.'],
 ['SignReview','Keep the signer in charge of the meaning.','IRIS supplies a draft. The reviewer can correct wording and timing or leave feedback in ASL.','Open Before & After to check saved edits. Edits here are saved locally.'],
 ['Visual dictionary','Build a personal vocabulary from real conversations.','SignAccess links a concept to the source passages. The person studying ASL labels the variants.','Open Sign Precision. Step one frame at a time, mark both boundaries and loop the sign.'],
 ['Classroom','Give students a chance to interpret ASL before reading English.','The teacher chooses an IRIS-timed sentence. SignAccess hides its translation until the student asks.','Choose Start student view, replay the clip, then Reveal translation.'],
 ['SignPoint','Ask for Wi-Fi help without calling a voice-only help desk.','IRIS can turn signed feedback into English. SignAccess attaches the approved wording to a pin on the screen.','Select pin 3. Request a text reply. This tour uses a temporary copy.'],
 ['SignForm','Register for a workshop by answering in ASL.','IRIS can translate each signed answer. The applicant checks the English before exporting the form.','Open question 3 and review an access request. This tour uses a temporary copy.'],
 ['SignTalk','Talk directly with someone who doesn’t know ASL.','IRIS 5 reads signing, tts.1 voices the translation and asr.1 captions spoken replies. Automatic speech is optional.','Try saved IRIS translation and Show text for a free replay. Start live sends selected streams to Sign-Speak and uses credits.']
]
function impactGuide(){
 popup('How Sign-Speak helps','<p>Built by Fabrizio Gianasso, a Deaf developer and Italian Sign Language teacher. This demo uses ASL and English.</p><div id="impact"></div>')
 const el=$('impact')
 el.append(btn('Start guided tour',()=>{modal.close();tour()},'primary'))
 for(const [name,why,how] of walkthrough){
  const row=document.createElement('section')
  row.innerHTML='<h3>'+esc(name)+'</h3><strong>'+esc(why)+'</strong><p>'+esc(how)+'</p>'
  el.append(row)
 }
 const note=document.createElement('p')
 note.textContent='Library separates video lessons, support clips, forms and conversations. Saved translations can be replayed without a new API call. '+(db.trial?'SignTalk Live has a shared trial allowance. Saved examples remain available.':db.ready?'API dashboard shows seven days of account usage. Live streaming, new translations and Sign-Speak voice use credits.':'Live features require the configured local edition. Manual captions and typed drafts are not IRIS output.')
 el.append(note)
}
function tour(){
 $('tour')?.remove()
 const videos=groupItems('Teaching').filter(i=>i.available)
 const clips=videos.flatMap(i=>i.segments.filter(n=>/\bdeaf\b/i.test(n.text)).map(n=>({id:i.id,n})))
 const changed=videos.find(i=>i.segments.some(s=>s.original&&s.original!==s.text))
 const first=videos.find(i=>i.id===clips[0]?.id)
 const examples=videos.map(i=>clips.find(c=>c.id===i.id)).filter(Boolean).map(c=>({id:c.id,concept:'DEAF',segment:c.n.id,variant:'Tour example'}))
 const runs=[
  ()=>{openIdea('SignMemory');if(first){$('tryWord').click();page.querySelector('.hit')?.click()}},
  ()=>{openIdea('SignMemory');if(first)$('tryWord').click();if(clips.length>1)compareClips(clips)},
  ()=>{if(changed||first)openCaptions(changed||first,changed?0:clips[0].n.start);else openIdea('SignReview')},
  ()=>dictionary(db.judge?null:examples.length?examples:null),
  ()=>classroom(first,clips[0]?.n),
  ()=>startExample('SignPoint',true,true),
  ()=>startExample('SignForm',false,true),
  ()=>openIdea('SignTalk')
 ]
 const bar=document.createElement('section');bar.className='panel tour';bar.id='tour'
 $('page').before(bar)
 function finish(){endPreview();bar.remove();openIdea('Home')}
 async function show(j){
  endPreview()
  const [name,why,how,action]=walkthrough[j]
  const hint=db.judge&&j===7?'Use Try saved IRIS translation and Show text. Choose Start live for a limited session using Sign-Speak credits.':(!first&&j<5)||(j===1&&clips.length<2)?'For this example, import authorized videos with timed DEAF captions. You can continue to the next step.':action
  bar.innerHTML='<small>STEP '+(j+1)+' / '+runs.length+' · '+esc(name)+'</small><h2 tabindex="-1">'+esc(why)+'</h2><p>'+esc(how)+'</p><p><strong>'+esc(hint)+'</strong></p><div class="tools"></div>'
  const next=btn(j===runs.length-1?'Finish tour':'Next step',()=>j===runs.length-1?finish():show(j+1),'primary')
  const controls=bar.lastChild
  if(j)controls.append(btn('Previous step',()=>show(j-1)))
  controls.append(next,btn('Exit tour',finish,'link'))
  next.disabled=true
  try{await runs[j]()}finally{next.disabled=false}
  if(!document.querySelector('dialog[open]'))bar.querySelector('h2').focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 show(0)
}
function wordDiff(before,after){
 const tokens=t=>t.match(/[\p{L}\p{M}\p{N}]+|\s+|[^\s]/gu)||[]
 const a=tokens(before),b=tokens(after)
 if(a.length*b.length>1200000)return ['<del>'+esc(before)+'</del>','<ins>'+esc(after)+'</ins>']
 const common=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
  common[i][j]=a[i]===b[j]?1+common[i+1][j+1]:Math.max(common[i+1][j],common[i][j+1])
 let i=0,j=0,left='',right=''
 while(i<a.length||j<b.length){
  if(i<a.length&&a[i]===b[j]){left+=esc(a[i++]);right+=esc(b[j++])}
  else if(i<a.length&&(j===b.length||common[i+1][j]>=common[i][j+1]))left+='<del>'+esc(a[i++])+'</del>'
  else right+='<ins>'+esc(b[j++])+'</ins>'
 }
 return [left,right]
}
function classroom(item,cue){
 endPreview()
 selected='';section='Classroom';group='Teaching';generation++;$('search').value='';sidebar()
 const videos=groupItems(group).filter(i=>i.available&&i.segments.length)
 page.innerHTML='<h1>Classroom</h1><p>Prepare a question, then pass the screen to your student. Answers stay on this screen until you leave.</p>'
 window.scrollTo(0,0)
 if(!videos.length){page.append('Add a timed subtitle in SignReview to create a lesson.');return}
 item??=videos.find(i=>i.segments.some(s=>/\bdeaf\b/i.test(s.text)))||videos[0]
 cue??=item.segments.find(s=>/\bdeaf\b/i.test(s.text))||item.segments[0]
 let prompt='What is the signer communicating? Which movement helped you understand?',answer=''
 const panel=document.createElement('section')
 panel.className='panel lesson';page.append(panel)
 function render(student){
  endPreview()
  panel.innerHTML='<div><video id="lessonFilm" muted playsinline></video><div class="tools" id="lessonPlay"></div></div><div id="lessonTask"></div>'
  const v=$('lessonFilm'),task=$('lessonTask')
  v.src=mediaSource(item.id)
  v.onloadedmetadata=()=>v.currentTime=cue.start
  v.ontimeupdate=()=>{if(v.currentTime>=cue.end)v.pause()}
  const play=btn('▶ Replay',()=>{v.currentTime=cue.start;v.play().catch(()=>toast('Cannot play this video.'))},'primary')
  $('lessonPlay').append(play,btn('Pause',()=>v.pause()),btn('0.5×',()=>{v.playbackRate=.5;play.click()}),btn('1×',()=>{v.playbackRate=1;play.click()}))
  endPreview=()=>{v.pause();endPreview=()=>{}}
  if(!student){
   task.innerHTML='<h2>Teacher · Prepare</h2><label>Video<select id="lessonSource"></select></label><label>Sentence<select id="lessonCue"></select></label><p id="lessonLine"></p><label>Question<textarea id="lessonPrompt" rows="3"></textarea></label>'
   for(const i of videos)$('lessonSource').add(new Option(i.title,i.id,false,i===item))
   for(const [j,s] of item.segments.entries())$('lessonCue').add(new Option(time(s.start)+' · '+s.text,j,false,s===cue))
   $('lessonLine').textContent=cue.text
   $('lessonSource').onchange=e=>{item=videos.find(i=>i.id===e.target.value);cue=item.segments[0];answer='';render(false)}
   $('lessonCue').onchange=e=>{cue=item.segments[+e.target.value];answer='';render(false)}
   $('lessonPrompt').value=prompt
   $('lessonPrompt').oninput=e=>{prompt=e.target.value;answer=''}
   task.append(btn('Start student view',()=>{if(!prompt.trim())return $('lessonPrompt').focus();render(true);$('lessonPlay').firstChild.focus()},'primary'))
  }else{
   task.innerHTML='<h2>Student · Watch and respond</h2><p>'+esc(prompt)+'</p><label>Your observation<textarea rows="4" id="observation"></textarea></label><div class="tools" id="revealTools"></div><div role="status" id="answerKey"></div>'
   $('observation').value=answer
   $('observation').oninput=e=>answer=e.target.value
   $('revealTools').append(btn('Reveal translation',()=>{$('answerKey').innerHTML='<h3>Current subtitle</h3><p>'+esc(cue.text)+'</p><p>Compare the meaning with your answer. Discuss any differences with your teacher.</p>'},'primary'),btn('Teacher view',()=>render(false)))
  }
 }
 render(false)
}
let stopTalk=()=>{}
let talkState={turns:[],left:'',right:'',clip:null}
function conversation(){
 stopTalk()
 const state=talkState, synth=window.speechSynthesis, Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 page.innerHTML='<div class="row"><h1>SignTalk</h1><div class="tools" id="talkTools"></div></div>'+
 '<p>Live messages stay in this tab until reload. Imported recordings stay in Library → SignTalk.</p>'+
 '<div class="talkGrid"><section class="panel"><h2>ASL → English → Voice</h2><p>Sign toward the camera. Pause to finish your sentence.</p><div class="tools" id="talkSign"></div><div id="talkPreview"></div><div class="tools" id="talkTranslate"></div><label>Review English<textarea id="talkLeft" rows="3" placeholder="Check the translation or type a message"></textarea></label><div class="tools" id="talkSend"></div></section>'+
 '<section class="panel"><h2>Voice → English text</h2><p>Dictate a reply or type it below.</p><div class="tools" id="talkHear"></div><p id="micInfo" role="status"></p><label>Review reply<textarea id="talkRight" rows="3" placeholder="Your reply"></textarea></label><div class="tools" id="talkReply"></div><h3>Quick replies</h3><div class="tools" id="talkQuick"></div></section></div>'+
 '<p id="talkStatus" role="status"></p><h2>Conversation</h2><div class="talkGrid" id="talkLog" role="log" aria-live="polite"></div>'
 const left=$('talkLeft'),right=$('talkRight'),status=$('talkStatus'),log=$('talkLog'),mic=$('micInfo')
 let recognition,busy=false,spoken=false
 const alive=()=>log.isConnected
 function stopVoice(){if(spoken)synth?.cancel();spoken=false}
 function stopMic(){const r=recognition;recognition=null;r?.abort()}
 stopTalk=()=>{stopMic();stopVoice();stopTalk=()=>{}}
 left.value=state.left;right.value=state.right
 left.oninput=()=>state.left=left.value
 right.oninput=()=>state.right=right.value
 function say(text){
  if(!synth){status.textContent='Speech unavailable. Show the written message.';return}
  stopMic();stopVoice();spoken=true
  const utter=new SpeechSynthesisUtterance(text)
  utter.lang='en-US'
  utter.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))status.textContent='Speech unavailable. Show the written message.'}
  synth.speak(utter)
 }
 function renderTurn(t,j){
  const row=document.createElement('section')
  row.className='panel turn '+t.side
  row.style.gridRow=String(j+1)
  row.innerHTML='<strong>'+ (j+1)+' · '+(t.source||(t.side==='left'?(t.clip?'ASL':'Text'):'Reply'))+'</strong><p>'+esc(t.text)+'</p>'
  if(t.clip)row.append(btn('Replay ASL',()=>viewSource(t.clip.item,t.clip.start),'link'))
  if(t.side==='left')row.append(btn('Speak again',()=>talkSpeak(t.text),'link'))
  log.append(row)
 }
 let talkSpeak=say,halt=stopVoice
 state.turns.forEach(renderTurn)
 function shareTurn(side,voice=false){
  if(side==='left'&&busy)return toast('Wait for the translation to finish.')
  const input=side==='left'?left:right,text=input.value.trim()
  if(!text){input.focus();status.textContent='Review or type a message first.';return}
  const turn={text,side,clip:side==='left'?state.clip:null}
  state.turns.push(turn);renderTurn(turn,state.turns.length-1)
  input.value=state[side]=''
  if(side==='left'){state.clip=null;preview()}
  status.textContent='Turn '+state.turns.length+' shared.'
  if(voice)talkSpeak(text)
  log.lastChild.scrollIntoView({block:'nearest'})
 }
 function preview(){
  const target=$('talkPreview'),tools=$('talkTranslate')
  target.replaceChildren();tools.replaceChildren()
  if(!state.clip)return
  const {item,start,end}=state.clip,v=previewPlayer(item)
  v.controls=true;v.onloadedmetadata=()=>v.currentTime=start
  if(end)v.ontimeupdate=()=>{if(v.currentTime>=end)v.pause()}
  target.append(v)
  const label=document.createElement('p')
  label.textContent=end?'Saved IRIS 5 sentence · No API call':item.title
  target.append(label)
  if(!end&&item.status!=='completed'&&item.status!=='uncertain'&&db.ready){
   tools.append(btn(item.job?'Check translation':'Translate with IRIS 5',()=>translate(item),'primary'))
  }else if(item.status==='uncertain')label.textContent='Check the previous request before retrying.'
  else if(!end&&!db.ready&&item.status!=='completed')label.textContent='Live IRIS requires a configured local key. Type your translation below.'
 }
 function select(item,s){
  if(busy)return
  if((left.value||state.clip)&&!confirm('Replace the current ASL draft?'))return
  state.clip={item,start:s?.start||0,end:s?.end}
  state.left=left.value=s?.text||item.text||item.segments.map(x=>x.text).join(' ')
  preview();status.textContent=left.value?'Review the English before speaking.':'Ready to translate.'
 }
 async function translate(item){
  if(busy||!alive())return
  if(!item.job&&!confirm('Send this full video to Sign-Speak for ASL translation? This uses API credits.'))return
  busy=true
  const initial=left.value
  $('talkTranslate').firstChild.disabled=true
  try{
   for(let j=0;j<90&&alive();j++){
    status.textContent='IRIS 5 is translating your turn…'
    const result=await api('translate',{id:item.id})
    await refresh()
    const updated=db.items.find(i=>i.id===item.id)
    if(!updated||state.clip?.item.id!==item.id)return
    state.clip.item=updated
    if(result==='completed'){
     const text=updated.text||updated.segments.map(s=>s.text).join(' ')
     if(state.left===initial)state.left=left.value=text
     status.textContent=left.value===text?'IRIS 5 draft ready. Review before speaking.':'Draft preserved. Reopen the recording to see the translation.'
     return
    }
    if(['failed','canceled','uncertain'].includes(result)){status.textContent='Translation stopped. Check the recording.';return}
    await new Promise(resolve=>setTimeout(resolve,3000))
   }
   status.textContent='Processing. Check translation again later.'
  }catch(e){status.textContent=e.message;await refresh();if(state.clip)state.clip.item=db.items.find(i=>i.id===item.id)||item}
  finally{busy=false;if(alive())preview()}
 }
 const record=btn('Record or import ASL',()=>{
  if(busy)return
  stopMic();stopVoice()
  compose(true,async id=>{
   await api('edit',{id,title:'SignTalk · '+new Date().toLocaleString(),collection:'SignTalk'})
   await refresh()
   if(alive()){select(db.items.find(i=>i.id===id));clips()}
  })
 },'primary')
 const picker=document.createElement('select')
 picker.setAttribute('aria-label','SignTalk recordings')
 function clips(){
  picker.replaceChildren(new Option('Saved recordings',''))
  for(const i of groupItems('SignTalk'))picker.add(new Option(i.title,i.id))
  picker.hidden=picker.length===1
 }
 picker.onchange=()=>{if(picker.value)select(db.items.find(i=>i.id===picker.value));picker.value=''}
 clips();if(!db.judge)$('talkSign').append(record,picker)
 const example=groupItems('Teaching').find(i=>i.available&&i.segments.some(s=>/\bdeaf\b/i.test(s.text)))
 if(example)$('talkSign').append(btn('Try saved IRIS translation',()=>select(example,example.segments.find(s=>/\bdeaf\b/i.test(s.text)))))
 $('talkSend').append(btn('Speak now',()=>shareTurn('left',true),'primary'),btn('Show text',()=>shareTurn('left')),btn('Stop voice',()=>halt(),'link'))
 const listen=btn('Browser dictation',()=>{
  if(recognition){recognition.stop();return}
  stopVoice()
  const r=recognition=new Recognition(),prefix=right.value
  r.lang='en-US';r.interimResults=true
  mic.textContent='Listening…';listen.textContent='Stop microphone'
  r.onresult=e=>{
   if(recognition!==r)return
   state.right=right.value=[prefix,...Array.from(e.results,x=>x[0].transcript)].join(' ').trim()
  }
  r.onerror=e=>{if(recognition===r)mic.textContent='Browser dictation failed ('+(e?.error||'unavailable')+'). Use Sign-Speak live microphone or type.'}
  r.onend=()=>{if(recognition===r)recognition=null;listen.textContent='Browser dictation';if(mic.textContent==='Listening…')mic.textContent='Review the reply before sharing.'}
  try{r.start()}catch{r.onerror();r.onend()}
 },'primary')
 listen.disabled=!Recognition
 mic.textContent=Recognition?'Browser dictation may send audio to its speech service.':'Dictation unavailable in this browser. Type a reply.'
 if(!db.judge)$('talkHear').append(listen)
 $('talkReply').append(btn('Share reply',()=>{stopMic();shareTurn('right')},'primary'))
 if(db.judge){
  page.querySelector('h1').parentElement.nextElementSibling.textContent='Judge mode · Try a saved translation or open the limited live session.'
  $('talkSign').previousElementSibling.textContent='Try a saved sentence, edit the translation and choose Show text.'
  $('talkHear').previousElementSibling.textContent='Type a reply or select a quick reply.'
  mic.textContent='Browser speech output is optional.'
 }
 const quick=$('talkQuick')
 function drawReplies(){
  quick.replaceChildren()
  const defaults=['Could you repeat that?','Please give me a moment.','Thank you.']
  const rows=JSON.parse(localStorage.getItem('access.replies')||'null')||defaults
  for(const phrase of rows)quick.append(btn(esc(phrase),()=>{stopMic();right.value=state.right=phrase;shareTurn('right')}))
  quick.append(btn('Customize',()=>{
   popup('Quick replies','<label>One reply per line<textarea id="replyList" rows="7" maxlength="1600"></textarea></label>')
   $('replyList').value=rows.join('\n')
   $('error').before(btn('Save replies',()=>{
    const entries=$('replyList').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12)
    localStorage.setItem('access.replies',JSON.stringify(entries.length?entries:defaults));modal.close();drawReplies()
   },'primary'))
  },'link'))
 }
 drawReplies()
 $('talkTools').append(btn('Save transcript',()=>download(state.turns.map((t,j)=>(j+1)+' · '+(t.side==='left'?'Signer':'Reply')+' — '+t.text).join('\n'),'conversation.txt','text/plain')),btn('New conversation',()=>{
  if(!busy&&confirm('Clear messages and drafts? Saved recordings remain in the library.')){talkState={turns:[],left:'',right:'',clip:null};conversation()}
 }))
 preview()
 if(db.ready||db.trial){
  const cleanupLive=liveTalk({state,renderTurn,stopMic,stopVoice,say,listen,record,alive})
  talkSpeak=cleanupLive.speak;halt=cleanupLive.halt
  const previous=stopTalk
  stopTalk=()=>{cleanupLive();previous()}
 }else{
  const setup=document.createElement('p')
  setup.id='liveSetup'
  setup.textContent=typeof browserApi==='function'?'For live ASL and speech translation, run the Python edition with your own Sign-Speak key.':'To enable Start live, set SIGN_SPEAK_API_KEY in the local .env file and reload. You can try typed messages and browser speech now.'
  $('talkTools').parentElement.after(setup)
 }
}
async function metrics(){
 popup('Sign-Speak API · Last 7 days','<div id="usageReport" role="status">Loading account usage…</div>')
 const el=$('usageReport')
 try{
  const {data}=await api('metrics',{})
  const labels={slr:'ASL recognition',tts:'Text to speech',asr:'Speech recognition',slg:'Sign generation'}
  const sums=new Map()
  for(const d of data){
   const key=d.modality||d.line||'Other',a=sums.get(key)||[0,0,0]
   sums.set(key,[a[0]+d.requests,a[1]+d.input_seconds,a[2]+d.credits])
  }
  el.innerHTML='<p>Account totals from Sign-Speak. Recent sessions may take time to appear.</p>'
  for(const [key,a] of sums)el.innerHTML+='<section class="panel"><strong>'+esc(labels[key]||key)+'</strong><p>'+a[0]+' requests · '+a[1].toFixed(1)+' input seconds · '+a[2].toFixed(3)+' credits</p></section>'
  el.innerHTML+='<h3>'+[...sums.values()].reduce((v,a)=>v+a[2],0).toFixed(3)+' credits used</h3>'
 }catch(e){el.textContent=e.message}
}
function liveTalk({state,renderTurn,stopMic,stopVoice,say,listen,record,alive}){
 const wrap=document.createElement('section')
 wrap.className='panel liveBar'
 wrap.innerHTML='<div class="tools"><button id="liveStart" class="primary">Start live</button><label><input id="useCam" type="checkbox" checked> ASL camera</label><label><input id="useMic" type="checkbox" checked> Microphone</label><label><input id="autoSpeak" type="checkbox" checked> Speak ASL automatically</label><select aria-label="Voice provider" id="voiceProvider"><option value="api">Sign-Speak voice</option><option value="browser">Browser voice</option></select></div><p id="liveStatus" role="status">Live streams selected devices to Sign-Speak and uses credits. Automatic voice reads final translations aloud. Stops after 5 minutes.</p>'
 const grid=page.querySelector('.talkGrid')
 grid.before(wrap)
 const cam=$('useCam'),mic=$('useMic'),auto=$('autoSpeak'),provider=$('voiceProvider'),start=$('liveStart'),status=$('liveStatus')
 const trial=db.trial,clock=document.createElement('strong')
 function trialUI(data){
  if(!trial)return
  Object.assign(trial,data)
  clock.textContent=trial.left+' of '+trial.maxSessions+' live trials left · '+trial.seconds+' seconds each · '+trial.limit+'-credit soft limit'
  start.disabled=trial.left<=0||trial.blocked
  if(start.disabled)status.textContent='Live trial limit reached. Saved examples are still available.'
 }
 if(trial){
  wrap.prepend(clock)
  status.textContent='Start live streams selected devices to Sign-Speak using the host’s credits. Voice reads final signs aloud. Replay is free.'
  trialUI(trial)
 }
 const video=document.createElement('video');video.autoplay=true;video.muted=true;video.playsInline=true;video.hidden=true
 const meter=document.createElement('meter');meter.max=1;meter.hidden=true;meter.setAttribute('aria-label','Microphone input level')
 const out=[0,1].map(j=>{
  const el=document.createElement('div')
  el.className='liveText';el.setAttribute('aria-live','polite')
  grid.children[j].querySelector('h2').after(j?meter:video,el)
  return el
 })
 const full=btn('Full screen',async()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  try{await page.requestFullscreen()}catch{status.textContent='Use F11 for full screen.'}
 })
 $('talkTools').prepend(full)
 const onFull=()=>full.textContent=document.fullscreenElement?'Exit full screen':'Full screen'
 document.addEventListener('fullscreenchange',onFull)
 let live=null,seq=0,queue=Promise.resolve(),player=null,release=null
 function mute(flag){for(const t of live?.stream?.getAudioTracks()||[])t.enabled=!flag}
 function halt(){
  seq++;queue=Promise.resolve();release?.();player?.pause();stopVoice();mute(false)
 }
 function speak(text){
  if(provider.value==='browser'||(trial&&!live?.sid)){say(text);return}
  const job=seq
  queue=queue.then(async()=>{
   if(job!==seq||!alive())return
   let url
   try{
    const {mp3}=await api('speak',{text,sid:live?.sid})
    if(job!==seq||!alive())return
    url=URL.createObjectURL(new Blob([Uint8Array.from(atob(mp3),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
    player=new Audio(url);mute(true)
    await new Promise((ok,fail)=>{release=ok;player.onended=ok;player.onerror=fail;player.play().catch(fail)})
   }catch{
    if(job===seq&&alive()){status.textContent='Sign-Speak audio unavailable. Trying browser voice.';say(text)}
   }finally{
    if(url)URL.revokeObjectURL(url)
    if(job===seq){mute(false);player=null;release=null}
   }
  })
 }
 function stop(message='Live stopped. Camera and microphone released.'){
  const c=live;live=null
  halt()
  if(!c)return
  clearInterval(c.countdown)
  if(c.sid)fetch('/end-live',{method:'POST',headers:{'X-Studio':'1'},body:JSON.stringify({sid:c.sid}),keepalive:true}).then(r=>r.json()).then(data=>{if(alive()&&!live&&data.left!=null)trialUI(data)}).catch(()=>{})
  clearTimeout(c.timer);clearTimeout(c.wait);cancelAnimationFrame(c.frame)
  c.stream?.getTracks().forEach(t=>t.stop());c.pc?.close();c.ctx?.close()
  if(c.url)fetch(c.url,{method:'DELETE',headers:c.auth,keepalive:true}).catch(()=>{})
  if(trial)trialUI(trial)
  grid.querySelector('.signalCheck')?.remove();grid.classList.remove('streaming');video.srcObject=null;video.hidden=meter.hidden=true
  delete status.dataset.phase;start.textContent='Start live';status.textContent=message
  cam.disabled=mic.disabled=record.disabled=false;listen.disabled=c.disabled
 }
 function process(c,e){
  if(live!==c)return
  if(e.type==='session.admitted'){
   clearTimeout(c.wait)
   c.admitted=true
   status.dataset.phase='ready'
   status.textContent=cam.checked?'LIVE · SIGN NOW · Pause to finish.':'LIVE · SPEAK NOW'
  }
  if(c.admitted&&e.type==='sign_activity_detection.activity'){
   status.textContent=e.state==='signing'?'Live · Signing detected…':'LIVE · SIGN NOW · Pause to finish.'
  }
  if(e.type==='session.waiting'){c.admitted=false;status.dataset.phase='waiting';status.textContent='WAIT · Waiting for a Sign-Speak session…'}
  if(e.type==='session.ended'||e.type==='error')return stop('Sign-Speak · '+(e.reason||e.error?.code||'Session ended'))
  const match=/^(slr|asr)\.transcript\.(delta|done)$/.exec(e.type)
  if(!match)return
  const side=match[1]==='slr'?0:1,final=match[2]==='done',text=(e.text||'').trim()
  if(!text||c.done.has(e.item_id))return
  out[side].textContent=text;out[side].classList.toggle('interim',!final)
  if(!final)return
  if(e.item_id)c.done.add(e.item_id)
  if(!side&&!auto.checked){
   const field=$('talkLeft')
   state.left=field.value=(field.value+' '+text).trim()
   status.textContent='Check your draft, then choose Speak now.'
   return
  }
  const turn={text,side:side?'right':'left',source:side?'Voice · asr.1':'ASL · IRIS 5'}
  state.turns.push(turn);renderTurn(turn,state.turns.length-1)
  if(!side)speak(text)
 }
 async function connect(){
  if(live)return stop()
  if(!cam.checked&&!mic.checked){status.textContent='Select at least one device.';return}
  stopMic();halt()
  $('talkPreview').querySelector('video')?.pause()
  grid.classList.add('streaming')
  const c=live={done:new Set(),disabled:listen.disabled}
  out.forEach(el=>el.textContent='')
  start.textContent='Stop live';cam.disabled=mic.disabled=record.disabled=listen.disabled=true
  status.dataset.phase='waiting'
  status.textContent='WAIT · Allow access to the selected devices in your browser.'
  let stage='device'
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:cam.checked?{width:{ideal:960},height:{ideal:540},frameRate:{ideal:24}}:false,audio:mic.checked?{echoCancellation:true,noiseSuppression:true}:false})
   if(live!==c){stream.getTracks().forEach(t=>t.stop());return}
   c.stream=stream
   for(const t of stream.getTracks())t.onended=()=>{if(live===c)stop('Device disconnected. Check your camera or microphone.')}
   if(cam.checked){video.hidden=false;video.srcObject=stream}
   if(mic.checked&&window.AudioContext){
    c.ctx=new AudioContext()
    const analyser=c.ctx.createAnalyser(),buf=new Uint8Array(512)
    analyser.fftSize=512;c.ctx.createMediaStreamSource(stream).connect(analyser)
    meter.hidden=false
    const signal=document.createElement('span')
    signal.className='signalCheck';signal.setAttribute('role','status')
    meter.after(signal)
    const began=Date.now()
    let last=began
    function tick(){
     if(live!==c)return
     analyser.getByteTimeDomainData(buf)
     meter.value=Math.min(1,Math.sqrt(buf.reduce((v,n)=>v+(n-128)**2,0)/512)/35)
     if(meter.value>.03)last=Date.now()
     const notice=Date.now()-last>6500?'No clear microphone signal. Check Windows Settings → System → Sound → Input volume.':''
     if(signal.textContent!==notice)signal.textContent=notice
     c.frame=requestAnimationFrame(tick)
    }
    tick()
   }
   stage='session';status.textContent='WAIT · Connecting to Sign-Speak. Do not start yet.'
   if(!trial)c.timer=setTimeout(()=>{if(live===c)stop('Five-minute limit reached. Start again to continue.')},300000)
   c.wait=setTimeout(()=>{if(live===c)stop('Connection timed out. Check WebRTC access or try one device.')},60000)
   const {token,ice,sid,seconds}=await api('live',{modes:[...(cam.checked?['slr']:[]),...(mic.checked?['asr']:[])]})
   if(live!==c){if(sid)await api('end-live',{sid});return}
   if(trial){
    c.sid=sid
    const deadline=Date.now()+seconds*1000
    c.countdown=setInterval(()=>{clock.textContent='Live trial · '+Math.max(0,Math.ceil((deadline-Date.now())/1000))+' s left'},250)
    c.timer=setTimeout(()=>{if(live===c)stop('Trial complete. Camera and microphone released.')},seconds*1000)
   }
   const pc=c.pc=new RTCPeerConnection({iceServers:ice})
   const channel=pc.createDataChannel('sign-speak-events')
   channel.onmessage=event=>process(c,JSON.parse(event.data))
   pc.onconnectionstatechange=()=>{if(live===c&&pc.connectionState==='failed')stop('WebRTC failed. Check your network or firewall.')}
   for(const type of ['audio','video']){
    const t=stream.getTracks().find(x=>x.kind===type)
    if(t)pc.addTrack(t,stream)
    else pc.addTransceiver(type,{direction:'inactive'})
   }
   await pc.setLocalDescription(await pc.createOffer())
   if(pc.iceGatheringState!=='complete')await new Promise(ok=>{
    const timer=setTimeout(ok,4500)
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);ok()}}
   })
   if(live!==c)return
   if(trial){
    const answer=await api('offer',{sid,sdp:pc.localDescription.sdp})
    if(live!==c)return
    trial.left=answer.left
    await pc.setRemoteDescription({type:'answer',sdp:answer.sdp})
    return
   }
   c.auth={Authorization:'Bearer '+token}
   const endpoint='https://api.sign-speak.com/v1/realtime/calls'
   const r=await fetch(endpoint,{method:'POST',headers:{...c.auth,'Content-Type':'application/sdp'},body:pc.localDescription.sdp,redirect:'error'})
   if(!r.ok)throw Error('WebRTC HTTP '+r.status)
   const loc=r.headers.get('Location')
   if(loc){
    const url=new URL(loc,endpoint)
    if(url.origin===new URL(endpoint).origin&&url.pathname.startsWith('/v1/realtime/calls/'))c.url=url.href
   }
   if(live!==c){if(c.url)fetch(c.url,{method:'DELETE',headers:c.auth}).catch(()=>{});return}
   await pc.setRemoteDescription({type:'answer',sdp:await r.text()})
  }catch(e){
   if(live!==c)return
   const errors={NotAllowedError:'Permission denied. Allow camera and microphone in the site settings and Windows Privacy settings.',NotFoundError:'Selected device not found. Try one device at a time.',NotReadableError:'Device busy. Close other camera or recording apps.'}
   stop(errors[e.name]||(stage==='device'?'Device access failed. '+e.name:'Connection failed. '+e.message))
  }
 }
 start.onclick=connect
 const leave=()=>stop()
 window.addEventListener('pagehide',leave)
 function dispose(){
  stop();window.removeEventListener('pagehide',leave);document.removeEventListener('fullscreenchange',onFull)
  if(document.fullscreenElement===page)document.exitFullscreen().catch(()=>{})
 }
 dispose.speak=speak;dispose.halt=halt
 return dispose
}
async function resetJudge(){
 if(!db.judge||!confirm('Reset the isolated judge demo? This clears only demo edits, variants and messages.'))return
 await api('reset-demo',{})
 for(const k of [signKey,pairKey,'access.replies'])localStorage.removeItem(k)
 location.reload()
}
const framesById=new Map()
function cueFingerprint(s){return JSON.stringify([s.start,s.end,s.text])}
function verified(x,s){return !!(x.teacher&&x.date&&x.fingerprint===cueFingerprint(s))}
function precision(i,s,q,entry=null,sample=null){
 endPreview()
 const rows=sample||signs()
 const old=rows.find(x=>x.id===i.id&&x.segment===s.id&&x.concept.toLowerCase()===(entry?.concept||q).toLowerCase())
 popup('Sign Precision','<div class="precision"><div><video id="fineVideo" playsinline muted></video><input id="fineSeek" aria-label="Video position" type="range" step="0.001"><output id="fineTime"></output><div class="tools" id="fineStep"></div><div class="tools" id="finePlay"></div><p id="frameInfo" role="status">Reading video timing…</p></div><div><p>'+esc(s.text)+'</p><label>Concept<input class="block" id="fineConcept" maxlength="80"></label><label>Variant or observation<input id="fineVariant" class="block" maxlength="160"></label><div class="tools" id="fineMarks"></div><p id="fineRange"></p><label>Teacher name<input id="teacherName" class="block" maxlength="80"></label><label><input id="attest" type="checkbox"> I reviewed this sign and its boundaries as a teacher.</label><p>Self-attested in this browser. Changes require a new check.</p><button class="primary" id="saveFine" disabled>Save example</button></div></div>')
 const v=$('fineVideo'),seek=$('fineSeek'),check=$('attest'),concept=$('fineConcept'),variant=$('fineVariant'),teacher=$('teacherName')
 let a=old?.a??s.start,b=old?.b??s.end,frames=[],frame,loop=false,dirty=false
 concept.value=old?.concept||q;variant.value=old?.variant||'';teacher.value=old?.teacher||''
 check.checked=!!old&&verified(old,s)
 function markChanged(){dirty=true;check.checked=false}
 for(const el of [concept,variant,teacher])el.oninput=markChanged
 function indexAt(t){
  let l=0,r=frames.length
  while(l<r){const m=(l+r)>>1;if(frames[m]<=t+.000001)l=m+1;else r=m}
  return Math.max(0,l-1)
 }
 function draw(){
  $('fineRange').textContent=cueTime(a)+' – '+cueTime(b)+' · '+(b-a).toFixed(3)+' s'
  $('fineTime').textContent=cueTime(v.currentTime)+(frames.length?' · Frame '+(1+indexAt(v.currentTime)):'')
  seek.value=v.currentTime
 }
 function pause(){loop=false;v.pause();cancelAnimationFrame(frame)}
 function move(t){pause();v.currentTime=Math.max(0,Math.min(v.duration,t));seek.min=Math.min(+seek.min,v.currentTime);seek.max=Math.max(+seek.max,v.currentTime);draw()}
 function step(dir){
  if(!frames.length)return move(v.currentTime+dir*.01)
  move(frames[Math.max(0,indexAt(v.currentTime)+dir)]??v.duration)
 }
 function play(repeat){
  pause();loop=repeat;v.currentTime=a
  function tick(){
   if(!v.isConnected||!modal.open)return
   if(v.currentTime>=b||v.ended){
    if(!loop){pause();return}
    v.currentTime=a;if(v.paused)v.play().catch(pause)
   }
   draw();frame=requestAnimationFrame(tick)
  }
  v.play().then(tick).catch(()=>{if(v.isConnected)$('error').textContent='Could not play this interval.'})
 }
 cleanup=()=>{pause();v.removeAttribute('src');v.load()}
 v.onloadedmetadata=async()=>{
  if(!v.isConnected)return
  b=Math.min(b,v.duration);if(a>=b)a=0
  seek.min=Math.max(0,Math.min(a,s.start)-2);seek.max=Math.min(v.duration,Math.max(b,s.end)+2)
  seek.oninput=()=>move(+seek.value)
  move(a)
  $('fineMarks').append(btn('Set start',()=>{pause();if(v.currentTime>=b)return $('error').textContent='Move before the end.';a=v.currentTime;markChanged();$('error').textContent='';draw()}),btn('Set end',()=>{pause();if(v.currentTime<=a)return $('error').textContent='Move after the start.';b=v.currentTime;markChanged();$('error').textContent='';draw()}))
  $('fineMarks').append(btn('Go to start',()=>move(a),'link'),btn('Go to end',()=>move(b),'link'))
  $('finePlay').append(btn('▶ Loop',()=>play(true),'primary'),btn('Pause',pause),btn('Whole sentence',()=>{a=s.start;b=Math.min(s.end,v.duration);move(a);markChanged()}))
  $('saveFine').disabled=false
  try{
   if(typeof browserApi==='undefined'&&!framesById.has(i.id)){
    const times=await api('frames/'+i.id)
    if(Array.isArray(times))framesById.set(i.id,times)
   }
   frames=framesById.get(i.id)||[]
  }catch{}
  if(!v.isConnected||$('fineVideo')!==v)return
  draw()
  $('frameInfo').textContent=frames.length?'Source frame timing · End is exclusive.':'Frame data unavailable · 10 ms steps.'
  $('fineStep').append(btn(frames.length?'−1 frame':'−10 ms',()=>step(-1)),btn(frames.length?'+1 frame':'+10 ms',()=>step(1)))
 }
 v.onerror=()=>{if(v.isConnected)$('error').textContent='Video not available.'}
 v.src=mediaSource(i.id)
 $('saveFine').onclick=()=>{
  const name=concept.value.trim()
  if(!name||check.checked&&!teacher.value.trim())return $('error').textContent='Enter the concept and, for verification, your name.'
  const duplicate=rows.some(x=>x!==old&&x.id===i.id&&x.segment===s.id&&x.concept.toLowerCase()===name.toLowerCase())
  if(duplicate)return $('error').textContent='This concept is already saved for the sentence.'
  const next={id:i.id,segment:s.id,concept:name,variant:variant.value.trim(),a,b}
  if(check.checked)Object.assign(next,{teacher:teacher.value.trim(),date:!dirty&&old&&verified(old,s)?old.date:new Date().toISOString(),fingerprint:cueFingerprint(s)})
  const updated=rows.filter(x=>x!==old).concat(next)
  if(!sample)localStorage.setItem(signKey,JSON.stringify(updated))
  pause();modal.close()
  if(section==='Visual dictionary')dictionary(sample?updated:null)
  toast(sample?'Tour example updated':check.checked?'Teacher verification saved':'Draft saved to Visual dictionary')
 }
}
