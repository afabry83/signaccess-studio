// Standalone preview. No server API, personal data or credentials in the bundle.
const mediaUrls=new Map()
const sampleSetup=async()=>{
 for(const sample of window.studioSamples||[]){
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
   const response=await fetch(sample.url)
   if(response.ok&&!response.headers.has('accept-ranges'))mediaUrls.set(sample.id,URL.createObjectURL(await response.blob()))
   else await response.body?.cancel()
  }
  if(await browserLibrary('get',sample.id))continue
  await browserLibrary('put',{id:sample.id,item:{...sample,collection:'',favorite:false,available:true,
    status:'completed',notes:[],deleted:[],revision:0,model:'iris.5.glance',text:sample.segments.map(s=>s.text).join(' ')}})
 }
}
const browserStore=new Promise((ok,fail)=>{
 const r=indexedDB.open('SignReviewWeb-v1',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('library',{keyPath:'id'})
 r.onsuccess=()=>ok(r.result)
 r.onerror=()=>fail(r.error)
})
async function browserLibrary(action,...args){
 const db=await browserStore
 return new Promise((ok,fail)=>{
  const tx=db.transaction('library',action==='put'?'readwrite':'readonly')
  const op=tx.objectStore('library')[action](...args)
  tx.oncomplete=()=>ok(op.result)
  tx.onabort=()=>fail(new Error('Browser storage unavailable.'))
 })
}
let setup
async function browserApi(path,d,clip){
 if(path==='api'){
  await (setup??=sampleSetup())
  const items=[]
  for(const record of await browserLibrary('getAll')){
   if(window.studioSamples?.length && /^sample-people-[123]$/.test(record.id)){
    if(!record.item?.notes?.length&&!record.item?.revision&&!record.item?.favorite&&!record.item?.collection&&!record.item?.confirmed)continue
    record.item.source='demo'
   }
   const source=window.studioSamples?.find(x=>x.id===record.id)
   if(source)mediaUrls.set(record.id,mediaUrls.get(record.id)||source.url)
   else if(!mediaUrls.has(record.id))mediaUrls.set(record.id,URL.createObjectURL(record.blob))
   if(record.item)items.push(record.item)
  }
  return {items,ready:false,ffmpeg:false}
 }
 if(path==='upload'){
  if(!d.size||d.size>100000000||!d.type.startsWith('video/'))throw Error('Choose a video up to 100 MB.')
  const id=crypto.randomUUID()
  const item=clip?null:{id,title:'Local video',collection:'',favorite:false,available:true,status:'idle',notes:[],segments:[],deleted:[],revision:0}
  await browserLibrary('put',{id,item,blob:d})
  return id
 }
 const record=await browserLibrary('get',d.id),i=record.item
 let result=true
 if(path==='edit'){
  for(const k of ['title','collection','favorite'])if(k in d)i[k]=d[k]
 }else if(path==='note'){
  result=crypto.randomUUID()
  i.notes.push({...d,id:result,status:'idle'})
 }else if(path==='confirm'&&d.note){
  Object.assign(i.notes.find(n=>n.id===d.note),{text:d.text,confirmed:true})
 }else if(path==='subtitle'||path==='confirm'){
  if(i.revision!==d.revision)throw Error('Reload before editing.')
  const a=i.segments,removed=i.deleted
  if(path==='confirm'){
   a.forEach((s,j)=>{if(!d.lines[j].trim())throw Error('Remove empty lines first.');s.original??=s.text;s.text=d.lines[j].trim()})
  }else if(d.action==='delete'){
   removed.push(...a.splice(a.findIndex(s=>s.id===d.segment),1))
  }else{
   const s=d.action==='restore'?removed.splice(removed.findIndex(x=>x.id===d.segment),1)[0]:
    {id:d.segment||crypto.randomUUID(),start:d.start,end:d.end,text:d.text.trim(),manual:!d.segment||!!a.find(x=>x.id===d.segment)?.manual}
   if(!s.text||a.some(x=>x.id!==s.id&&x.start<s.end&&x.end>s.start))throw Error('Check the text and overlapping times.')
   const old=a.find(x=>x.id===s.id)
   if(old)Object.assign(old,{original:old.original??old.text,originalStart:old.originalStart??old.start,originalEnd:old.originalEnd??old.end},s)
   else a.push(s)
   a.sort((x,y)=>x.start-y.start)
  }
  i.text=a.map(s=>s.text).join(' ');i.revision++;i.confirmed=path==='confirm'
 }else throw Error('This action requires the Python edition.')
 await browserLibrary('put',record)
 return result
}
