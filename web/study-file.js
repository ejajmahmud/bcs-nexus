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
