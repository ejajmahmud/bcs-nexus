// Local study pack. The selected file is validated on-device without uploading it.
const paperShelf='study-material-'+personalPack.id.slice(0,16)
const sheetFiles=sittings.exams.flatMap(p=>p.pages)
const paperURL=name=>new URL('facsimiles/'+name,location.href).href
let ownPaperFiles=false
async function hasStudyFile(){
  try {return !!await (await caches.open(paperShelf)).match(paperURL('installed'))}
  catch{return false}
}
async function installStudyFile(input){
  const file=input.files?.[0]
  if(!file)return
  const message=document.querySelector('#installStatus')
  const print=s=>{if(message?.isConnected)message.textContent=s}
  input.disabled=true
  const sizes=personalPack.bytes
  try {
    if(file.size!==sizes.reduce((a,b)=>a+b,0) || !await checkSHA(new Response(file),personalPack.id)){
      throw Error('এই সংস্করণের সঙ্গে ফাইল মিলছে না। BCS-Nexus.bcspack ফাইলটি বেছে নিন।')
    }
    const pages=await caches.open(paperShelf)
    const store=await studyCache()
    if(!store)throw Error('এই ব্রাউজারে অফলাইন স্টোরেজ পাওয়া যায়নি।')
    const entries=[[server+'bcs_preliminary_question_bank.json',store,'application/json'],
      ...Array.from(plateHost.values()).map(url=>[url,store,url.endsWith('.png')?'image/png':'image/jpeg']),
      ...sheetFiles.map(p=>[paperURL(p.name),pages,'image/webp'])]
    if(entries.length!==sizes.length)throw Error('এই সংস্করণের ইনভেন্টরি আলাদা।')
    let offset=0
    await pages.delete(paperURL('installed'))
    for(let i=0;i<entries.length;i+=5){
      await Promise.all(entries.slice(i,i+5).map(([url,cache,type],n)=>{
        const start=offset
        offset+=sizes[i+n]
        return cache.put(url,new Response(file.slice(start,offset,type),{headers:{'Content-Type':type}}))
      }))
      print('সংরক্ষিত · '+Math.min(entries.length,i+5)+' / '+entries.length)
    }
    if(offset!==file.size)throw Error('প্যাক অসম্পূর্ণ।')
    await pages.put(paperURL('installed'),new Response(personalPack.id))
    if(!pastBank.records.length){location.reload();return}
    ownPaperFiles=true
    imageProgress.hidden=true
    notify('সম্পূর্ণ অফলাইন সংগ্রহ প্রস্তুত')
    render()
  } catch(err) {
    print('ফাইল রাখা যায়নি। '+err.message)
  } finally {input.disabled=false;input.value=''}
}
document.addEventListener('change',e=>{if(e.target.id==='localStudyFile')installStudyFile(e.target)})

'use strict'
const pastBank={records:[],exams:[]}
// The archive stays at the credited publisher's public commit. No private
// accounts, quiz state, notes or API tokens are sent to the upstream host.

