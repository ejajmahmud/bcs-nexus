// Cycle and subject are display metadata, never a shared question ID.
// Each sitting has its own numbering and every page keeps its original source.
const examSources=new Map(sittings.exams.map(e=>[e.id,e]))
const paperKinds={special:'বিশেষ',written:'আবশ্যিক লিখিত',technical:'পদসংশ্লিষ্ট'}
const cycleNames=[...new Set(sittings.exams.map(e=>e.cycle))].sort((a,b)=>b-a)
const bnCount=value=>Number(value).toLocaleString('bn-BD')
function paperEntry(){
  return row('special51','files','৫১তম বিশেষ · মেডিকেল সায়েন্স','সেট ৩ · ২০০ প্রশ্ন ও বাংলা আলোচনা')+
    row('shelf','library','লিখিত ও পদসংশ্লিষ্ট প্রশ্নপত্র','মোট '+bnCount(sittings.exams.length)+' নথি · '+bnCount(sittings.pagesTotal)+' পৃষ্ঠা')+
    row('worked','book-open','লিখিত সমাধান',bnCount(sittings.written.length)+'টি বাংলা সমাধান ও উত্তররূপরেখা')
}
function sourceBlock(label,url){
  if(!/^https:\/\//.test(url))return ''
  return '<p class="evidence"><b>'+escapeText(label)+'</b><code>'+escapeText(decodeURI(url))+'</code></p>'
}
function installOptions(){
  if(typeof personalPack==='undefined'&&!papers.length)return '<p>মূল পৃষ্ঠার জন্য পূর্ণ অফলাইন প্যাক প্রয়োজন।</p>'
  if(typeof personalPack==='undefined')return '<p class="scanInfo">এই সংস্করণে সংগৃহীত প্রশ্নপত্রের পৃষ্ঠাগুলো ডিভাইসে রাখা আছে।</p>'
  if(ownPaperFiles)return '<p class="scanInfo">প্যাকটি সংরক্ষিত আছে। প্রশ্নপত্র ও চিত্র এখন অফলাইনে পড়তে পারবেন।</p>'
  return `<section class="installBox"><strong>অফলাইনে মূল পাতাগুলো পড়ুন</strong>
    <p>নিজের BCS-Nexus.bcspack ফাইল বাছুন। নথি, ৫,৩৫০টি প্রতিলিপি ও ৭৯৯টি চিত্র এই ব্রাউজারে থাকবে। কোনো ফাইল আপলোড হয় না।</p>
    <label>Install study pack<input type="file" id="localStudyFile" accept=".bcspack"></label>
    <p role="status" id="installStatus"></p></section>`
}
function examCount(type){return sittings.exams.filter(e=>e.type===type).length}
function shelf(section){
  const [type='all',cycle='all']=(section||'all').split('~')
  const kindList={all:'All',...paperKinds}
  const available=sittings.exams.filter(e=>type==='all'||e.type===type)
  const filtered=available.filter(e=>cycle==='all'||e.cycle===Number(cycle))
  const current=Object.keys(kindList).map(t=>`<button aria-pressed="${type===t}" data-action="pickkind:${t}">${kindList[t]}</button>`).join('')
  return `<div class="testCover archiveCover"><span class="scene planet"></span><div><h1>Exam archive</h1><small>${sittings.exams.length} papers · ${sittings.pagesTotal} pages</small></div></div>
    <p>${examCount('written')} written · ${examCount('technical')} post-related · ${examCount('special')} special. Copies from study publishers. Set and page coverage varies.</p>
    ${row('special51','target','৫১তম বিশেষ • সেট ৩','২০০ প্রশ্ন · সাধারণ ও মেডিকেল অংশ')}
    ${row('worked','book-open','লিখিত উত্তররূপরেখা',sittings.written.length+' worked parts')}
    <div class="pills shelfTabs">${current}</div>
    <div class="filterYear"><label for="examCycle">BCS cycle</label><select id="examCycle" data-kind="${type}">
      <option value="all">All years</option>
      ${cycleNames.filter(y=>available.some(e=>e.cycle===y)).map(y=>'<option value="'+y+'" '+(String(y)===cycle?'selected':'')+'>'+y+' BCS</option>').join('')}</select>
      <b>${filtered.length} papers</b></div>
    ${installOptions()}
    ${cycleNames.map(y=>{
      const list=filtered.filter(e=>e.cycle===y)
      return !list.length?'':'<h2>BCS '+y+'</h2>'+list.map(e=>{
        const solutions=sittings.written.filter(r=>r[0]===e.id).length
        return row('sheet:'+e.id,'files',e.subject,paperKinds[e.type]+' · '+e.pages.length+' pages'+(solutions?' · '+solutions+' worked parts':''))
      }).join('')
    }).join('')}`
}
function sheet(route){
  const [id,n]=route.split('~')
  const e=examSources.get(id)
  if(!e)return shelf()
  const num=Math.max(1,Math.min(e.pages.length,Number(n)||1))
  const p=e.pages[num-1]
  const papersInPack=typeof personalPack==='undefined'?papers.length>0:ownPaperFiles
  const solutions=sittings.written.filter(r=>r[0]===id)
  const stepper=`<div class="pager">${num>1?command('turnsheet:'+(num-1),'← আগের পাতা'):''}
    <strong>${num} / ${e.pages.length}</strong>
    ${num<e.pages.length?command('turnsheet:'+(num+1),'পরের পাতা →'):''}</div>`
  return `<small>BCS ${e.cycle} · ${paperKinds[e.type]}</small><h1>${e.subject}</h1>
    ${id===sittings.exams[0].id?row('special51','target','প্রশ্ন ধরে অনুশীলন','সেট ৩ · ২০০ প্রশ্ন'):''}
    ${solutions.length?row('worked:'+id,'book-open','সমাধান ও উত্তরের ধাপ',solutions.length+' parts'):''}
    ${papersInPack?stepper+'<button class="plate fullSheet" aria-label="Zoom original page" data-action="expand"><img src="facsimiles/'+p.name+'" alt="BCS '+e.cycle+' · '+e.subject+' · '+num+'"></button>'+stepper:installOptions()}
    <details ${papersInPack?'':'open'}><summary>সূত্র · ${escapeText(e.source)}</summary>
    <p>সংগ্রাহকের নথি। হুবহু সরকারি মূল কপির নিশ্চয়তা নেই। ছবির হাতে লেখা টিককে চূড়ান্ত উত্তর ধরা হয়নি।</p>
    <a href="${escapeText(e.url)}" target="_blank" rel="noopener noreferrer">Source PDF ↗</a>
    <p>SHA-256 · PDF</p><code>${e.digest}</code></details>`
}
function worked(id){
  const set=sittings.written.filter(rec=>!id||rec[0]===id)
  return `<h1>লিখিত সমাধান</h1><p>${bnCount(set.length)}টি স্বতন্ত্র সমাধান ও উত্তররূপরেখা। নম্বরগুলো সংগ্রহের ছাপা প্রশ্ন অনুযায়ী। এগুলো পিএসসির নমুনা উত্তর নয়।</p>
   ${id?row('sheet:'+id,'files','প্রশ্নপত্র খুলুন',examSources.get(id).subject):''}
   ${sittings.exams.map(e=>{
     const rows=set.filter(r=>r[0]===e.id)
     return rows.length?`<h2>BCS ${e.cycle} · ${e.subject}</h2>
       ${id?'':row('sheet:'+e.id,'files','প্রশ্নের কপি',e.source)}
       ${rows.map(([,heading,answer,why])=>'<details class="solution"><summary>'+escapeText(heading)+'</summary><b>'+escapeText(answer)+'</b><p>'+escapeText(why)+'</p></details>').join('')}`:''
   }).join('')}`
}
function guideState(){
  return state.special51 ||= {responses:{},stars:[],last:1}
}
function special51(section='all'){
  const u=guideState()
  const tally=Object.keys(u.responses).length
  const sets={all:'সব প্রশ্ন',general:'সাধারণ',medical:'মেডিকেল',hold:'যাচাই বাকি',saved:'সংরক্ষিত',mistakes:'ভুলের খাতা'}
  const pool=sittings.guide.filter(q=>section==='all'||q.field===section||section==='hold'&&q.key<0||
    section==='saved'&&u.stars.includes(q.no)||section==='mistakes'&&q.key>=0&&Object.hasOwn(u.responses,q.no)&&u.responses[q.no]!==q.key)
  const attempted=sittings.guide.filter(q=>q.key>=0&&Object.hasOwn(u.responses,q.no))
  const correct=attempted.filter(q=>u.responses[q.no]===q.key).length
  return `<h1>৫১তম বিশেষ বিসিএস</h1>
    <div class="testCover reading"><span class="scene pencil" aria-hidden="true"></span><div>
      <b>সেট ৩ · যমুনা</b><br>১১ ডিসেম্বর ২০২৬ · ২ ঘণ্টা<br>২০০ MCQ · মেডিকেল সায়েন্স</div></div>
    <section class="paper"><b>${bnCount(tally)} / ২০০ উত্তর দিয়েছেন</b>${bar(tally,200)}
      <p>অনুশীলন স্কোর · ${bnCount(correct)} / ${bnCount(attempted.length)}</p>
      <small>দুই তালিকায় মিল ১৮৯টি। অমিল ২টি, ফাঁক ৩টি, পাঠভেদ ৬টি। আলাদা পর্যালোচনার পর ${bnCount(200-sittings.reviewed)}টি প্রশ্ন স্কোরের বাইরে। সরকারি চূড়ান্ত উত্তরসূচি পাওয়া যায়নি।</small>
      ${action('q51:'+u.last,(tally?'চালিয়ে যান':'শুরু করুন')+' · '+bnCount(u.last))}</section>
    ${row('sheet:'+sittings.exams[0].id,'files','স্ক্যান ও উৎস','Medical Science · ৮ পৃষ্ঠা')}
    ${row('comparison51','library','যাচাই পদ্ধতি ও উৎস','উত্তরসূচি, সিলেবাস, পাঠভেদ ও নির্ভরযোগ্যতা')}
    <p class="sub">প্রকাশকের সেট থেকে নম্বর মিলিয়ে তৈরি পাঠ। প্রশ্ন ও বিকল্পে বানান, সূত্র বা ক্রমের পার্থক্য থাকতে পারে। ডেন্টাল সায়েন্সের পৃথক বিশেষায়িত অংশ অনুপস্থিত।</p>
    <div class="pills shelfTabs">${Object.entries(sets).map(([id,title])=>'<button data-action="show51:'+id+'" aria-pressed="'+(id===section)+'">'+title+'</button>').join('')}</div>
    <h2>${sets[section]} · ${bnCount(pool.length)}</h2>
    ${pool.map(q=>row('q51:'+q.no,u.stars.includes(q.no)?'bookmark':Object.hasOwn(u.responses,q.no)?'circle-check':'files',bnCount(q.no)+'. '+escapeText(q.topic),'পৃষ্ঠা '+bnCount(q.pg)+' · '+(q.key<0?'যাচাই বাকি':q.field==='medical'?'মেডিকেল':'সাধারণ'))).join('')}`
}
function comparison51(){
  const m=sittings
  const captions={official:'BPSC · সিলেবাস',notice:'BPSC · পরীক্ষার বিজ্ঞপ্তি',scan:'EducationBD · সেটের কপি',original:'PDF · যমুনা',qa:'Question Archive · সূচি A',wizard:'MCQ Wizard · সূচি B'}
  return `<h1>উত্তর পর্যালোচনা</h1><section class="paper">
    <p>প্রশ্ন নম্বর একেক সেটে আলাদা। যমুনা সেটের ক্রম ধরে দুটি বেসরকারি উত্তরসূচির প্রশ্ন ও বিকল্প পাঠের মিল পরীক্ষা করেছি। একই বিষয়ের ভিন্ন বিকল্পক্রমে শুধু অক্ষর মেলানো হয়নি।</p>
    <p>২০০টির মধ্যে ১৮৯টিতে দুই তালিকার উত্তর একই। দুটিতে অমিল, তিনটিতে একটি উৎসের উত্তর অনুপস্থিত, ছয়টিতে পাঠের পার্থক্য আছে। এই মিল সরকারি অনুমোদনের প্রমাণ নয়।</p>
    <p>অঙ্কের ${bnCount(m.mathCount)}টি সমাধানে হিসাব দেখানো আছে। ${bnCount(m.reviewed)}টি সম্পাদকীয় উত্তর স্কোরে ধরা হয়। চিকিৎসার প্রশ্ন কেবল পরীক্ষার ধারণা বোঝার জন্য।</p>
    ${row('special51:hold','files','উত্তর স্থগিত',bnCount(m.guide.filter(q=>q.key<0).length)+'টি')}</section>
    ${Object.entries(m.sources).map(([k,v])=>sourceBlock(captions[k]||k,v)).join('')}`
}
function q51(id){
  const u=guideState()
  const q=sittings.guide[Number(id)-1]
  if(!q)return special51()
  u.last=q.no
  const selected=u.responses[id]
  const open=Number.isInteger(selected)||u.reveal===q.no
  const grade=q.key>=0
  const status={agree:'দুই উৎসে মিল',conflict:'উত্তরে অমিল',manual:'পাঠভেদ',gap:'অসম্পূর্ণ সূচি'}
  const pins=u.stars.includes(q.no)
  const feedback=!grade?'স্কোরের বাইরে':selected===undefined?'ব্যাখ্যা':selected===q.key?'সঠিক':'ভুল'
  return `<div class="between"><b>BCS 51 · ${bnCount(q.no)} / ২০০</b><button class="circle" aria-label="Bookmark" aria-pressed="${pins}" data-action="keep51:${id}">${icon(pins?'bookmark-check':'bookmark')}</button></div>
    <small>যমুনা · পৃষ্ঠা ${bnCount(q.pg)} · ${status[q.status]||'পাঠ মিলছে না'} · ${grade?'সম্পাদকীয় কী':'পর্যালোচনা বাকি'}</small>
    <h2 class="original">${escapeText(q.prompt)}</h2>
    ${q.options.map((value,i)=>`<button class="option ${open&&grade&&i===q.key?'right':selected===i?grade?'wrong':'picked':''}" data-action="select51:${id}:${i}" ${open?'disabled':''}><span>${bnLetters[i]}</span><b class="grow original">${escapeText(value)}</b></button>`).join('')}
    ${open?`<section class="explain" role="status"><b>${feedback} · ${escapeText(q.answer)}</b>
        <p>${escapeText(q.note)}</p>
        <small>${q.method==='calc'?'হিসাব মিলিয়ে দেখা হয়েছে':q.method==='hold'?'এই প্রশ্নে কোনো নম্বর যোগ বা বিয়োগ হয়নি।':'সম্পাদকীয় ব্যাখ্যা · সরকারি কী বাকি'}</small>
        ${q.ref?sourceBlock('পাঠসূত্র',q.ref):''}</section>
        ${command('retry51:'+id,'আবার চেষ্টা')}`:command('reveal51:'+id,'উত্তর না দিয়ে ব্যাখ্যা পড়ুন')}
    <div class="pager">${q.no>1?command('step51:'+(q.no-1),'← আগের প্রশ্ন'):''}
    ${q.no<200?command('step51:'+(q.no+1),'পরের প্রশ্ন →'):command('special51','ফল দেখুন')}</div>
    <details><summary>উৎস ও প্রশ্নের ক্রম</summary>
    <p>পরীক্ষা · যমুনা সেট ৩। উৎস A: ${q.a} · উৎস B: ${q.b}। মুদ্রিত দাগকে উত্তর বলে ধরা হয়নি।</p>
    ${row('sheet:'+sittings.exams[0].id+'~'+q.pg,'files','স্ক্যানের পাতা','পৃষ্ঠা '+q.pg)}
    ${row('comparison51','library','উত্তর যাচাইয়ের পদ্ধতি','BPSC · দুই বেসরকারি সূচি')}</details>`
}
function sittingAction(op,id,extra){
  if(op==='pickkind'){page='shelf:'+id;render();return true}
  if(op==='turnsheet'){page='sheet:'+page.split(':')[1].split('~')[0]+'~'+id;render();return true}
  if(op==='show51'){page='special51:'+id;render();return true}
  if(op==='step51'){page='q51:'+id;render();return true}
  if(!['select51','retry51','keep51','reveal51'].includes(op))return false
  const u=guideState(),n=Number(id)
  if(op==='keep51')u.stars=u.stars.includes(n)?u.stars.filter(x=>x!==n):[...u.stars,n]
  if(op==='retry51'){delete u.responses[n];u.reveal=null}
  if(op==='reveal51')u.reveal=n
  if(op==='select51'&&!Object.hasOwn(u.responses,id)&&u.reveal!==n){
    u.responses[n]=Number(extra)
    studyLog('exam51.'+n)
  }
  render(window.scrollY)
  if(op==='select51'||op==='reveal51')$('.explain[role=status]')?.scrollIntoView({block:'nearest'})
  return true
}
document.addEventListener('change',e=>{
  if(e.target.id==='examCycle'){
    page='shelf:'+e.target.dataset.kind+'~'+e.target.value
    render()
  }
})
