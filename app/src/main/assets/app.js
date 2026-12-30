'use strict'
const $ = selector => document.querySelector(selector)
const main = $('#body')
const nav = $('#nav')
const topBar = $('#top')
const key = 'nexus.local.v1'
const byId = Object.fromEntries(questions.map(q => [q.id,q]))
const years = [...new Set(questions.map(q=>q.cycle))].sort((a,b)=>Number(b)-Number(a))
function paperName(year) {
  if(year==='24')return 'Cancelled set · Practice only'
  if(['12','14','16','19','23','26','32','39','42','48','49','51'].includes(year))return 'Special MCQ'
  return 'Prelims'
}
const languageDigits = value => String(value).replace(/[০-৯]/g,char => String(char.charCodeAt(0)-2534))
const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const subjectIcons = {bd:'flag',bn:'pen-tool',en:'languages',sci:'atom',math:'calculator',mind:'brain',geo:'leaf',eth:'scale',world:'globe',ict:'laptop',written:'book-open',viva:'mic'}
const tabs = {home:['house','Home'], library:['book-open','Learn'], years:['files','Papers'], stats:['chart-no-axes-column','Progress']}
let state = {attempts:{},saved:[],notes:{},done:[],history:{},last:'math',session:null}
let storageError = false
try {
  const saved = localStorage.getItem(key)
  if(saved) Object.assign(state, JSON.parse(saved))
} catch {storageError = true}
const write = () => {
  try {localStorage.setItem(key,JSON.stringify(state))}
  catch {storageError=true}
  $('#notice').hidden = !storageError
}
let page = 'home'
let stack = []
let filter = 'all'
let query = ''
let chosenDay = 0
const icon = name => icons[name]
const right = icon('chevron-right')
const circle = (action,name,label) => `<button class="circle" data-action="${action}" aria-label="${label}">${icon(name)}</button>`
const action = (target,title) => `<button class="primary" data-action="${target}">${title}${icon('arrow-up-right')}</button>`
const row = (target,name,title,caption='') => `<button class="row" data-action="${target}"><span class="symbol">${icon(name)}</span><span class="grow"><b>${title}</b><small>${caption}</small></span>${right}</button>`
const tile = (target,name,title,caption) => `<button class="tile" data-action="${target}"><div class="between">${icon(name)}<span class="arrow">${icon('arrow-up-right')}</span></div><div><b>${title}</b><small>${caption}</small></div></button>`
const group = subject => questions.filter(q=>q.subject===subject)
const notes = subject => lessons.filter(l=>l.subject===subject)
const yearPack = year => questions.filter(q=>q.cycle===year)
const wrong = () => questions.filter(q=>state.attempts[q.id]?.ok===false)
const savedPack = () => questions.filter(q=>state.saved.includes(q.id))
const attempts = () => questions.filter(q=>state.attempts[q.id])
const completed = list => list.filter(q=>state.attempts[q.id]).length
const pct = (n,total) => total ? Math.round(100*n/total) : 0
const bar = (n,total)=>`<progress max="${total||1}" value="${n}" aria-label="${n} of ${total}"></progress>`
const searchBox = label => `<label class="search">${icon('search')}<input id="search" type="search" aria-label="${label}" placeholder="${label}" value="${escapeText(query)}"></label>`
const optionRow = q => row('one:'+q.id, state.saved.includes(q.id)?'bookmark-check':'files',q.prompt,'BCS '+q.cycle+' · '+ subjects[q.subject])
const notice = '<aside id="notice" hidden>এই ডিভাইসে তথ্য সংরক্ষণ করা যায়নি।</aside>'
function header(title,root=false) {
  topBar.innerHTML = (root ? circle('about','graduation-cap','About this pack') : circle('back','arrow-left','Back')) +
    '<strong>'+title+'</strong><div class="line">'+circle('saved','bookmark','Saved questions')+circle('week','calendar-days','Study schedule')+'</div>'
}
function home(){
  const subject = state.last
  const list = group(subject)
  const session = state.session
  const done = completed(list)
  return `<div class="sub">Welcome back · বিসিএস প্রস্তুতি</div>
    <h1>Study for BCS<br><b>at your own pace.</b></h1>
    ${todayWidget()}
    ${searchBox('বিষয়, প্রশ্ন বা BCS নম্বর খুঁজুন')}
    <div id="matches"></div><div id="overview">
    <h2>${session?'Continue practice':'Start practicing'}</h2>
    <button class="hero" data-action="${session?'quiz':'start:subject:'+subject}">
      <div class="art"><i></i></div>
      <b>${session?session.title:subjects[subject]}</b>
      <small>${session?Object.keys(session.picks).length+' / '+session.ids.length+' answered':done+' / '+list.length+' attempted'}</small>
      ${session?bar(Object.keys(session.picks).length,session.ids.length):bar(done,list.length)}
      <span class="circle">${icon('play')}</span>
    </button>
    <h2>Study library</h2><div class="grid">
    ${tile('library','book-open','Study materials',lessons.length+' lessons')}
    ${tile('years','files',pastBank.records.length?'Past questions':'Year practice',pastBank.records.length?pastBank.records.length+' transcriptions':questions.length+' practice items')}
    ${tile('wrong','refresh-cw','Review mistakes',wrong().length+' to revisit')}
    ${tile('plan','target','Preparation target',state.prep?state.prep.days+' days':'Set a duration')}</div>
    ${papers.length?row('catalog','files','Past papers by subject',papers.length+' items across 10 subjects'):''}
    <h2>Quick practice</h2>
    ${row('plan','target','My preparation plan','Daily goal · streak · duration')}
    ${row('badges','award','Completion badges','বিষয় ও বছরভিত্তিক অগ্রগতি')}
    ${row('start:mixed','target','Mixed quiz','10 questions · Offline')}
    ${row('stage:written','pen-tool','লিখিত প্রস্তুতি','Translation and analysis')}
    ${row('stage:viva','mic','মৌখিক অনুশীলন','Speak and self-review')}
    ${row('about','library','Sources & coverage','Answer review status and pack information')}</div>`
}
function library(){
  const stages={all:'All',pre:'Prelims',written:'Written',viva:'Viva'}
  const tiles = Object.keys(subjects).filter(s=>filter==='all'||(filter==='pre'?!['written','viva'].includes(s):s===filter))
     .map(s=>tile('stage:'+s,subjectIcons[s],subjects[s],notes(s).length+' lessons · '+group(s).length+' MCQs')).join('')
  return `<h1>Study materials<br><b>পাঠ্যসামগ্রী</b></h1>${searchBox('Search chapters and questions')}
    <div id="matches"></div><div id="overview"><div class="pills">${Object.entries(stages).map(([id,name])=>`<button aria-pressed="${id===filter}" data-action="filter:${id}">${name}</button>`).join('')}</div>
    <div class="grid">${tiles}</div></div>`
}
function adapted(){
  return `<h1>Practice by exam<br><b>বিসিএস অনুশীলন</b></h1>
    ${searchBox('Exam number · ৪৬ / 46')}
    <div id="matches"></div><div id="overview"><p class="sub">${questions.length} adapted MCQs · ${years.length} cycles · Partial coverage. Answers are editorial solutions. Source numbers follow each reference list.</p>
    ${years.map(y=>row('year:'+y,'files',y+' BCS · '+paperName(y),completed(yearPack(y))+' / '+yearPack(y).length+' attempted')).join('')}
    ${row('about','library','Coverage & sources','Pending cycles and review policy')}</div>`
}
function find(){
  if(page==='years' && $('#packSearch')){filterPapers();return}
  const normalized=languageDigits(query).toLowerCase().trim().normalize('NFC')
  $('#overview').hidden=!!normalized
  const matches=$('#matches')
  if(!normalized){matches.innerHTML='';return}
  const has = value => languageDigits(value).toLowerCase().normalize('NFC').includes(normalized)
  const cycle = normalized.replace(/^(bcs|বিসিএস)\s*/,'').replace(/(তম|th|st|nd|rd)?\s*(বিসিএস|bcs)?$/,'').trim()
  if(/^\d+$/.test(cycle) && Number(cycle)>=1 && Number(cycle)<=51){
    if(pastBank.records.length && Number(cycle)>=10 && Number(cycle)<=50){matches.innerHTML=archiveRow('y'+cycle);return}
    matches.innerHTML = years.includes(cycle)?row('year:'+cycle,'files','BCS '+cycle,yearPack(cycle).length+' items'): '<p>এই পরীক্ষার প্রশ্ন এখনো সংগ্রহাধীন।</p>'
    return
  }
  const found = lessons.filter(l=>has([l.title,l.example,l.tip,l.concept,subjects[l.subject]].join(' ')))
  const qs = questions.filter(q=>has([q.prompt,q.why,q.answer,subjects[q.subject],q.id].join(' ')))
  matches.innerHTML = (page==='years'?'':found.map(l=>row('lesson:'+l.id,'book-open',l.title,subjects[l.subject])).join(''))+qs.map(optionRow).join('')||'<p>কিছু পাওয়া যায়নি। অন্য শব্দ লিখুন।</p>'
}
function stage(subject){
  const qs = group(subject)
  return `<h1>${subjects[subject]}</h1>
    ${qs.length?action('start:subject:'+subject,'Practice · '+qs.length+' MCQs'):''}
    <h2>Lessons</h2>${notes(subject).map(l=>row('lesson:'+l.id,state.done.includes(l.id)?'circle-check':'book-open',l.title,state.done.includes(l.id)?'Completed':'পাঠ ও উদাহরণ')).join('')}
    ${indexes['s'+subject]?.length?archiveRow('s'+subject):''}
    ${qs.length?'<h2>Adapted practice</h2>'+qs.map(optionRow).join(''):''}`
}
function note(id){
  const l=lessons.find(x=>x.id===id)
  const related=byId[l.link]
  return `<div class="eyebrow">${subjects[l.subject]}</div><h1>${l.title}</h1>
    <div class="paper"><h3>মূল ধারণা</h3><p>${l.concept}</p>
    <aside class="explain"><b>উদাহরণ</b><p>${l.example}</p></aside>
    <h2>মনে রাখুন</h2><p>${l.tip}</p>
    ${l.id==='note55'?'<code>https://bdlaws.minlaw.gov.bd/act-367/section-24555.html</code>':''}
    ${l.id==='note79'?'<code>https://legal.un.org/repertory/art18.shtml</code>':''}</div>
    <label for="draft">আমার নোট</label><textarea id="draft" placeholder="এখানে লিখুন…">${escapeText(state.notes[id]||'')}</textarea>
    <small>Saved on this device</small>
    ${action('done:'+id,state.done.includes(id)?'Mark as unread':'Complete lesson')}
    ${related?'<h2>Related question</h2>'+optionRow(related):''}`
}
function list(title,qs,type){
  return `<h1>${title}</h1>${qs.length?action('start:'+type,'Practice · '+qs.length+' MCQs'):'<p class="paper">'+(type==='saved'?'প্রশ্নের পাশে বুকমার্ক চাপলে এখানে পাবেন।':'ভুল উত্তর দিলে সেই প্রশ্ন এখানে আসবে।')+'</p>'}
    ${type.startsWith('year:')?'<p class="sub">'+paperName(type.split(':')[1])+' · Adapted practice · Partial paper</p>':''}
    ${qs.map(optionRow).join('')}`
}
function dayKey(date){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
}
function dayAt(offset){
  const date=new Date()
  date.setDate(date.getDate()+offset)
  return date
}
function week(){
  const plan=[...lessons.filter(l=>!state.done.includes(l.id)),...lessons.filter(l=>state.done.includes(l.id))]
  const l=plan[chosenDay]
  const day=dayAt(chosenDay)
  return `<h1>My schedule</h1>${todayWidget()}<div class="paper"><b>${day.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b>
    <div class="week">${Array.from({length:7},(_,i)=>{
      const d=dayAt(i)
      return `<button class="${activities(d)?'studied':''}" aria-pressed="${chosenDay===i}" data-action="day:${i}">${d.toLocaleDateString('en-US',{weekday:'short'})}<b>${d.getDate()}</b></button>`
    }).join('')}</div></div>
    <h2>${day.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})}</h2>
    ${row('lesson:'+l.id,'book-open',l.title,'Suggested reading')}
    ${l.link?row('one:'+l.link,'target',subjects[l.subject],'Related MCQ'):''}
    ${wrong().length?row('wrong','refresh-cw','Review mistakes',wrong().length+' items'):''}
    <small>Upcoming lessons move up as you finish reading.</small>`
}
function stats(){
  const count=attempts().length
  const meter=progressModel()
  const p=pct(meter.count,meter.all)
  const days=Array.from({length:7},(_,i)=>dayAt(i-6))
  const values=days.map(activities)
  const max=Math.max(1,...values)
  return `<h1>Learning progress</h1>${todayWidget()}${row('badges','award','Completion badges',progressModel().finished.length+' archive sets completed')}
    <div class="dial" style="--done:${p}%"><div><b>${p}%</b><small>${meter.count} / ${meter.all} studied</small></div></div>
    <div class="grid">${tile('wrong','refresh-cw','Review mistakes',wrong().length+' incorrect')}${tile('saved','bookmark','Saved',state.saved.length+' questions')}</div>
    <h2>Activity · last 7 days</h2>
    <div class="paper"><small>Daily study items · archive, lessons and practice</small><div class="chart">${days.map((d,i)=>`<div>${values[i]}<i style="height:${Math.round(values[i]/max*62)+2}px"></i>${d.getDate()}</div>`).join('')}</div></div>
    ${papers.length?archiveProgress():''}
    <h2>Practice answers · Adapted</h2><p>${count-wrong().length} correct · ${wrong().length} missed</p>
    ${Object.keys(subjects).map(id=>{
      const qs=group(id)
      return qs.length?`<button class="bar" style="width:100%" data-action="stage:${id}"><span class="grow">${subjects[id]}</span>${bar(completed(qs),qs.length)} ${completed(qs)}/${qs.length}</button>`:''
    }).join('')}
    ${row('library','book-open','Lessons completed',state.done.length+' of '+lessons.length)}
    ${row('about','library','Source details','Offline edition')}`
}
function about(){
  let names = Object.keys(sources).filter(k=>isNaN(Number(k)))
  return `<h1>About this edition</h1><div class="paper"><b>BCS Nexus · 0.2.0</b>
  <p>${lessons.length} study notes and ${questions.length} adapted practice questions. Adapted coverage of BCS ${years.at(-1)}–${years[0]}. Earlier records, other sittings, written papers and technical subjects still require collection and review.</p>
  <p>প্রশ্ন ও বিকল্পগুলো অনুশীলনের জন্য পুনর্লিখিত। সমাধানগুলো সম্পাদকীয়। সরকারি উত্তরপত্র দিয়ে যাচাই বাকি। উৎস নম্বর সংশ্লিষ্ট তালিকার ক্রম নির্দেশ করে।</p>
  <p>Each item shows its reference and reasoning offline. Where available, a factual source is also included. URLs are selectable text. The app has no internet permission.</p>
  <p>${testedIds.size} answers have regression checks using calculations or expected values. These checks catch data changes. The original paper wording, official keys and editorial solutions still need independent review.</p>
  <p>Answers, study notes and bookmarks are saved here on your device. Uninstalling clears them.</p></div>
  ${row('credits','files','Offline archive',pastBank.records.length+' transcriptions · Research credits')}<h2>Adaptation references</h2>${years.map(y=>sourceDetails('BCS '+y+' · '+yearPack(y).length+' items',sources[y])).join('')}
  <h2>Further references</h2>${names.map(k=>sourceDetails(k,sources[k])).join('')}`
}
function sourceDetails(title,url){
  const readable = decodeURI(url)
  return `<details><summary>${title} · ${new URL(url).hostname}</summary><code>${escapeText(readable)}</code></details>`
}
function shuffle(list){
  const copy=list.slice()
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
function start(type,id){
  if(state.session && Object.keys(state.session.picks).length < state.session.ids.length){
    stack.push({page,query,scroll:window.scrollY})
    page='resume'
    pending=[type,id]
    render()
    return
  }
  createSession(type,id)
}
let pending
function resume(){
  return '<h1>Continue your quiz?</h1><div class="paper">'+state.session.title+
    '<p>Starting another set closes this quiz. Saved answers stay in Progress.</p></div>'+
    action('continue','Resume current quiz')+action('replace','Start selected set')
}
function createSession(type,id){
  stack=stack.filter(entry=>!['quiz','score','resume'].includes(entry.page))
  const sets = {
    mixed:()=>['Mixed practice',shuffle(questions).slice(0,10)],
    subject:()=>[subjects[id],group(id)],
    year:()=>['BCS '+id,yearPack(id)],
    saved:()=>['Saved',savedPack()],
    wrong:()=>['Review mistakes',wrong()],
    one:()=>['BCS '+byId[id].cycle,[byId[id]]]
  }
  const [title,pack]=sets[type]()
  if(!pack.length)return
  if(type==='subject')state.last=id
  const ids=pack.map(q=>q.id)
  const orders=Object.fromEntries(ids.map(k=>[k,shuffle([0,1,2,3])]))
  state.session={title,ids,picks:{},orders,index:0}
  go('quiz')
}
function quiz(){
  const {ids,index,orders,picks}=state.session
  const q=byId[ids[index]]
  const saved=state.saved.includes(q.id)
  const selected=picks[q.id]
  const answered=selected!==undefined
  const result=selected===0
  const controls=orders[q.id].map((index,i)=>{
    const css=answered ? index===0?'right':selected===index?'wrong':'':''
    return `<button class="option ${css}" data-action="pick:${index}" ${answered?'disabled':''}><span>${'ABCD'[i]}</span><b class="grow">${q.choices[index]}</b>${css?icon(css==='right'?'circle-check':'circle-x'):''}</button>`
  }).join('')
  return `<div class="between"><span class="tag">BCS ${q.cycle} · ${subjects[q.subject]}</span><button class="circle" data-action="save" aria-label="Bookmark" aria-pressed="${saved}">${icon(saved?'bookmark-check':'bookmark')}</button></div>
    ${q.cycle==='24'?'<p class="sub">Cancelled set · Practice only</p>':''}
    <div class="sub">Adapted · Source item ${q.position} · ${index+1} of ${ids.length}</div>
    ${bar(Object.keys(picks).length,ids.length)}
    <h2>${q.prompt}</h2>${controls}
    ${answered?`<div class="explain" role="status"><b class="${result?'good':'bad'}">${result?'সঠিক উত্তর':'সঠিক উত্তর দেখুন'} · ${q.answer}</b><p>${q.why}</p>
    <small>${testedIds.has(q.id)?'Calculation or expected value checked':q.ref?'Reference included':'Worked solution'} · Editorial answer</small></div>
    ${action('next',index===ids.length-1?'View results':'Next question')}` : ''}
    ${sourceDetails('Question source #'+q.position,sources[q.cycle])}
    ${q.ref?sourceDetails('Answer reference',sources[q.ref]):''}
    <p class="sub">Adapted wording and options · Official key pending</p>
    ${row('stage:'+q.subject,'book-open','Study this subject',subjects[q.subject])}`
}
function score(){
  const {ids,picks}=state.session
  const missed=ids.filter(k=>picks[k]!==0)
  return `<h1>Practice results</h1><div class="paper"><h1><b>${ids.length-missed.length} / ${ids.length}</b> correct</h1>
  <p>${missed.length} incorrect · ${ids.length} answered</p>
  <small>Practice accuracy · no exam penalty applied</small>
  ${action('finish','Finish & return home')}</div>
  ${missed.length?'<h2>Review these answers</h2>'+missed.map(id=>`<div class="paper"><small>BCS ${byId[id].cycle}</small><p>${byId[id].prompt}</p><b>${byId[id].answer}</b><p>${byId[id].why}</p></div>`).join(''):''}`
}
function render(restore=0){
  const [name,id]=page.split(':')
  const root = Object.hasOwn(tabs,name)
  document.body.dataset.tab=name
  header(root?name==='home'?'BCS Nexus':tabs[name][1]:'BCS Nexus',root)
  const screens = {home,plan:goalsPage,badges:awardsPage,library,years:archiveIndex,adapted,catalog:archiveCatalog,paper:examPage,item:examItem,credits:creditPage,stage,lesson:note,week,stats,about,quiz,score,resume,
    saved:()=>list('Saved questions',savedPack(),'saved'),
    wrong:()=>list('Review mistakes',wrong(),'wrong'),
    year:y=>list(y+' BCS',yearPack(y),'year:'+y)}
  main.innerHTML=notice+screens[name](id)
  if(name==='plan')previewTarget(Number($('#spanDays').value))
  nav.hidden=['quiz','score'].includes(name)
  nav.innerHTML=Object.entries(tabs).map(([id,[symbol,label]])=>
    `<button data-action="${id}" aria-current="${page===id?'page':'false'}">${icon(symbol)}${label}</button>`).join('')
  if($('#search')) find()
  if($('#packSearch')) filterPapers()
  write()
  window.scrollTo(0,restore)
}
function go(target){
  if(target===page)return
  if(Object.hasOwn(tabs,target)){
    stack=[]
    filter='all'
  } else stack.push({page,query,scroll:window.scrollY})
  query=''
  page=target
  render()
}
window.nexusBack = () => {
  if(query){query='';render();return true}
  if(stack.length){
    const last=stack.pop()
    page=last.page
    query=last.query
    render(last.scroll)
    return true
  }
  if(page==='home')return false
  go('home')
  return true
}
document.addEventListener('input',event=>{
  if(event.target.id==='packSearch'){query=event.target.value;filterPapers();return}
  if(event.target.id==='search'){
    query=event.target.value
    find()
  } else if(event.target.id==='draft'){
    state.notes[page.split(':')[1]]=event.target.value
    write()
  }
})
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]')
  if(!button)return
  const target=button.dataset.action
  const [op,id,extra]=target.split(':')
  const session=state.session
  if(op==='expand'){button.classList.toggle('zoom');return}
  if(paperAction(op,id,extra))return
  switch(op){
    case 'back': window.nexusBack();return
    case 'filter': filter=id; render(window.scrollY);return
    case 'day': chosenDay=Number(id);render(window.scrollY);return
    case 'duration': previewTarget(Number(id));return
    case 'todayUnit': if(progressModel().next)launchStudy(progressModel().next);return
    case 'done':
      const previouslyDone=state.done.includes(id)
      state.done=previouslyDone?state.done.filter(x=>x!==id):[...state.done,id]
      if(!previouslyDone)studyLog('l.'+id)
      render(window.scrollY)
      return
    case 'continue': page='quiz';render();return
    case 'replace':
      window.nexusBack()
      createSession(...pending)
      return
    case 'start': start(id,extra);return
    case 'one': start('one',id);return
    case 'save': {
      const item=session.ids[session.index]
      state.saved=state.saved.includes(item)?state.saved.filter(x=>x!==item):[...state.saved,item]
      render(window.scrollY)
      return
    }
    case 'pick': {
      const item=session.ids[session.index]
      if(Object.hasOwn(session.picks,item))return
      session.picks[item]=Number(id)
      state.attempts[item]={ok:id==='0'}
      studyLog('p.'+item)
      const day=dayKey(new Date())
      state.history[day]=(state.history[day]||0)+1
      render(window.scrollY)
      $('.explain').scrollIntoView({block:'nearest'})
      return
    }
    case 'next':
      if(session.index===session.ids.length-1){page='score'}
      else session.index++
      render()
      return
    case 'finish':
      state.session=null
      go('home')
      return
    default: go(target)
  }
})
render()
