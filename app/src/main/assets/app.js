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
const tabs = {home:['house','Home'], library:['book-open','Learn'], years:['files','Papers'], stats:['chart-no-axes-column','Progress'], practice:['target','Practice']}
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
const subjectOrder = ['bn','en','math','bd','world','sci','ict','mind','eth','geo','written','viva']
const subjectLabels = Object.fromEntries(subjectOrder.map((s,i)=>[s,['Bangla','English','Math','Bangladesh','International','Science','ICT','Reasoning','Ethics','Geography','Written','Viva'][i]]))
const numberText = n => n.toLocaleString('en-US')
const sectionTitle = (title,target,label='View all') => `<div class="sectionTitle"><h2>${title}</h2><button data-action="${target}">${label} ${right}</button></div>`
function header(title,root=false) {
  const brand='<button class="brand" data-action="home"><span>'+icon('graduation-cap')+'</span>BCS <b>Nexus</b></button>'
  topBar.innerHTML = (root?brand:circle('back','arrow-left','Back')+'<strong>'+title+'</strong>') +
    '<div class="line">'+(root?'<button class="streak" data-action="plan" aria-label="Daily streak and plan">'+icon('flame')+currentStreak()+'<span> day streak</span></button>':'')+
    circle('bookmarks','bookmark','Saved resources')+circle('week','calendar-days','Study schedule')+'</div>'
}
function subjectButton(s){
  const total=(indexes['s'+s]?.length||0)+group(s).length
  return `<button data-action="stage:${s}" class="subjectButton tint-${s}">
    <span>${icon(subjectIcons[s])}</span><b>${s===subjectOrder[4]?'World':s===subjectOrder[3]?'BD Affairs':subjectLabels[s]}</b>
    <small>${total?numberText(total)+' MCQs':notes(s).length+' lessons'}</small></button>`
}
function practiceArt(target,art,title,caption){
  return `<button data-action="${target}" class="artRow"><span class="scene ${art}" aria-hidden="true"></span><span><b>${title}</b><small>${caption}</small></span>${right}</button>`
}

