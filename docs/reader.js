'use strict'
// Separate namespace for source transcriptions. An adaptation such as 46.32 has
// no positional relationship to question 32 in a transcription of another set.
const papers = pastBank.records
const paperById = new Map(papers.map(q=>[q.id,q]))
const archiveNames = {bn:'বাংলা',en:'ইংরেজি',bd:'বাংলাদেশ',world:'আন্তর্জাতিক',geo:'ভূগোল ও পরিবেশ',sci:'সাধারণ বিজ্ঞান',ict:'কম্পিউটার ও তথ্যপ্রযুক্তি',math:'গাণিতিক যুক্তি',mind:'মানসিক দক্ষতা',eth:'নৈতিকতা'}
const reasons = {
  missing:'উৎসে কোনো উত্তর নির্ধারিত নেই।', duplicate:'অভিন্ন বিকল্প পাওয়া গেছে।',
  dated:'প্রশ্নটি পরীক্ষার সময়ের তথ্যের ওপর নির্ভরশীল হতে পারে।',
  disputed:'উৎসের ব্যাখ্যায় বিকল্প বা উত্তর নিয়ে আপত্তি আছে।',
  sitting:'২৪তম পরীক্ষার একাধিক প্রশ্নসেট আলাদা করে মেলানো বাকি।',
  ambiguous:'মূল ভাষা, দাগ বা চিত্র পুনরায় পরীক্ষা করা দরকার।',
  conflict:'দুই প্রকাশকের উত্তরে অমিল রয়েছে।'
}
const reviewTags = q => externalReview.outcomes[q.id]?.[0]==='conflict'?[...q.flags,'conflict']:q.flags
const rechecked=q=>sittings.rechecked[q.id]===q.k&&q.k>=0
const scorable=q=>!reviewTags(q).length && q.k>=0 && externalReview.outcomes[q.id]?.[0]==='agree'
const studyKey=q=>scorable(q)?'দুই উৎসে মিল':reviewTags(q).length?'পর্যালোচনা বাকি':'একটি উত্তরসূত্র'
const bnLetters = ['ক','খ','গ','ঘ']
const totals = {
  agreed:papers.filter(q=>externalReview.outcomes[q.id]?.[0]==='agree').length,
  held:papers.filter(q=>reviewTags(q).length).length,
  usable:papers.filter(scorable).length
}
function archiveState(){
  if(!state.paper) state.paper={picks:{},stars:[],place:{},pinned:''}
  return state.paper
}
const indexes = {all:papers}
for (const e of pastBank.exams) indexes['y'+e.y]=[]
for (const s in archiveNames) indexes['s'+s]=[]
for (const q of papers){
  indexes['y'+q.y].push(q)
  indexes['s'+q.s].push(q)
}
for (const e of pastBank.exams) indexes['y'+e.y].sort((a,b)=>a.n-b.n)
function collection(id){
  if(id.startsWith('daily'))return practiceFor(Number(id.slice(5)))
  const u=archiveState()
  if(id==='testerrors')return papers.filter(q=>state.mockReview?.[q.id]===false)
  if(id==='stars')return u.stars.map(k=>paperById.get(k)).filter(Boolean)
  if(id==='issues')return papers.filter(q=>reviewTags(q).length)
  if(id==='different')return papers.filter(q=>externalReview.outcomes[q.id]?.[0]==='conflict')
  if(id==='miss')return papers.filter(q=>scorable(q)&&u.picks[q.id]>=0&&u.picks[q.id]!==q.k)
  if(id==='unseen')return papers.filter(q=>!Object.hasOwn(u.picks,q.id))
  return indexes[id]||[]
}
function packLabel(id){
  if(id.startsWith('daily'))return 'Day '+id.slice(5)+' · BCS 365'
  if(id.startsWith('t') && topicNames[id])return topicNames[id]
  const names={testerrors:'Test mistakes',all:'সব প্রতিলিপি',stars:'সংরক্ষিত প্রশ্ন',issues:'পুনরীক্ষণ',different:'উত্তরে অমিল',miss:'ভুলের খাতা',unseen:'অনুত্তরিত'}
  if(id.startsWith('y'))return 'BCS '+id.slice(1)+' · '+paperName(id.slice(1))
  return names[id]||archiveNames[id.slice(1)]
}
function paperSearch(){
  return `<label class="search">${icon('search')}<input type="search" id="packSearch" value="${escapeText(query)}" aria-label="Search the offline papers" placeholder="বিসিএস, বিষয় বা শব্দ খুঁজুন"></label>
    <div id="packHits"></div>`
}
function archiveProgress(){
  const u=archiveState()
  const seen=papers.filter(q=>u.picks[q.id]>=0)
  const eligible=seen.filter(scorable)
  const right=eligible.filter(q=>u.picks[q.id]===q.k)
  return '<h2>Past questions</h2><div class="paper"><b>'+seen.length+' / '+papers.length+' answered</b>'+bar(seen.length,papers.length)+
    '<p>'+right.length+' correct of '+eligible.length+' counted · '+(seen.length-eligible.length)+' ungraded</p>'+
    row('paper:miss','refresh-cw','Review paper mistakes',(eligible.length-right.length)+' to review')+'</div>'
}
function archiveIndex(){
  if(!papers.length)return paperEntry()+adapted()
  const u=archiveState()
  return `<div class="testCover archiveCover"><span class="scene planet" aria-hidden="true"></span><div><h1>BCS papers</h1><small>বিগত প্রশ্নপত্র · ${pastBank.exams.length} sets</small></div></div>
    ${paperSearch()}<section id="paperOverview">
    ${paperEntry()}
    ${u.pinned?row('item:'+u.pinned,'play','পড়া চালিয়ে যান','BCS '+u.pinned.split('~')[0]):''}
    <div class="paper"><strong>${papers.length.toLocaleString('en')} প্রশ্ন · ১০ম–৫০তম</strong>
    <p class="sub">প্রতি পরীক্ষার একটি সংগৃহীত সেট। হুবহু স্ক্যান ও পিএসসির সরকারি উত্তরপত্রের সঙ্গে যাচাই বাকি।</p>
    ${row('credits','library','উত্তর যাচাই ও উৎস',totals.agreed+' মিল · '+collection('different').length+' অমিল')}</div>
    <div class="grid">${tile('catalog','book-open','বিষয় অনুসারে','১০টি বিষয়')}${tile('paper:stars','bookmark','সংরক্ষিত',u.stars.length+' প্রশ্ন')}
    ${tile('paper:miss','refresh-cw','ভুল অনুশীলন',collection('miss').length+' প্রশ্ন')}${tile('adapted','pen-tool','Adapted practice',questions.length+' items · Includes 51')}</div>
    ${row('topics','list-checks','Topic drills',Object.keys(topicNames).length+' keyword groups')}
    ${archiveRow('unseen')}
    <h2>পরীক্ষা অনুযায়ী</h2><p class="sub">৫১তম বিশেষের মেডিকেল সেট উপরে আলাদা দেওয়া আছে। নিচের অনুশীলন আলাদাভাবে লেখা।</p>
    ${row('year:51','pen-tool','৫১তম বিশেষ · Adapted drills',yearPack('51').length+' অনুশীলন')}
    ${pastBank.exams.slice().reverse().map(e=>archiveRow('y'+e.y)).join('')}
    </section>`
}
function archiveRow(id){
  const u=archiveState()
  const all=collection(id)
  const tried=all.filter(q=>Object.hasOwn(u.picks,q.id)).length
  return row('paper:'+id,'files',packLabel(id),tried+' / '+all.length+' দেখা হয়েছে')
}
function archiveCatalog(){
  return '<h1>বিষয়ভিত্তিক প্রশ্ন</h1>'+Object.keys(archiveNames).map(s=>archiveRow('s'+s)).join('')+
    row('paper:all','library','সব প্রশ্ন',papers.length+' transcriptions')
}
function examRow(q,group){
  const answer=archiveState().picks[q.id]
  const symbol=answer===undefined?'files':!scorable(q)?'book-open':answer===q.k?'circle-check':'circle-x'
  const caption='BCS '+q.y+' · '+q.n+' · '+archiveNames[q.s]
  return row('item:'+q.id+'~'+group,symbol,escapeText(q.p.slice(0,115))+(q.p.length>115?'…':'')||'চিত্রভিত্তিক প্রশ্ন', caption)
}
const paperText=papers.map(q=>[q.p,...q.o,archiveNames[q.s]].join(' ').normalize('NFC').toLowerCase())
const matchIndex=Object.fromEntries(papers.map((q,i)=>[q.id,i]))
function filterPapers(){
  const input=$('#packSearch')
  if(!input)return
  const search=query.trim().toLowerCase().normalize('NFC')
  $('#paperOverview').hidden=!!search
  const box=$('#packHits')
  if(!search){box.innerHTML='';return}
  const examNumber=languageDigits(search).replace(/^(bcs|বিসিএস)\s*/,'').replace(/(তম|th|st|nd|rd)?\s*(বিসিএস|bcs)?$/,'').trim()
  if(/^\d{1,2}$/.test(examNumber)){
    const list = indexes['y'+examNumber]?archiveRow('y'+examNumber):'<p>এই পরীক্ষার পূর্ণ প্রতিলিপি এখনো নেই।</p>'
    box.innerHTML=list+(years.includes(examNumber)?row('year:'+examNumber,'pen-tool','Adapted BCS '+examNumber,yearPack(examNumber).length+' practice items'):'')
    return
  }
  const group=page==='years'?'all':page.split(':')[1]
  const list=collection(group).filter(q=>paperText[matchIndex[q.id]].includes(search))
  box.innerHTML='<p>'+list.length+' ফলাফল</p>'+list.slice(0,60).map(q=>examRow(q,group)).join('')+
    (list.length>60?'<p>প্রথম ৬০টি দেখানো হচ্ছে। আরও নির্দিষ্ট করে লিখুন।</p>':'')
}
function examPage(id){
  let [group,start]=id.split('~')
  const u=archiveState()
  const list=collection(group)
  const index=Math.max(0,Math.min(Number(start)||0,Math.max(0,list.length-1)))
  const graded=list.filter(q=>scorable(q)&&u.picks[q.id]>=0)
  const points=graded.filter(q=>u.picks[q.id]===q.k).length
  const exam=group.startsWith('y')?pastBank.exams.find(x=>x.y===Number(group.slice(1))):null
  const pos=list.find(q=>q.id===u.place[group])||list[0]
  const info=exam?'উৎসের সেট · '+escapeText(exam.set||'অনুল্লিখিত')+' · ':'' 
  return `<h1>${packLabel(group)}</h1>
  <div class="paper"><strong>${info}${list.length} প্রশ্ন</strong>
  <p>মিল থাকা ও গণনাযোগ্য উত্তর · ${points} / ${graded.length}</p>
  <small>অন্যান্য প্রশ্ন পড়া ও উত্তর দেওয়া যায়। সেগুলো স্কোরে ধরা হয় না।</small>
  ${pos?action('item:'+pos.id+'~'+group,(u.place[group]?'চালিয়ে যান':'শুরু করুন')+' · '+pos.id):''}</div>
  ${paperSearch()}<section id="paperOverview">
  ${list.length?'<h2>'+(index+1)+' – '+Math.min(index+30,list.length)+'</h2>':'<p>এখনও কোনো প্রশ্ন নেই।</p>'}
  ${list.slice(index,index+30).map(q=>examRow(q,group)).join('')}
  <div class="between">${index?command('offset:'+(index-30),'← আগের পাতা'):''}
  ${index+30<list.length?command('offset:'+(index+30),'পরের পাতা →'):''}</div></section>`
}
const command=(target,title)=>`<button class="link" data-action="${target}">${title}</button>`
const plate=(path,alt)=>`<button class="plate" data-action="expand" aria-label="${alt}"><img alt="${alt}" ${globalThis.studyPhoto?'crossorigin="anonymous" referrerpolicy="no-referrer"':''} src="${globalThis.studyPhoto?globalThis.studyPhoto(path):path}"></button>`
// Keep a cursor after a correct retry, an answer in Unseen or an unstar.
function readingList(pack,id){
  const list=collection(pack)
  const current=paperById.get(id)
  if(list.includes(current))return list
  if(pack==='stars')return [current,...list]
  const at=list.findIndex(q=>q.y>current.y || (q.y===current.y && q.n>current.n))
  list.splice(at<0?list.length:at,0,current)
  return list
}
function examItem(route){
  const [id,pack]=route.split('~')
  const u=archiveState()
  const q=paperById.get(id)
  const list=readingList(pack,id)
  const i=list.indexOf(q)
  const selected=u.picks[id]
  const visible=selected!==undefined
  const star=u.stars.includes(id)
  const labels=reviewTags(q)
  const status=externalReview.outcomes[id]
  const proof=externalReview.review[id]?.split('|')
  u.pinned=route
  u.place[pack]=id
  const keyText=q.id==='24.91'?'প্রতিলিপির অঙ্কে সঠিক বিকল্প নেই। উৎসের ২৫৬ পেতে বর্গচিহ্নগুলো বাদ যায়।':q.k<0?'উত্তর অনির্ধারিত':bnLetters[q.k]+' · '+escapeText(q.o[q.k])
  return `
    ${pack.startsWith('daily')?command('daily:'+pack.slice(5),'← Day '+pack.slice(5)):''}
    <div class="between"><b>BCS ${q.y} · প্রশ্ন ${q.n}</b>
    <button class="circle" data-action="pin" aria-label="Bookmark transcription" aria-pressed="${star}">${icon(star?'bookmark-check':'bookmark')}</button></div>
    <span class="tag">${archiveNames[q.s]}</span> <small>${studyKey(q)}</small>
    ${labels.length?'<aside class="explain">'+labels.map(f=>reasons[f]).join(' ')+'</aside>':''}
    <h2 class="original">${escapeText(q.p||'নিচের চিত্রটি দেখুন')}</h2>
    ${q.img.map(file=>plate(file,'প্রশ্নের চিত্র')).join('')}
    ${q.o.map((value,j)=>{
      const chosen=selected===j
      const css=visible&&scorable(q)&&selected>=0?j===q.k?'right':chosen?'wrong':'':chosen?'picked':''
      return `<button data-action="choose:${j}" class="option ${css}" ${visible?'disabled':''}><span>${bnLetters[j]}</span><b class="grow original">${escapeText(value)}</b>${chosen?'✓':''}</button>`
    }).join('')}
    ${visible?`<div class="explain" role="status">
    <b>${selected<0?'উত্তর দেখেছেন':scorable(q)?selected===q.k?'সঠিক':'ভুল':'নম্বরের বাইরে'} · উৎসের উত্তর</b><p>${keyText}</p>
    ${status?.[0]==='conflict'?'<p>অন্য প্রকাশকের উত্তর · '+bnLetters[status[1]]+' · '+escapeText(q.o[status[1]])+'</p>':''}
    ${proof?'<aside class="reviewNote"><b>সম্পাদকীয় পুনর্বিবেচনা</b><p>'+escapeText(proof[0])+'</p></aside>':''}
    ${rechecked(q)?'<aside class="reviewNote">সূত্র ধরে গণনা ও নির্বাচিত বিকল্প মিলিয়ে দেখা হয়েছে।</aside>':''}
    ${q.bn?'<h3>বাংলায় বোঝা যাক</h3><p>'+escapeText(q.bn)+'</p>':''}
    ${q.e&&!q.bn?'<h3>সংগৃহীত ব্যাখ্যা</h3><p class="original">'+escapeText(q.e)+'</p>':''}
    ${q.sol.map(file=>plate(file,'সমাধানের চিত্র')).join('')}</div>
    ${command('againPast','আবার চেষ্টা করুন')}` : command('choose:4','উত্তর না দিয়ে ব্যাখ্যা দেখুন')}
    <div class="between">
    ${i>0?command('shift:-1','← আগের প্রশ্ন'):''}
    ${i>=0&&i+1<list.length?command('shift:1','পরের প্রশ্ন →'):command('toIndex','তালিকায় ফিরুন')}</div>
    <details><summary>উৎস ও যাচাই</summary><p>Uttoron Academy · SangbitDas/bcs-dataset · #${q.n}</p>
    <p>এটি প্রকাশকের প্রতিলিপি। প্রশ্নের ক্রম বা উত্তর সরকারি নথির সঙ্গে মিলিয়ে নিশ্চিত করা বাকি।</p>
    <code>${escapeText(pastBank.repo)}/blob/${pastBank.revision}/data/processed/json/${pastBank.exams.find(e=>e.y===q.y).slug}.json</code>
    ${status?'<p>দ্বিতীয় উত্তরসূচি · '+escapeText(externalReview.compared[q.y])+'</p>':''}
    ${proof?.[1]?'<code>'+escapeText(proof[1])+'</code>':''}</details>
    ${row('credits','files','Archive & credits','Editorial keys · offline study edition')}`
}
function creditPage(){
  return `<h1>উৎস ও সীমা</h1><section class="paper">
  <p>১০ম থেকে ৫০তম বিসিএস · ${papers.length}টি প্রতিলিপি · প্রতি নম্বরের একটি সংগ্রহ। পূর্ববর্তী নিয়োগ, বিকল্প সেট, পুনঃপরীক্ষা, কিছু বিশেষায়িত অংশ ও পূর্ণ লিখিত খাতা এই গণনায় নেই।</p>
  <p>মুদ্রিত কপির ছবি থেকে পাঠ যাচাই এবং সরকারি চূড়ান্ত উত্তরসূচি মেলানো বাকি। দ্বিতীয় সূত্রে একই প্রশ্ন ও বিকল্প পাঠ মিলিয়ে উত্তর তুলনা করা হয়েছে। দুই প্রকাশকের একই ভুল থাকতে পারে।</p>
  <p>দুই উৎসের মিল ${totals.agreed} · অমিল ${collection('different').length} · গণনাযোগ্য ${totals.usable}। অন্য সব প্রশ্ন স্কোরের বাইরে।</p>
  <p>বাংলা ব্যাখ্যা লিখিত বা চিত্রে দেওয়া আছে। চিত্র বড় করতে চাপুন। সময়নির্ভর তথ্য পরীক্ষার বছর অনুযায়ী যাচাই করুন।</p></section>
  ${row('paper:different','files','দুই উত্তরসূচিতে অমিল',collection('different').length+' প্রশ্ন')}
  ${row('paper:issues','files','পর্যালোচনার তালিকা',totals.held+' flagged')}
  <h2>Offline study edition</h2><div class="paper">Transcriptions, keys, notes and diagrams from Uttoron Academy, compiled by SangbitDas. Question rights remain with their owners. Personal research and study only. No affiliation or endorsement.
  <code>https://uttoron.academy/QuestionBank</code>
  <code>${escapeText(pastBank.repo)}/tree/${pastBank.revision}</code>
  <p>Secondary answer comparison · bd3schools. Matched by normalized stem and at least three choices, then by answer text.</p>
  <details><summary>Data terms</summary><p class="original">${escapeText(pastBank.license)}</p></details></div>`
}
function paperAction(op,id){
  if(op==='expand')return true
  if(!['shift','choose','againPast','pin','offset','toIndex'].includes(op))return false
  const route=page.split(':')[1]
  if(op==='offset'){
    page='paper:'+route.split('~')[0]+'~'+id
    render()
    return true
  }
  const [code,pack]=route.split('~')
  const u=archiveState()
  if(op==='shift'){
    const list=readingList(pack,code)
    const index=list.findIndex(q=>q.id===code)
    const next=list[index+Number(id)]
    if(next && index!==-1){page='item:'+next.id+'~'+pack;render()}
  } else if(op==='toIndex'){
    if(stack.length)window.nexusBack()
    else go('years')
  } else if(op==='pin'){
    u.stars=u.stars.includes(code)?u.stars.filter(k=>k!==code):[...u.stars,code]
    render(window.scrollY)
  } else if(op==='againPast'){
    delete u.picks[code]
    render()
  } else if(op==='choose' && !Object.hasOwn(u.picks,code)){
    if(id==='4') u.picks[code]=-1
    else {u.picks[code]=Number(id);studyLog('a.'+code)}
    render(window.scrollY)
    $('.explain[role="status"]').scrollIntoView({block:'nearest'})
  }
  return true
}