const bundleCache='bcs-study-files-'+packManifest.revision
const server=packManifest.host
const plateHost = new Map(packManifest.plates.map(([name,url])=>[name,server+url]))
const banner=document.getElementById('pack-status')
const toast=document.getElementById('download-status')
const imageProgress=document.getElementById('photos')
function notify(message){
  toast.textContent=message
}
async function studyCache(){
  try {return await caches.open(bundleCache)}catch{return null}
}
async function loadResource(url,check) {
  const cache=await studyCache()
  const hit=await cache?.match(url)
  if(hit && await check(hit.clone()))return hit
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(28000)})
  if(!response.ok || !await check(response.clone()))throw new Error('Source unavailable or checksum failed')
  try {await cache?.put(url,response.clone())} catch {offlineIssue=true}
  return response
}
let offlineIssue=false
async function checkSHA(response,hash){
  const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer())
  return Array.from(new Uint8Array(bytes),c=>c.toString(16).padStart(2,'0')).join('')===hash
}
async function importPapers(){
  const p=packManifest
  const response=await loadResource(server+'bcs_preliminary_question_bank.json',r=>checkSHA(r,p.sha))
  const raw=await response.json()
  if(raw.questions.length!==p.count)throw Error('Unexpected inventory')
  const plates=Object.fromEntries(p.plates.map(([file,path])=>[path,file]))
  const clean=text=>text.replaceAll('\r','').trim()
  const records=raw.questions.map(q=>{
    const y=+q.exam_slug.slice(0,2),n=q.question_number
    const id=y+'.'+n
    const o=Array.from('abcd',letter=>clean(q['option_'+letter]))
    return {id,y,n,s:p.subjects[q.subject_id-1],p:clean(q.question),o,
      k:q.correct_answer?'ABCD'.indexOf(q.correct_answer):-1,
      e:clean(q.solve_note),bn:p.supplements[id]||'',flags:p.flags[id]||[],
      img:q.question_image_paths.map(file=>plates[file]),
      sol:q.solve_note_image_paths.map(file=>plates[file])}
  })
  if(records.some(q=>q.img.concat(q.sol).includes(undefined))) throw Error('Missing image reference')
  Object.assign(pastBank,{records,exams:p.exams,repo:p.repo,license:p.terms,revision:p.revision})
}
globalThis.studyPhoto=file=>plateHost.get(file)
async function imageCount(){
  const bucket=await studyCache()
  if(!bucket)return 0
  let done=0
  const allowed=new Set(plateHost.values())
  for(const request of await bucket.keys())if(allowed.has(request.url))done++
  return done
}
async function showMedia(){
  const n=await imageCount()
  imageProgress.hidden=n===plateHost.size
  imageProgress.textContent='Save figures offline · '+n+'/'+plateHost.size
  if(n===plateHost.size)notify('সম্পূর্ণ প্রশ্নভান্ডার ও চিত্র অফলাইনে প্রস্তুত।')
}
async function fetchPlates(){
  imageProgress.disabled=true
  const cache=await studyCache()
  if(!cache){notify('Offline storage unavailable. Enable storage and retry.');imageProgress.disabled=false;return}
  const saved=new Set((await cache.keys()).map(r=>r.url))
  const missing=[...plateHost.values()].filter(url=>!saved.has(url))
  let ok=plateHost.size-missing.length,fail=0
  while(missing.length&&fail<10){
    await Promise.all(missing.splice(0,4).map(async url=>{
      try{
        await loadResource(url,async response=>response.headers.get('content-type')?.startsWith('image/'))
        ok++
      }catch{fail++}
    }))
    imageProgress.textContent='Saving figures · '+ok+'/'+plateHost.size
  }
  imageProgress.disabled=false
  await showMedia()
  if(!imageProgress.hidden)notify('Questions available · Some figures pending. Tap to resume.')
}
function renderRuntime(){
  for(const file of ['reader.js','plan.js','app.js']){
    const element=document.createElement('script')
    element.async=false
    element.src=file
    element.onerror=()=>notify('Page assets failed to load. Reopen the page online.')
    document.head.appendChild(element)
  }
}
async function loadPack(){
  try {
    notify('বিগত প্রশ্ন লোড হচ্ছে · 10th – 50th')
    if(typeof hasStudyFile==="function")ownPaperFiles=await hasStudyFile()
    await importPapers()
    notify(offlineIssue||!await studyCache()?'Archive loaded · storage unavailable':'5,350 past questions · 10th – 50th')
    renderRuntime()
    imageProgress.hidden=false
    imageProgress.onclick=fetchPlates
    await showMedia()
  } catch {
    if(!pastBank.records.length){
      notify('পূর্ববর্তী প্রশ্ন লোড হয়নি। অনুশীলন চালু আছে।')
      const retry=document.createElement('button')
      retry.textContent='Reload archive'
      retry.onclick=()=>location.reload()
      banner.append(retry)
      renderRuntime()
    }
  }
}
loadPack()