function goalPanel(){
  const p=progressModel()
  const active=state.prep && p.remaining>0
  const done=active?p.achieved:p.count
  const goal=active?p.quota:p.all
  const percent=goal?Math.min(100,Math.round(done*100/goal)):100
  return `<section class="sidePanel">
    ${sectionTitle(active?'Daily goal':'Study progress','plan',active?'Edit plan':'Set goal')}
    <button class="metric" data-action="stats">
      <span class="gauge" style="--turn:${percent}%"><b>${percent}<em>%</em></b></span>
      <span><strong>${numberText(done)} <small>/ ${numberText(goal)}</small></strong>
      <small>${active?'New items today':'Items studied'}</small>
      <span class="streak">${icon('flame')} ${currentStreak()} day streak</span></span>
    </button>
    <button class="strip" data-action="week" aria-label="See study week">
      ${Array.from({length:7},(_,i)=>{
        const date=dayAt(i-(new Date().getDay()+6)%7)
        return '<span class="'+(activities(date)?'studied ':'')+(dayKey(date)===dayKey(new Date())?'current':'')+'">'+date.toLocaleDateString('en-US',{weekday:'short'}).slice(0,2)+'<b>'+date.getDate()+'</b></span>'
      }).join('')}
    </button></section>`
}
function home(){
  const hour=new Date().getHours()
  const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening'
  const lesson=lessons.find(l=>!state.done.includes(l.id))||lessons[0]
  const revisits=Object.values(state.mockReview||{}).filter(ok=>!ok).length+wrong().length+(papers.length?collection('miss').length:0)
  return `<div class="welcome"><div><h1>${greeting} <span>👋</span></h1>
    <small>${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</small></div>
    ${searchBox('Search questions, lessons or years')}</div>
    <div id="matches"></div><div id="overview" class="desk">
    <div class="focusColumn">
      ${courseCover(focusDay())}
      <div class="yearLinks">${row("annual","book-open","Study plan","365 days")}${row("exams","clock","Exam hall",papers.length?"41 sets · 52 weekly":"Install pack")}</div>
      ${state.session?row('quiz','play','Resume quiz',escapeText(state.session.title||'Practice')):archiveState().pinned?row('item:'+archiveState().pinned,'bookmark','Resume past question',archiveState().pinned.split('~')[0]):''}
      ${sectionTitle('Subjects','library')}
      <div class="subjectRail">${subjectOrder.slice(0,6).map(subjectButton).join('')}</div>
      ${sectionTitle('Practice studio','practice','Explore')}
      <div class="studioList">
        ${practiceArt('mock','clock','Timed mock test',state.mock?.finished?'Test history':state.mock?.end?'Resume test':'10, 25 or 100 MCQs')}
        ${practiceArt('years','planet','Question bank',papers.length?numberText(papers.length)+' MCQs · 41 sets':'Adapted sets')}
        ${practiceArt('decks','pencil','Flashcards',flashBank.length+' cards')}
      </div>
      ${wrong().length?row('wrong','refresh-cw','Retry adapted mistakes',wrong().length+' questions'):''}
      ${sectionTitle('Study library','library')}
      <section class="extraBank">${paperEntry()}</section>
      <div class="shelves">
        ${papers.length?row('topics','list-checks','Topic drills',Object.keys(topicNames).length+' curated filters'):''}
        ${row('library','library','Subject guides',lessons.length+' lessons · 12 categories')}
        ${row('adapted','pen-tool','Adapted MCQs',questions.length+' exercises')}
        ${row('stage:'+subjectOrder[10],'book-open','Written preparation',notes(subjectOrder[10]).length+' lessons')}
        ${row('stage:'+subjectOrder[11],'mic','Viva practice',notes(subjectOrder[11]).length+' lessons')}
      </div>
    </div>
    <aside class="dashboardSide">
      ${goalPanel()}
      <section class="sidePanel agenda">
        ${sectionTitle('Today’s plan','week','Schedule')}
        ${row('lesson:'+lesson.id,'book-open',lesson.title,'Read · '+subjectLabels[lesson.subject])}
        ${row('start:mixed','target','Mixed practice','10 adapted questions')}
        ${row('reviewdesk','refresh-cw','Review mistakes',revisits+' to revisit')}
      </section>
      <section class="sidePanel shortcuts">
        ${row('plan','target','Preparation target',state.prep?state.prep.days+' days':'Choose a finish date')}
        ${row('badges','award','Completion badges','See your milestones')}
        ${row('about','library','Sources & coverage','Answer review and credits')}
      </section>
    </aside></div>`
}
function library(){
  const stages={all:'All',pre:'Prelims',[subjectOrder[10]]:'Written',[subjectOrder[11]]:'Viva'}
  const selected=subjectOrder.filter(s=>filter==='all'||(filter==='pre'?!!archiveNames[s]:s===filter))
  return `<div class="testCover reading"><span class="scene pencil" aria-hidden="true"></span><div><h1>Study library</h1><small>${lessons.length} lessons in ${subjectOrder.length} subjects</small></div></div>${searchBox('Search the full study library')}
    <div id="matches"></div><div id="overview">
    ${papers.length?row('topics','list-checks','Topic drills',Object.keys(topicNames).length+' groups from past exams'):''}
    <div class="pills">${Object.entries(stages).map(([id,name])=>`<button aria-pressed="${id===filter}" data-action="filter:${id}">${name}</button>`).join('')}</div>
    <div class="catalogue">${selected.map(s=>`<button data-action="stage:${s}" class="subjectLine tint-${s}">
      <span>${icon(subjectIcons[s])}</span><div><b>${subjects[s]}</b><small>${notes(s).length} lessons · ${flashBank.filter(l=>l.subject===s).length} cards${group(s).length?' · '+numberText((indexes['s'+s]?.length||0)+group(s).length)+' MCQs':''}</small></div>${right}</button>`).join('')}</div>
    ${row('decks','library','All flashcards',lessons.length+' topic cards')}
    ${row('bookmarks','bookmark','Saved resources','Notes and bookmarks')}</div>`
}
// Topic shelves are transparent keyword filters. A paper item can appear on more than one shelf.
const topicRules = [
  ['bn','কবি ও কবিতা',/কবি|কাব্য|সনেট|পঙ্‌?ক্তি|পঙ্ক্তি/],
  ['bn','উপন্যাস ও ছোটগল্প',/উপন্যাস|গল্প|ঔপন্যাসিক/],
  ['bn','ভাষা ও ব্যাকরণ',/ব্যাকরণ|বর্ণ|ধ্বনি|সমাস|সন্ধি|কারক|বিভক্তি|প্রত্যয়|উপসর্গ/],
  ['bn','শব্দের অর্থ ও ব্যবহার',/শব্দ|সমার্থক|প্রতিশব্দ|বিপরীত|বাগধারা/],
  ['bn','নাটক ও প্রবন্ধ',/নাটক|নাট্য|প্রবন্ধ/],
  ['bn','রবীন্দ্রনাথ ও নজরুল',/রবীন্দ্র|নজরুল/],
  ['bn','বানান ও বাক্যশুদ্ধি',/বানান|শুদ্ধ|অশুদ্ধ/],
  ['en','Idioms and phrases',/idiom|phrase|expression/i],
  ['en','Vocabulary',/meaning|synonym|antonym|opposite|means/i],
  ['en','Sentence correction',/correct (form|sentence|expression|usage)|incorrect|appropriate form/i],
  ['en','Parts of speech',/noun|adverb|adjective|pronoun|preposition|conjunction/i],
  ['en','Poetry and drama',/poem|poet|sonnet|drama|playwright|tragedy|comedy/i],
  ['en','Shakespeare',/shakespeare|hamlet|othello|macbeth|king lear/i],
  ['en','Spelling',/spell/i],
  ['bd','সংবিধান',/সংবিধান|অনুচ্ছেদ|সংশোধনী/],
  ['bd','মুক্তিযুদ্ধ',/মুক্তিযুদ্ধ|মুক্তিবাহিনী|১৯৭১|মুজিবনগর|বীরশ্রেষ্ঠ/],
  ['bd','ভাষা আন্দোলন',/ভাষা আন্দোলন|একুশে|১৯৫২|শহীদ মিনার|রাষ্ট্রভাষা/],
  ['bd','নদী ও জলসম্পদ',/নদী|নদীর|বন্দর|বাঁধ|হাওর|সেচ/],
  ['bd','অর্থনীতি',/আয়|রাজস্ব|বাজেট|মুদ্রা|ব্যাংক|জিডিপি|আমদানি|রপ্তানি|অর্থনীতি/],
  ['bd','কৃষি ও উৎপাদন',/কৃষি|ফসল|উৎপাদন|পাট|ধান |চাষ/],
  ['bd','সংসদ ও নির্বাচন',/সংসদ|নির্বাচন|প্রতিনিধি/],
  ['bd','ঐতিহাসিক স্থাপনা',/মসজিদ|বিহার|মন্দির|প্রত্ন|দুর্গ|প্রাসাদ/],
  ['world','জাতিসংঘ',/জাতিসংঘ|United Nations|নিরাপত্তা পরিষদ|সাধারণ পরিষদ/i],
  ['world','আন্তর্জাতিক সংস্থা',/সংস্থা|জোট|সার্ক|ইউরোপীয় ইউনিয়ন|ন্যাটো|ওপেক|বিশ্বব্যাংক|ASEAN|IMF|WTO/i],
  ['world','রাজধানী ও সদর দপ্তর',/রাজধানী|সদর দপ্তর|সদর দফতর|সদরদপ্তর/],
  ['world','চুক্তি ও সম্মেলন',/চুক্তি|সম্মেলন|কনভেনশন|প্রটোকল/],
  ['world','যুদ্ধ ও সংঘাত',/যুদ্ধ|সংঘাত|আক্রমণ|দখল|সামরিক/],
  ['world','আন্তর্জাতিক সীমানা',/সীমান্ত|সীমানা|প্রণালী|দ্বীপ|মহাসাগর/],
  ['world','নোবেল পুরস্কার',/নোবেল|Nobel/i],
  ['math','শতকরা ও মুনাফা',/মুনাফা|সুদ|শতকরা|লাভ|ক্ষতি|%/],
  ['math','বৃত্ত ও ত্রিভুজ',/বৃত্ত|ত্রিভুজ|ব্যাসার্ধ|অতিভুজ/],
  ['math','ক্ষেত্রফল ও আয়তন',/ক্ষেত্রফল|আয়তন|ঘনক|পরিসীমা|বর্গমিটার/],
  ['math','সংখ্যা ও বিভাজ্যতা',/মৌলিক সংখ্যা|ভাগশেষ|বিভাজ্য|গসাগু|লসাগু|পূর্ণসংখ্যা/],
  ['math','অনুপাত ও গড়',/অনুপাত|গড়|সমানুপাত/],
  ['math','সেট ও সম্ভাবনা',/সেট|সম্ভাবনা|সমাবেশ|বিন্যাস|∩|∪/],
  ['math','সময় ও গতি',/ঘণ্টা|ঘন্টা|গতিবেগ|সময়ে|মিনিট|কাজটি/],
  ['math','বীজগণিত',/সমীকরণ|উৎপাদক|log|লগারি|মূলদ|সূচক|x²|x\^/i],
  ['sci','আলো ও শব্দ',/আলো|প্রতিফলন|প্রতিসরণ|শব্দ|কম্পাঙ্ক|তরঙ্গ/],
  ['sci','তাপ ও শক্তি',/তাপ|শক্তি|বিদ্যুৎ|বিদ্যুত|বৈদ্যুতিক/],
  ['sci','মৌল ও যৌগ',/মৌল|যৌগ|রাসায়নিক|ধাতু|পরমাণু|অণু/],
  ['sci','জীববিজ্ঞান',/কোষ|উদ্ভিদ|প্রাণী|জীবাণু|রক্ত|দেহ|ভিটামিন/],
  ['sci','মহাকাশ',/সূর্য|গ্রহ|নক্ষত্র|চাঁদ|মহাকাশ/],
  ['ict','নেটওয়ার্ক',/ইন্টারনেট|নেটওয়ার্ক|সার্ভার|internet|network|protocol|www\.|LAN\b/i],
  ['ict','মেমোরি ও স্টোরেজ',/মেমোরি|মেমরি|স্টোরেজ|বাইট|memory|storage|\bRAM\b|\bROM\b/i],
  ['ict','প্রোগ্রামিং',/প্রোগ্রাম|অ্যালগরিদম|program|compiler|python|java/i],
  ['ict','সংখ্যা পদ্ধতি',/বাইনারি|দশমিক|বিট|binary|hexadecimal|অক্টাল/],
  ['ict','হার্ডওয়্যার',/যন্ত্র|কীবোর্ড|প্রিন্টার|প্রসেসর|হার্ডওয়্যার|device|hardware|processor/i],
  ['mind','দিক ও দূরত্ব',/পূর্ব|পশ্চিম|উত্তর দিকে|দক্ষিণ|দূরত্ব/],
  ['mind','সময় ও ঘড়ি',/ঘড়ি|সময়|মিনিট|দিন|বারে/],
  ['mind','ধারা ও বিন্যাস',/ধারা|পরবর্তী|ক্রম|শূন্যস্থান|সংখ্যাটি/],
  ['mind','সম্পর্ক',/বোন|ভাই|সম্পর্ক|মা |বাবা|পুত্র|মেয়ে/],
  ['geo','দুর্যোগ',/ভূমিকম্প|বন্যা|ঘূর্ণিঝড়|দুর্যোগ/],
  ['geo','জলবায়ু ও পরিবেশ',/জলবায়ু|পরিবেশ|বায়ুমণ্ডল|ওজোন|দূষণ|উষ্ণায়ন/],
  ['geo','ভূপ্রকৃতি',/মাটি|নদী|পর্বত|অঞ্চল|সমুদ্র|পাহাড়/],
  ['eth','মূল্যবোধ',/মূল্যবোধ|মূল্যবান/],
  ['eth','নৈতিকতা',/নৈতিক|আচরণ|ন্যায়/],
  ['eth','সুশাসন',/সুশাসন|জবাবদিহি|স্বচ্ছতা|শাসন/],
  ['eth','সরকার ও নাগরিক',/সরকার|নাগরিক|প্রশাসন|কর্মকর্তা|রাষ্ট্র/]
]
const topicNames={}
for(const [i,[subject,label,pattern]] of topicRules.entries()){
  const code='t'+i
  const set=indexes['s'+subject].filter(q=>pattern.test(q.p.normalize('NFC')))
  if(!set.length)continue
  indexes[code]=set
  topicNames[code]=label
}
function topics(s){
  const ids=Object.keys(topicNames).filter(id=>!s||topicRules[id.slice(1)][0]===s)
  return '<h1>Topic drills</h1><p class="sub">Past questions grouped by words in the question. Some questions appear in more than one topic.</p>'+
    (s?action('topics','All subjects'):'')+
    subjectOrder.map(code=>{
      const list=ids.filter(id=>topicRules[id.slice(1)][0]===code)
      return list.length?'<h2>'+subjects[code]+'</h2>'+list.map(archiveRow).join(''):''
    }).join('')
}

