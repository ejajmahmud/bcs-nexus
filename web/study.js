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
