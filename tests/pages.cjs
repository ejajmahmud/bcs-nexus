// Exercise the deployed bundle through real DOM events with a local, pinned input fixture.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {webcrypto}=require('node:crypto')
const {JSDOM}=require('jsdom')
const read=f=>fs.readFileSync('docs/'+f,'utf8')
const w=new JSDOM(read('index.html'),{runScripts:'outside-only',url:'https://demo.invalid/bcs-nexus/'}).window
const doc=w.document
const errors=[]
w.scrollTo=()=>{}
w.HTMLElement.prototype.scrollIntoView=()=>{}
w.addEventListener('error',e=>{errors.push(e.message);console.error(e.message.slice(0,85))})
const button=act=>doc.querySelector('[data-action="'+act+'"]')
const click=act=>{assert(button(act),act);button(act).click()}
const src=fs.readFileSync('build/study-input.json')
const recorded=new Map()
const store={match:async url=>recorded.get(url)?.clone(),put:async(url,v)=>recorded.set(url,v),keys:async()=>Array.from(recorded.keys(),url=>({url}))}
w.caches={open:async()=>store}
Object.defineProperty(w.crypto,'subtle',{value:webcrypto.subtle})
w.fetch=async url=>{
  assert(url.startsWith('https://raw.githubusercontent.com/'))
  return new Response(src)
}
const scripts=[...read('index.html').matchAll(/src="([^"]+.js)"/g)].map(m=>m[1]).filter(x=>x!=='offline.js')
const insertion=doc.head.appendChild.bind(doc.head)
doc.head.appendChild=s=>{
  s.defer=false
  s.textContent=read(s.src.split('/').pop())
  s.removeAttribute('src')
  return insertion(s)
}
const code=scripts.map(read).join('\n')
async function test(){
  // Execute trusted local scripts within their shared lexical scope.
  const initial=code.replace(/loadPack\(\)\s*$/, 'window.ready=loadPack()')
  const execute='function renderRuntime(){window.renderNow=true;}'
  const app=['reader.js','plan.js','app.js'].map(read).join('\n')
  w.eval(initial.replace(/function renderRuntime\(\)\{[\s\S]+?\n\}/,execute)+
    '\nwindow.goStudy=()=>{'+app+'\n;return {papers,localDayNumber,currentStreak,progressModel,studyLog,go,dayAt,activities,dayKey,state}}')
  await w.ready
  const t=w.goStudy()
  assert.equal(t.papers.length,5350,doc.querySelector('#download-status').textContent)
  assert.equal(recorded.size,1)
  const figure=t.papers.find(q=>q.img.length)
  const imageURL=w.studyPhoto(figure.img[0])
  let listener
  const worker={registration:{scope:'https://demo.invalid/bcs-nexus/'},addEventListener:(type,handler)=>{
    if(type==='fetch')listener=handler
  }}
  require('node:vm').runInNewContext(read('worker.js'),{
    self:worker,URL,caches:{match:async req=>req.url===imageURL?'saved':undefined},
    fetch:()=>{throw Error('Browser is offline')}
  })
  let image
  listener({request:{url:imageURL,destination:'image',method:'GET'},respondWith:reply=>{image=reply}})
  assert.equal(await image,'saved')
  assert(!doc.body.textContent.includes('undefined'))
  click('plan')
  click('duration:60')
  const input=doc.querySelector('#spanDays')
  assert.equal(input.value,'60')
  doc.querySelector('#duration').requestSubmit()
  assert.equal(t.state.prep.days,60)
  assert.equal(t.progressModel().remaining,60)
  assert.equal(t.progressModel().all,5670)
  click('todayUnit')
  assert.equal(doc.querySelectorAll('.option').length,4)
  click('choose:0')
  assert.equal(t.currentStreak(),1)
  assert.equal(t.progressModel().count,1)
  click('stats')
  click('badges')
  assert(doc.querySelector('.earned'))
  click('years')
  assert.equal(doc.querySelectorAll('[data-action^="paper:y"]').length,41)
  click('paper:y46')
  click('item:46.16~y46')
  click('choose:2')
  assert(doc.querySelector('.explain[role="status"]').textContent.includes('দক্ষিণ-পূর্ব'))
  assert.equal(t.progressModel().count,2)
  click('years')
  click('paper:unseen')
  const [first,second]=doc.querySelectorAll('#paperOverview [data-action^="item:"]')
  first.click()
  click('choose:1')
  click('shift:1')
  assert.equal(t.state.paper.pinned,second.dataset.action.slice(5))
  click('home')
  click('plan')
  click('duration:30')
  doc.querySelector('#duration').requestSubmit()
  assert.equal(t.progressModel().count,3)
  t.state.activity[t.dayKey(t.dayAt(-1))]={sample:'new'}
  assert.equal(t.currentStreak(),2)
  t.state.activity[t.dayKey(t.dayAt(-3))]={other:'new'}
  assert.equal(t.currentStreak(),2)
  assert.equal(errors.length,0)
  console.log('PASS: full web pack, date goal, pace, streak, award, resume and conflict disclosure')
  w.close()
}
test().catch(e=>{console.error(e.message,e.stack.split('\n').slice(0,2));process.exitCode=1})