function practice(){
  return `<h1>Practice studio</h1>
    ${row("exams","clock","Exam hall","Past sets and weekly revision")}
    ${row("annual","book-open","BCS 365","Year-long study plan")}
    ${paperEntry()}
    ${practiceArt('mock','clock','Timed mock test','Mixed or single-subject sets')}
    ${practiceArt('decks','pencil','Flashcards','Recall and spaced review')}
    ${papers.length?row('topics','list-checks','Topic drills',Object.keys(topicNames).length+' keyword groups'):''}
    ${practiceArt('years','planet','Past papers',numberText(papers.length)+' transcriptions')}
    ${row('start:mixed','target','Quick quiz','10 adapted MCQs')}
    ${row('reviewdesk','refresh-cw','Review mistakes','Revisit incorrect answers')}
    ${row('bookmarks','bookmark','Bookmarks & notes','Keep study material together')}
    ${row('adapted','pen-tool','Adapted practice',questions.length+' items · 42 cycles')}
    ${papers.length?row('paper:unseen','files','Unseen questions',collection('unseen').length+' remaining'):''}`
}
function bookmarks(){
  const drafts=lessons.filter(l=>state.notes[l.id]?.trim())
  return '<h1>Saved resources</h1>'+
    (papers.length?row('paper:stars','bookmark','Saved past questions',archiveState().stars.length+' questions'):'')+
    row('saved','book-marked','Saved practice',state.saved.length+' questions')+
    '<h2>My notes · '+drafts.length+'</h2>'+
    (drafts.map(l=>row('lesson:'+l.id,'pen-tool',l.title,escapeText(state.notes[l.id].slice(0,90)))).join('')||'<p class="paper">Open a lesson and write a note to keep it here.</p>')
}
function reviewdesk(){
  return '<h1>Mistake review</h1>'+
    (papers.length?row('paper:miss','refresh-cw','Past papers',collection('miss').length+' to review'):'')+
    (papers.length?row('paper:testerrors','target','Test mistakes',collection('testerrors').length+' to review'):'')+
    row('wrong','refresh-cw','Adapted practice',wrong().length+' to review')+
    row('decks','library','Review flashcards','Revisit concepts that are due')
}
// Reuse the editorial explanation on each adapted question as its recall answer.
const flashBank=[...lessons,...questions.map(q=>({
  id:'exercise-'+q.id,subject:q.subject,title:q.prompt,concept:q.answer,example:q.why,exercise:q.id
}))]
// Spread each source across the entire course. The same slots work in the
// smaller edition, even before the archive has finished downloading.
const yearReadings = [lessons,flashBank.slice(lessons.length),sittings.written.filter(([id])=>!examSources.get(id).transcript).map(([id,title,concept,example])=>({
  written:id,title,concept,example
}))].flatMap(list=>list.map((card,i)=>({card,position:i/list.length})))
  .sort((a,b)=>a.position-b.position).map(x=>x.card)
