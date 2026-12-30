'use strict'
// Calendar arithmetic uses the learner's local date, independent of DST shifts.
function localDayNumber(date) {
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
}
function toDateField(date) {
  return new Date(localDayNumber(date)*86400000).toISOString().slice(0,10)
}
function studyLog(id){
  if(!state.activity)state.activity={}
  const today=dayKey(new Date())
  const log=state.activity[today] ||= {}
  if(!Object.hasOwn(log,id)){
    const before=Object.entries(state.activity).some(([date,items])=>date!==today&&Object.hasOwn(items,id))
    log[id]=before?'review':'new'
  }
  const plan=state.prep
  state.maxStreak=Math.max(currentStreak(),state.maxStreak||0)
  if(plan && !plan.finished && progressModel().left===0)plan.finished=today
}
function activities(date){
  const day=dayKey(date)
  const map=state.activity?.[day]||{}
  const older = Math.max(0,(state.history[day]||0)-Object.keys(map).filter(k=>k.startsWith('p.')).length)
  return Math.max(Number(older>0),Object.keys(map).length)
}
function currentStreak(){
  let i=activities(new Date()) ? 0 : 1
  let count=0
  while(activities(dayAt(-i))){i++;count++}
  return count
}
function progressModel(){
  const plan=state.prep
  const units=[
    ...papers.map(q=>'a.'+q.id),
    ...questions.map(q=>'p.'+q.id),
    ...lessons.map(l=>'l.'+l.id)
  ]
  const marked=new Set([...state.done.map(id=>'l.'+id),
    ...Object.keys(state.attempts).map(id=>'p.'+id),
    ...Object.keys(state.mockReview||{}).filter(id=>paperById.has(id)).map(id=>'a.'+id),
    ...Object.entries(state.paper?.picks||{}).filter(([,n])=>n>=0&&n<4).map(([id])=>'a.'+id)])
  const left=units.filter(k=>!marked.has(k))
  const remaining=plan ? plan.days-(localDayNumber(new Date())-plan.start) : 0
  const today=Object.keys(state.activity?.[dayKey(new Date())]||{}).length
  const achieved=Object.entries(state.activity?.[dayKey(new Date())]||{}).filter(([k,v])=>v==='new'&&marked.has(k)).length
  const unavailable=typeof packManifest==='undefined'?0:Math.max(0,packManifest.count-papers.length)
  const quota=Math.ceil((left.length+unavailable+achieved)/Math.max(remaining,1))
  const byPaper=new Map()
  for (const q of papers) if(marked.has('a.'+q.id))byPaper.set(q.y,(byPaper.get(q.y)||0)+1)
  const finished=pastBank.exams.filter(e=>byPaper.get(e.y)===e.size)
  return {all:units.length+unavailable,count:units.length-left.length,left:left.length+unavailable,next:left[0],remaining,today,quota,achieved,finished}
}
function launchStudy(id){
  const [type,...parts] = id.split('.')
  const code=parts.join('.')
  if(type==='a')go('item:'+code+'~y'+parts[0])
  else if(type==='l')go('lesson:'+code)
  else start('one',code)
}
function medals(p,streak) {
  const badges=[
    ['First step','প্রথম অনুশীলন',p.count,1],
    ['7 days','টানা সাত দিন',Math.max(streak,state.maxStreak||0),7],
    ['100 items','১০০টি অনুশীলন',p.count,100],
    ['First paper','একটি সেট শেষ',p.finished.length,1],
    ['Reader','সব পাঠ শেষ',lessons.filter(l=>state.done.includes(l.id)).length,lessons.length],
    ['30 days','টানা ত্রিশ দিন',Math.max(streak,state.maxStreak||0),30],
    ['Full pack','সমগ্র পাঠ ও কুইজ',p.count,p.all]
  ]
  for(const e of pastBank.exams)badges.push(['BCS '+e.y,'সম্পূর্ণ সেট',completedExam(e.y),e.size])
  return badges.map(([title,detail,have,total])=>({title,detail,have,total,earned:have>=total}))
}
function completedExam(y){
  return indexes['y'+y].filter(q=>state.paper?.picks[q.id]>=0).length
}
function todayWidget(){
  const streak=currentStreak()
  const p=progressModel()
  const plan=state.prep
  return `<button class="todayLine" data-action="plan">
    <span class="flame">${icon('flame')} ${streak}</span><span class="grow"><b>day streak · আজ ${p.today}টি কাজ</b>
    <small>${plan?p.left===0?'Completed · See badges':p.remaining<=0?'Plan ended · Update duration':p.remaining+' days left · '+Math.max(0,p.quota-p.achieved)+' due today':'Set your preparation duration'}</small></span>${right}</button>`
}
function goalsPage(){
  const p=progressModel()
  const plan=state.prep
  const streak=currentStreak()
  const badges=medals(p,streak)
  const done=badges.filter(b=>b.earned)
  const due=Math.min(p.left,Math.max(0,p.quota-p.achieved))
  const d=(plan?.days||90)
  const remaining=plan?Math.max(1,p.remaining):d
  return `<h1>Preparation plan<br><b>আমার প্রস্তুতি</b></h1>
  <div class="grid">${tile('week','calendar-days',streak+' day streak',activities(dayAt(0))?'আজ পড়েছেন':'আজ পড়া বাকি')}${tile('badges','award',done.length+' badges','Completion awards')}</div>
  <div class="paper">
    <b>${p.count.toLocaleString('en')} / ${p.all.toLocaleString('en')} items studied</b>${bar(p.count,p.all)}
    <p>${!p.left?'সব কাজ সম্পন্ন।':plan ? p.remaining>0?due?'আজ আরও '+due+'টি নতুন প্রশ্ন বা পাঠ শেষ করুন।':'আজকের লক্ষ্য পূরণ হয়েছে।':'মেয়াদ শেষ হয়েছে। অগ্রগতি রেখে নতুন সময় বাছুন।':'প্রস্তুতির মেয়াদ ঠিক করলে বাকি কাজগুলো প্রতিদিনের জন্য ভাগ হবে।'}</p>
    ${p.next?action('todayUnit','পরবর্তী কাজ শুরু করুন'):action('badges','View your badges')}
  </div>
  <h2>Target duration</h2>
  ${plan?'<p class="sub">'+plan.days+' days · '+plan.from+' → '+plan.until+' · '+Math.max(0,p.remaining)+' days left</p>':''}
  <form id="duration" class="paper">
    <div class="pills">${[30,60,90,120,180,365].map(n=>`<button type="button" data-action="duration:${n}" aria-pressed="${n===remaining}">${n} days</button>`).join('')}</div>
    <div class="inputs"><label>Days<input required id="spanDays" type="number" min="1" max="1095" step="1" value="${remaining}"></label>
    <label>Finish by<input required id="endDate" type="date" min="${toDateField(dayAt(0))}" max="${toDateField(dayAt(1094))}" value="${toDateField(dayAt(remaining-1))}"></label></div>
    <p id="pace" role="status"></p>
    <button type="submit" class="primary">${plan?'Update from today':'Start my plan'}${right}</button>
  </form>
  <details><summary>কীভাবে হিসাব হয়?</summary><p>স্থানীয় দিনে অন্তত একটি প্রশ্নের উত্তর বাছুন অথবা একটি পাঠ শেষ করুন। একই দিনে একই কাজ একবারই গণনা হয়। উত্তর উন্মুক্ত করে দেখা গণনায় আসে না। আজ কোনো কাজ না থাকলে গতকাল পর্যন্ত ধারাটি বহাল থাকে।</p>
  <p>প্রতি প্রশ্ন একবার এবং প্রতিটি পাঠ সম্পন্ন করলে পুরো সংগ্রহ শেষ হয়। এই পরিমাপ অংশগ্রহণের, পরীক্ষার ফলের নয়। আজসহ অবশিষ্ট দিন দিয়ে অসম্পূর্ণ কাজ ভাগ করি। সময় বদলালেও পুরোনো উত্তর ও পাঠ থাকে।</p></details>`
}
function awardsPage(){
  const p=progressModel()
  const badges=medals(p,currentStreak())
  return `<h1>My badges<br><b>অর্জন</b></h1><p>${badges.filter(x=>x.earned).length} / ${badges.length} earned · ${p.finished.length} complete sets</p>
    <div class="badgeWall">${badges.map(x=>`<article class="medal ${x.earned?'earned':''}">${icon(x.earned?'award':'target')}<b>${x.title}</b><small>${x.detail}</small>${bar(Math.min(x.have,x.total),x.total)}<small>${x.earned?'Earned · সম্পন্ন':x.have+' / '+x.total}</small></article>`).join('')}</div>`
}
function previewTarget(days){
  if(!Number.isInteger(days)||days<1||days>1095)return
  $('#spanDays').value=days
  $('#endDate').value=toDateField(dayAt(days-1))
  const p=progressModel()
  $('#pace').textContent='Daily target · '+Math.ceil((p.left+p.achieved)/days)+' items per day including today'
  document.querySelectorAll('[data-action^="duration:"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action==='duration:'+days)))
}
document.addEventListener('input',event=>{
  if(event.target.id==='spanDays')previewTarget(Number(event.target.value))
  if(event.target.id==='endDate' && event.target.valueAsDate){
    previewTarget(event.target.valueAsDate.getTime()/86400000-localDayNumber(new Date())+1)
  }
})
document.addEventListener('submit',event=>{
  if(event.target.id!=='duration')return
  event.preventDefault()
  const days=Number($('#spanDays').value)
  if(!Number.isInteger(days)||days<1||days>1095)return
  state.prep={days,start:localDayNumber(new Date()),from:toDateField(dayAt(0)),until:toDateField(dayAt(days-1))}
  render()
})
