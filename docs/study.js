// All requests target the current Pages site. The archive is useful immediately
// while the browser preloads exam figures and the original paper pages.
const fileURL=path=>new URL('materials/'+path,location.href).href
const mediaEntries=[...mediaIndex.pictures,...mediaIndex.sheets]
const mediaByName=entries=>new Map(entries.map(([name,path])=>[name,fileURL(path)]))
const plateHost=mediaByName(mediaIndex.pictures)
const sheetHost=mediaByName(mediaIndex.sheets)
globalThis.studyPhoto=file=>plateHost.get(file)
globalThis.studySheet=file=>sheetHost.get(file)
const bundleCache='nexus-materials-'+new URL('.',location.href).pathname
const banner=document.getElementById('pack-status')
const toast=document.getElementById('download-status')
const imageProgress=document.getElementById('photos')
const notify=message=>{toast.textContent=message}
let saving=false,offlineIssue=false
async function studyCache(){
  try{return await caches.open(bundleCache)}catch{return null}
}
async function checkSHA(response,expected){
  const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer())
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===expected
}
async function loadResource(url,expected){
  const cache=await studyCache()
  const cached=await cache?.match(url)
  if(cached&&await checkSHA(cached.clone(),expected))return cached
  const stop=new AbortController()
  const timeout=setTimeout(()=>stop.abort(),45000)
  try {
    const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:stop.signal})
    if(!res.ok||!await checkSHA(res.clone(),expected))throw Error('Source unavailable or invalid hash')
    if(cache){
      try{await cache.put(url,res.clone())}catch{offlineIssue=true}
    }
    return res
  } finally {clearTimeout(timeout)}
}
function offlineStatus(message){
  notify(message)
  const box=document.querySelector('#autoDownload')
  if(box)box.textContent=message
}
function studyStorageProblem(){
  offlineStatus('অনলাইন পাঠ চালু আছে। অফলাইনের জন্য ব্রাউজারে স্থান খালি করে আবার চেষ্টা করুন।')
  imageProgress.textContent='Retry offline save'
  imageProgress.hidden=false
}
async function downloadAll(){
  if(saving)return
  saving=true
  imageProgress.hidden=true
  offlineIssue=false
  try{
    const bucket=await studyCache()
    if(!bucket)return studyStorageProblem()
    const bankURL=fileURL(mediaIndex.bank[0])
    const cached=new Set((await bucket.keys()).map(r=>r.url))
    if(!cached.has(bankURL)||!pastBank.records.length){
      offlineStatus('প্রশ্নভান্ডার সংরক্ষণ অসম্পূর্ণ। অনলাইনে আবার খুলুন।')
      imageProgress.hidden=false
      imageProgress.textContent='Reload archive'
      imageProgress.onclick=()=>location.reload()
      return
    }
    const missing=mediaEntries.filter(([,path])=>!cached.has(fileURL(path)))
    let saved=mediaEntries.length-missing.length,failed=0
    const report=()=>offlineStatus('অফলাইনে সংরক্ষণ · '+saved+' / '+mediaEntries.length+' চিত্র ও পৃষ্ঠা')
    if(missing.length)report()
    async function next(){
      while(missing.length&&failed<8&&!offlineIssue){
        const [,path,digest]=missing.shift()
        try{
          await loadResource(fileURL(path),digest)
          if(!offlineIssue)saved++
          if(saved%5===0)report()
        }catch{failed++}
      }
    }
    await Promise.all(Array.from({length:6},next))
    if(offlineIssue)return studyStorageProblem()
    if(saved<mediaEntries.length){
      offlineStatus('সংরক্ষণ বাকি · '+(mediaEntries.length-saved)+' চিত্র ও পৃষ্ঠা। সংযোগ ফিরলে আবার শুরু হবে।')
      imageProgress.hidden=false
      imageProgress.textContent='Retry download'
      return
    }
    const complete=new Set((await bucket.keys()).map(r=>r.url))
    if(!complete.has(bankURL)||!mediaEntries.every(([,path])=>complete.has(fileURL(path))))return studyStorageProblem()
    if(!navigator.serviceWorker?.controller){
      offlineStatus('প্রশ্ন ও সব ছবি সংরক্ষিত। অফলাইনে খুলতে অ্যাপ ক্যাশ প্রস্তুত হওয়া প্রয়োজন।')
      return
    }
    offlineStatus('সম্পূর্ণ অফলাইন · '+pastBank.records.length+' প্রশ্ন · '+plateHost.size+' চিত্র · '+sheetHost.size+' পৃষ্ঠা')
    const active=new Set([bankURL,...mediaEntries.map(([,path])=>fileURL(path))])
    for(const url of complete)if(!active.has(url)&&url.startsWith(fileURL('')))await bucket.delete(url)
  } catch{studyStorageProblem()}
  finally{saving=false}
}
function autoSave(){
  imageProgress.onclick=downloadAll
  window.addEventListener('online',downloadAll)
  navigator.serviceWorker?.addEventListener('controllerchange',downloadAll)
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&imageProgress.hidden===false)downloadAll()
  })
  return downloadAll()
}

'use strict'
const pastBank={records:[],exams:[]}
async function importPapers(){
  const p=packManifest
  const response=await loadResource(fileURL(mediaIndex.bank[0]),p.sha)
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
    await importPapers()
    notify('5,350 past questions · 10th – 50th')
    renderRuntime()
    await autoSave()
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