const courseSlice=(list,d)=>list.slice(Math.floor((d-1)*list.length/365),Math.floor(d*list.length/365))
const readingsFor=d=>courseSlice(yearReadings,d)
const practiceFor=d=>courseSlice(papers,d)
function yearState(){
  return state.annual ||= {read:{},complete:{},tests:{}}
}
function focusDay(){
  const done=yearState().complete
  for(let d=1;d<=365;d++)if(!done[d])return d
  return 365
}
function dayProgress(d){
  const u=yearState(), batch=practiceFor(d), picks=archiveState().picks
  const seen=batch.filter(q=>picks[q.id]>=0).length
  const read=readingsFor(d).filter((_,i)=>u.read[d+'-'+i]).length
  return {read,seen,ready:read===readingsFor(d).length&&batch.length>0&&seen===batch.length}
}
function courseCover(d){
  const total=Object.keys(yearState().complete).length
  const started=dayProgress(d)
  const count=readingsFor(d).length+practiceFor(d).length
  return `<button class="annualCover" data-action="daily:${d}">
    <span class="annualTag">${icon('book-open')} DAY ${String(d).padStart(2,'0')}  /  365</span>
    <strong>BCS <i>365</i></strong>
    <span>${started.read+started.seen?(started.read+started.seen)+' / '+count+' complete':readingsFor(d).length+' reading'+(readingsFor(d).length>1?'s':'')+' · '+(papers.length?practiceFor(d).length+' past MCQs':'offline lesson')}</span>
    <b>${total===365?'Review course':started.read||started.seen?'Continue day':'Start learning'} ${icon('arrow-up-right')}</b>
    </button>`
}
function annual(){
  const d=focusDay(),u=yearState()
  return courseCover(d)+`<div class="paper"><div class="between"><b>Your year</b>${Object.keys(u.complete).length} / 365</div>
  ${bar(Object.keys(u.complete).length,365)}
  <p>${lessons.length} lessons · ${questions.length} adapted exercises · ${sittings.written.filter(([id])=>!examSources.get(id).transcript).length} written solutions and outlines · ${numberText(papers.length)} past MCQs</p>
  ${row('exams','clock','Exam calendar','52 weekly tests · '+pastBank.exams.length+' past sets')}</div>
  ${Array.from({length:53},(_,w)=>{
    const start=w*7+1,end=Math.min(start+6,365)
    return '<details class="solution" '+(d>=start&&d<=end?'open':'')+'><summary>'+ (start===365?'Final review':'Week '+(w+1)+' · Days '+start+' – '+end)+'</summary>'+
      Array.from({length:end-start+1},(_,i)=>{
        const n=start+i
        return row('daily:'+n,u.complete[n]?'award':'book-open','Day '+n,escapeText(readingsFor(n)[0].title))
      }).join('')+'</details>'
  }).join('')}`
}
function daily(id){
  const d=Number(id),u=yearState(),cards=readingsFor(d),batch=practiceFor(d)
  const {seen,read,ready}=dayProgress(d)
  const next=batch.find(q=>!(archiveState().picks[q.id]>=0))||batch[0]
  return `<div class="between"><b>DAY ${d} / 365</b>${command('annual','All weeks')}</div>
    <h1>আজকের পড়া</h1>
    ${bar(read+seen,cards.length+batch.length)}
    ${cards.map((c,i)=>{
      const label=c.written?'Written · '+examSources.get(c.written).subject:subjectLabels[c.subject]+(c.exercise?' · Adapted MCQ':' · Lesson')
      const done=u.read[d+'-'+i]
      return `<section class="paper"><small>${label}</small><h2>${escapeText(c.title)}</h2>
      <details class="solution"><summary>উত্তর ও ব্যাখ্যা দেখুন</summary>
      <b>${escapeText(c.concept)}</b><p>${escapeText(c.example)}</p>${c.tip?'<p>'+escapeText(c.tip)+'</p>':''}
      ${done?'<b>✓ পড়া হয়েছে</b>':action('readunit:'+d+':'+i,'পড়া শেষ')}</details>
      ${c.written?command('sheet:'+c.written,'প্রশ্নপত্র'):command(c.exercise?'one:'+c.exercise:'lesson:'+c.id,c.exercise?'নিজে চেষ্টা করুন':'পুরো পাঠ খুলুন')}</section>`
    }).join('')}
    <h2>Past questions</h2>
    ${next?row('item:'+next.id+'~daily'+d,'target','Day '+d+' · Practice',seen+' / '+batch.length+' answered'):row('shelf','files','Archive pending','Connect to resume the automatic download')}
    ${u.complete[d]?'<p class="paper">✓ Day completed</p>'+(d<365?action('daily:'+(d+1),'Continue to day '+(d+1)):row('annual','award','365 days','Review your progress')):
      ready?action('finishday:'+d,'Complete day '+d):'<p>পড়া শেষ করে প্রতিটি প্রশ্নের একটি করে উত্তর দিন।</p>'}
    <h2>Review & extension</h2>
    ${sittings.written.slice(-21).filter((_,i)=>d===2+i*17).map(([id,title])=>row('worked:'+id,'book-open','লিখিত অনুশীলন',escapeText(title))).join('')}
    ${d>=201&&d<=290?row('part:51-dental~'+(d-200),'files','৫১তম বিশেষ · ডেন্টাল','প্রশ্ন '+bnCount(d-200)+' · ব্যাখ্যা'):d<=200?row('q51:'+d,'files','৫১তম বিশেষ · প্রশ্ন '+bnCount(d),'মেডিকেল সায়েন্স · বাংলা ব্যাখ্যা'):''}
    ${[1,7,30].filter(gap=>d>gap).map(gap=>row('daily:'+(d-gap),'refresh-cw','Recall day '+(d-gap),escapeText(readingsFor(d-gap)[0].title))).join('')}
    ${d%7===0?row('brief:w'+d/7,'clock','Week '+d/7+' test','Timed review · optional'):''}
    <div class="between">${d>1?command('daily:'+(d-1),'← Previous'):''}${d<365?command('daily:'+(d+1),'Next day →'):''}</div>`
}
function testSet(code){
  if(code.startsWith('y'))return indexes[code]||[]
  const end=Number(code.slice(1))*7
  return Array.from({length:7},(_,i)=>practiceFor(end-6+i)).flat()
}
function exams(){
  const completed=yearState().tests
  const entry=(code,label)=>row('brief:'+code,completed[code]?'award':'clock',label,testSet(code).length+' MCQs'+(completed[code]?' · '+completed[code]:''))
  return '<h1>Exam calendar</h1>'+(!papers.length?row('shelf','files','Archive still loading','Load the archive for timed tests'):
    (state.mock&&!state.mock.finished?action('testing','Resume active exam'):'')+
    '<h2>Full past sets</h2>'+pastBank.exams.slice().reverse().map(e=>entry('y'+e.y,'BCS '+e.y+' · '+paperName(String(e.y)))).join('')+
    '<h2>Weekly revision</h2>'+Array.from({length:52},(_,i)=>entry('w'+(i+1),'Week '+(i+1))).join(''))
}
function brief(code){
  const list=testSet(code)
  return `<div class="testCover"><span class="scene timer"></span><div><h1>${code[0]==='y'?'BCS ':'Week '}${code.slice(1)}</h1><small>${list.length} MCQs · ${list.length} minutes</small></div></div>
    <section class="paper"><p>Practice timer · One minute per question. The clock runs while you are away.</p>
    <p>${list.filter(scorable).length} questions count toward the score. The remaining questions are for review because their keys need checking.</p>
    ${state.mock&&!state.mock.finished?action('testing','Resume active test'):action('sit:'+code,'Start timed exam')}</section>`
}
function annualAction(op,id,extra){
  if(op==='sit'){
    if(!state.mock||state.mock.finished){
      const ids=testSet(id).map(q=>q.id)
      if(!ids.length)return true
      state.mock={ids,end:Date.now()+60000*ids.length,answers:{},index:0,code:id}
    }
    go('testing')
    return true
  }
  if(op==='readunit'){
    if(yearState().read[id+'-'+extra])return true
    const card=readingsFor(Number(id))[Number(extra)]
    yearState().read[id+'-'+extra]=true
    if(!card.exercise&&!card.written&&!state.done.includes(card.id))state.done.push(card.id)
    studyLog(card.written||card.exercise?'reading.'+id+'.'+extra:'l.'+card.id)
    render(window.scrollY)
    return true
  }
  if(op==='finishday'){
    if(dayProgress(Number(id)).ready)yearState().complete[id]=true
    render(window.scrollY)
    return true
  }
  return false
}


function dueCards(){
  const today=localDayNumber(new Date())
  return flashBank.filter(l=>state.cards?.[l.id]?.due<=today)
}
function decks(){
  const due=dueCards()
  const known=flashBank.filter(l=>state.cards?.[l.id]).length
  return `<div class="testCover reading"><span class="scene pencil" aria-hidden="true"></span><div><h1>Flashcards</h1><small>${flashBank.length} cards · ${due.length} due</small></div></div><section class="paper">
    <b>${known} / ${flashBank.length} reviewed</b>${bar(known,flashBank.length)}
    <p>Try to explain the topic before flipping. Hard cards return tomorrow, familiar ones in three days and easy ones in seven.</p>
    ${due.length?action('deck:due','Review '+due.length+' due cards'):''}
        ${known<flashBank.length?action('deck:fresh','Study new cards · '+(flashBank.length-known)):''}
    ${action('deck:all','Study all cards')}</section>
    ${subjectOrder.map(s=>row('deck:'+s,subjectIcons[s],subjectLabels[s],flashBank.filter(l=>l.subject===s).length+' cards')).join('')}`
}
function recall(){
  const d=state.deck
  if(!d||!d.ids.length)return '<h1>Deck complete</h1>'+action('decks','Choose a deck')
  const l=flashBank.find(q=>q.id===d.ids[0])
  return `<div class="between"><b>Flashcards</b><small>${d.total-d.ids.length+1} / ${d.total}</small></div>
    ${bar(d.total-d.ids.length,d.total)}
    <button class="flash" data-action="flipcard" aria-expanded="${d.open}">
    <small>${icon(subjectIcons[l.subject])} ${subjectLabels[l.subject]}</small>
    <b>${l.title}</b>
    ${d.open?`<span>${l.concept}</span><em>${l.example}</em>`:'<span>Tap to reveal</span>'}</button>
    ${d.open?`<h2>Review again in</h2><div class="trio">
      ${[1,3,7].map(n=>'<button data-action="ratecard:'+n+'">'+n+(n===1?' day':' days')+'</button>').join('')}</div>`:''}
    ${l.exercise?row('one:'+l.exercise,'target','Try as a quiz','Four choices · Adapted'):row('lesson:'+l.id,'book-open','Read full lesson','Examples and personal notes')}`
}
let timerHandle
function mock(){
  const m=state.mock
  if(!papers.length && m)return '<h1>Timed mock test</h1><p class="paper">Reload the archive to access your test.</p>'
  if(m && !m.finished)return '<h1>Test in progress</h1>'+action('testing','Resume test')
  const count=papers.filter(scorable).length
  const sizes=[10,25,50,100,200].filter(n=>n<=count)
  return `<div class="testCover"><span class="scene timer"></span><div><h1>Timed mock test</h1><small>Mixed and subject tests</small></div></div>
    ${row("exams","files","Choose a past paper or weekly exam","Timed sets with answer review")}
    ${m?.finished?row('results','award','Last result',m.ids.length+' questions · Review answers'):''}
    <div class="paper">
      <p>One minute per question. You can change your answers until submission. The timer continues if you leave the app.</p>
      <small>Practice scoring · 1 point for a correct choice, 0 otherwise. Only eligible questions with two matching sources are included. Official keys pending.</small>
      <div class="sizes">${sizes.map(n=>action('beginmock:'+n,n+' questions · '+n+' min')).join('')}
      </div>${!sizes.length?row('start:mixed','target','Untimed practice','Reload the archive to enable timed tests'):''}
    </div>
    <h2>By subject</h2>
    ${Object.keys(archiveNames).filter(s=>indexes['s'+s].filter(scorable).length>=10).map(s=>
      row('beginmock:10:'+s,subjectIcons[s],subjects[s],'10 questions · 10 minutes')).join('')}
    <h2>Recent tests</h2>${(state.scores||[]).map(t=>'<div class="paper">'+new Date(t.date).toLocaleDateString()+' · '+t.points+' / '+t.total+'</div>').join('')||'<p>Completed tests will appear here.</p>'}`
}
function finishTest(){
  const m=state.mock
  if(!m || m.finished)return
  m.finished=Math.min(Date.now(),m.end)
  state.mockReview ||= {}
  for(const [id,choice] of Object.entries(m.answers)){
    if(!scorable(paperById.get(id)))continue
    state.mockReview[id]=paperById.get(id).k===choice
  }
  const graded=m.ids.filter(id=>scorable(paperById.get(id)))
  m.total=graded.length
  m.points=graded.filter(id=>paperById.get(id).k===m.answers[id]).length
  if(m.code)yearState().tests[m.code]=m.points+' / '+m.total
  state.scores=[{date:m.finished,points:m.points,total:m.total},...(state.scores||[])].slice(0,20)
  write()
}
function clockTick(){
  const m=state.mock
  if(!m||m.finished||page!=='testing')return
  const remain=Math.ceil((m.end-Date.now())/1000)
  if(remain<=0){finishTest();render();return}
  $('#timeLeft').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0')
}
function testing(){
  const m=state.mock
  if(!m)return mock()
  if(m.finished||Date.now()>=m.end)return results()
  const q=paperById.get(m.ids[m.index])
  return `<div class="between"><b>Question ${m.index+1} / ${m.ids.length}</b><span class="streak">${icon('clock')} <b id="timeLeft"></b></span></div>
    ${bar(Object.keys(m.answers).length,m.ids.length)}
    <h2 class="original">${escapeText(q.p)}</h2>${q.img.map(path=>plate(path,'Question figure')).join('')}
    ${q.o.map((o,i)=>`<button class="option ${i===m.answers[q.id]?'picked':''}" aria-pressed="${i===m.answers[q.id]}" data-action="markmock:${i}"><span>${bnLetters[i]}</span>${escapeText(o)}</button>`).join('')}
    <div class="between">${m.index?'<button class="link" data-action="jumpmock:'+(m.index-1)+'">← Previous</button>':''}
    ${m.index+1<m.ids.length?'<button class="link" data-action="jumpmock:'+(m.index+1)+'">Next →</button>':''}</div>
    <div class="navigator">${m.ids.map((id,i)=>`<button class="${Object.hasOwn(m.answers,id)?'filled':''}" aria-pressed="${i===m.index}" data-action="jumpmock:${i}">${i+1}</button>`).join('')}</div>

    ${m.confirm?`<div class="paper"><b>Finish and check answers?</b><p>${m.ids.length-Object.keys(m.answers).length} unanswered</p>${action('submitmock','Finish test')}${action('cancelmock','Keep working')}</div>`:action('checkmock','Submit test · '+Object.keys(m.answers).length+' answered')}`
}
function results(){
  finishTest()
  const m=state.mock
  return `<h1>Test review</h1><div class="paper"><h1>${m.points} / ${m.total??m.ids.length} correct</h1>
    <p>${m.ids.length-Object.keys(m.answers).length} skipped · ${m.ids.length-(m.total??m.ids.length)} excluded · Practice score</p>
    ${action('mock','Choose another test')}</div>
    ${m.ids.map((id,i)=>{
      const q=paperById.get(id)
      const a=m.answers[id]
      return `<details><summary>${i+1}. ${!scorable(q)?'Ungraded':a===undefined?'Skipped':a===q.k?'Correct':'Incorrect'} · BCS ${id}</summary>
        <p class="original">${escapeText(q.p)}</p>${q.img.map(p=>plate(p,'Question figure')).join('')}
        ${a===undefined?'':'<p>Your choice · '+escapeText(q.o[a])+'</p>'}
        <b>${scorable(q)?'Answer':'Review only'} · ${q.k>=0?escapeText(q.o[q.k]):'No key'}</b><p>${escapeText(q.bn||q.e)}</p>
        ${q.sol.map(p=>plate(p,'Solution figure')).join('')}
        ${row('item:'+id+'~y'+q.y,'files','Open source question','Study separately')}</details>`
    }).join('')}`
}
function studioAction(op,id,extra){
  switch(op){
    case 'deck': {
      const list=id==='all'?flashBank:id==='due'?dueCards():id==='fresh'?flashBank.filter(l=>!state.cards?.[l.id]):flashBank.filter(l=>l.subject===id)
      state.deck={ids:list.map(l=>l.id),total:list.length,open:false}
      go('recall')
      return true
    }
    case 'flipcard':
      state.deck.open=!state.deck.open
      render()
      return true
    case 'ratecard': {
      const d=state.deck
      if(!d.open)return true
      const lesson=d.ids.shift()
      state.cards ||= {}
      state.cards[lesson]={due:localDayNumber(new Date())+Number(id)}
      d.open=false
      render()
      return true
    }
    case 'beginmock': {
      if(state.mock&&!state.mock.finished){go('testing');return true}
      const ids=shuffle((extra?indexes['s'+extra]:papers).filter(scorable)).slice(0,Number(id)).map(q=>q.id)
      if(!ids.length)return true
      state.mock={ids,end:Date.now()+60000*ids.length,answers:{},index:0}
      go('testing')
      return true
    }
    case 'jumpmock':
    case 'markmock':
    case 'checkmock':
    case 'cancelmock':
    case 'submitmock': {
      const m=state.mock
      if(m.finished||Date.now()>=m.end||op==='submitmock'){
        finishTest()
        render()
        return true
      }
      m.confirm=op==='checkmock'
      if(op==='checkmock'||op==='cancelmock'){render();return true}
      if(op==='markmock'){
        const code=m.ids[m.index]
        m.answers[code]=Number(id)
        studyLog('a.'+code)
      }
      else m.index=Number(id)
      render()
      return true
    }
    default:return false
  }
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
    if(Number(cycle)===51){matches.innerHTML=row('sheet:51-dental','target','BCS 51 · Dental','90 MCQs')+row('special51','files','BCS 51 · Medical Science','200 MCQs')+row('year:51','pen-tool','Adapted drills','Separate practice');return}
    if(pastBank.records.length && Number(cycle)>=10 && Number(cycle)<=50){matches.innerHTML=archiveRow('y'+cycle)+(cycleNames.includes(Number(cycle))?row('shelf:all~'+cycle,'files','Written & specialist archive','BCS '+cycle):'');return}
    if(cycleNames.includes(Number(cycle))){matches.innerHTML=row('shelf:all~'+cycle,'files','BCS '+cycle,'Available written and subject papers');return}
    matches.innerHTML = years.includes(cycle)?row('year:'+cycle,'files','BCS '+cycle,yearPack(cycle).length+' items'): '<p>এই পরীক্ষার প্রশ্ন এখনো সংগ্রহাধীন।</p>'
    return
  }
  const found = lessons.filter(l=>has([l.title,l.example,l.tip,l.concept,subjects[l.subject]].join(' ')))
  const addedHits=sittings.exams.flatMap(e=>{
    const hits=[]
    if(has(e.subject+' '+e.cycle+' '+e.source)||e.transcript&&has(e.transcript))
      hits.push(row('sheet:'+e.id,'files',escapeText(e.subject),'BCS '+e.cycle+' · '+escapeText(e.source)))
    e.mcq?.forEach((q,i)=>{
      if(has([q.stem,...q.choices,q.reason].join(' ')))hits.push(row('part:'+e.id+'~'+(i+1),'target',escapeText(q.stem),partName(e)+' · '+(i+1)))
    })
    return hits
  })
  const solutions=sittings.written.filter(r=>has(r.slice(1).join(' '))).slice(0,12).map(([id,title])=>
    row('worked:'+id,'book-open',escapeText(title),'BCS '+examSources.get(id).cycle+' · বাংলা সমাধান')).join('')
  const specialHits=sittings.guide.filter(q=>[q.topic,q.prompt,...q.options,q.note,'51.'+q.no].some(has))
  const qs = questions.filter(q=>has([q.prompt,q.why,q.answer,subjects[q.subject],q.id].join(' ')))
  const archive=papers.filter(q=>has([q.p,...q.o,q.e,q.bn,archiveNames[q.s],subjectLabels[q.s],q.id].join(' ')))
  matches.innerHTML = (solutions+addedHits.slice(0,20).join('')+specialHits.slice(0,20).map(x=>row('q51:'+x.no,'files',escapeText(x.topic),'BCS 51 · '+x.no)).join('')+found.slice(0,15).map(l=>row('lesson:'+l.id,'book-open',l.title,subjects[l.subject])).join('')+
    (archive.length?'<h2>Past questions · '+archive.length+'</h2>'+archive.slice(0,35).map(q=>examRow(q,'all')).join(''):'')+
    qs.slice(0,30).map(optionRow).join(''))||'<p>কিছু পাওয়া যায়নি। অন্য শব্দ লিখুন।</p>'
}
function stage(subject){
  const qs = group(subject)
  return `<h1>${subjects[subject]}</h1>
    ${subject===subjectOrder[10]?row('shelf:written','files','Written archive',examCount('written')+' papers and transcripts')+row('shelf:technical','library','Technical subjects',examCount('technical')+' subject papers')+row('worked','book-open','Worked answers',sittings.written.length+' sample responses'):''}
    ${indexes['s'+subject]?.length?row('topics:'+subject,'list-checks','Topic drills','Past questions grouped by keyword'):''}
    ${row('deck:'+subject,'library','Flashcards',flashBank.filter(l=>l.subject===subject).length+' cards')}
    ${indexes['s'+subject]?.length?archiveRow('s'+subject):''}
    ${qs.length?action('start:subject:'+subject,'Practice · '+qs.length+' MCQs'):''}
    <h2>Lessons</h2>${notes(subject).map(l=>row('lesson:'+l.id,state.done.includes(l.id)?'circle-check':'book-open',l.title,state.done.includes(l.id)?'Completed':'পাঠ ও উদাহরণ')).join('')}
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
  return `<h1>About this edition</h1><div class="paper"><b>BCS Nexus · 0.4.0</b>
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
  if(state.mock&&!state.mock.finished&&Date.now()>=state.mock.end)finishTest()
  document.body.dataset.tab=name
  header(root?name==='home'?'BCS Nexus':tabs[name][1]:'BCS Nexus',root)
  const screens = {part,annual,daily,exams,brief,shelf,sheet,worked,special51,comparison51,q51,topics,practice,bookmarks,reviewdesk,decks,recall,mock,testing,results,home,plan:goalsPage,badges:awardsPage,library,years:archiveIndex,adapted,catalog:archiveCatalog,paper:examPage,item:examItem,credits:creditPage,stage,lesson:note,week,stats,about,quiz,score,resume,
    saved:()=>list('Saved questions',savedPack(),'saved'),
    wrong:()=>list('Review mistakes',wrong(),'wrong'),
    year:y=>list(y+' BCS',yearPack(y),'year:'+y)}
  main.innerHTML=notice+screens[name](id)
  clearInterval(timerHandle)
  if(name==='testing' && $('#timeLeft')){clockTick();timerHandle=setInterval(clockTick,1000)}
  if(name==='plan')previewTarget(Number($('#spanDays').value))
  nav.hidden=['quiz','score','testing'].includes(name)
  nav.innerHTML=['home','library','practice','years','stats'].map(id=>[id,tabs[id]]).map(([id,[symbol,label]])=>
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
  if(annualAction(op,id,extra))return
  if(partAction(op,id,extra))return
  if(sittingAction(op,id,extra))return
  if(studioAction(op,id,extra))return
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
