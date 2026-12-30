// Node 22+. Regenerate the inventory with node tests/check.cjs --inventory.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const dir = 'app/src/main/assets/'
const read = name => fs.readFileSync((['previous.js','review.js'].includes(name)?'app/src/release/assets/':dir)+name, 'utf8')
const {questions, lessons, sources, subjects} = vm.runInNewContext(read('bank.js')+'\n;({questions,lessons,sources,subjects})')
const ids = new Set()
const count = {}
for(const q of questions){
  assert(!ids.has(q.id), q.id)
  ids.add(q.id)
  assert.equal(q.id,q.cycle+'.'+q.position)
  assert(new URL(sources[q.cycle]).protocol==='https:', q.id)
  if(q.ref) assert.equal(new URL(sources[q.ref]).protocol,'https:',q.id)
  assert(subjects[q.subject] && q.prompt && q.why && q.answer,q.id)
  assert.equal(new Set(q.choices.map(v=>v.trim().normalize())).size,4,q.id)
  assert(q.choices.includes(q.answer))
  count[q.cycle]=(count[q.cycle]||0)+1
}
assert.equal(new Set(lessons.map(l=>l.title)).size,lessons.length)
for(const note of lessons){
  assert(subjects[note.subject] && note.title && note.concept && note.example && note.tip,note.id)
  if(note.link)assert(ids.has(note.link),note.title)
}
for(const s of Object.keys(subjects)) assert(lessons.some(l=>l.subject===s),s)
const manifest=fs.readFileSync('app/src/main/AndroidManifest.xml','utf8')
assert(!manifest.includes('android.permission.INTERNET'))
const java=fs.readFileSync('app/src/main/java/com/bcsnexus/app/MainActivity.java','utf8')
for(const [,file] of read('index.html').matchAll(/(?:src|href)="(?!https:)([^"]+)"/g)){
  assert(java.includes('"'+file+'"'),file)
  assert(read(file).length>0)
}
// Check each adapted problem using its actual inputs. Compare with the displayed answer,
// independent of the explanation and answer ordering. No official-key inference.
const primes = (lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>i+lo)
  .filter(v=>{for(let i=2;i*i<=v;i++)if(v%i===0)return false;return v>1})
const checks = {
  '35.11':Math.log(1/9)/Math.log(3),'35.14':13*12*11/6,'40.8':0.1*0.01*0.001,
  '40.12':6*5*4/12,'40.13':(558-450)/(450*.06),'43.11':'1/2','43.13':64-12,
  '43.14':180/3+'°','45.6':'1/3','45.12':'{4,8}','48.7':6**2,'48.8':2+(4-2)*3,
  '48.10':'4/9','48.11':3*4*5*1000,'49.10':5/5,'50.10':'π/6',
  '11.1':-9+6,'21.1':'33⅓%','21.4':90*360/60+'°','22.1':(650+820)/2,'22.2':7*5,
  '22.3':[3,7,10].map(n=>n*60/20).join(', '),'24.2':primes(3,31).length,'24.4':13+8,
  '26.1':Math.round(Math.sqrt(3)**2-2),'26.2':12*3/9,'26.4':Math.round(1/(1/12-1/20)),
  '27.1':14+2*2,'27.4':9*12/12,'28.1':9,'28.3':10*.3/.1,'28.4':30/.5+10,
  '29.1':primes(10,60).filter(n=>n%10===9).reduce((a,b)=>a+b),'29.2':Math.round(100*(1-.8*.85))+'%',
  '29.4':10000-9999,'30.1':72-2,'30.3':(301+381)/2,'31.1':20*21/2,'31.3':'(4, −3)',
  '32.1':14**2/2,'32.3':3*180-180+'°','33.4':55*48*30/(5*4*1.5),
  '34.3':2**3-3*2*(4-4)/2,'35.1':384*10,'35.2':18/12*100+'%','35.3':11*7700/275,
  '36.1':8/2*100+'%','36.2':21*(1+81)/2,'37.1':7*100/5+'%','37.3':(100/8-10)*10+'%',
  '39.8':4*360/12+'°','40.2':120*3/4*4/5,'41.1':Math.round(800*1.1**2),
  '41.4':'4/33','42.1':(1+49)/2,'42.2':'2/5','43.5':Math.round(10000*(1+.2/2)**4),
  '43.7':'log₂'+3**2*5,'43.9':(1+Math.sqrt(1+8*300))/2,'44.1':100-50+'%',
  '44.2':Math.sqrt(18*72),'44.3':1-1,'44.4':2**2,'44.5':Math.log10(25*36/9),
  '44.6':13+21,'44.7':14+5,'44.8':360/(180-168),'44.9':(180-48)+'°',
  '44.10':'5/6','44.11':2,'44.13':'1/2','44.14':[-5+7,-5+14].join(', '),
  '45.1':70**2/2450,'45.2':800/.16,'45.3':Math.round(5000*(1.1**3-1.3)),
  '45.8':11**2-10**2+'π','45.10':'√3','45.11':(2-1)/2,'45.13':4**3,'45.15':3**3-3*3,
  '46.32':400*1.05**2,'46.35':5*2+4,'46.36':'(3,6)','46.39':Math.floor(1000/30)-Math.floor(1000/240),
  '46.40':2*2*(6+2)+'π','46.41':180-28-62+'°','46.42':4**2/2+'π','46.43':120/2,
  '46.45':'5/7','46.49':[...'BEST'].reduce((t,c)=>t+2*(c.charCodeAt(0)-64),0),'46.60':15+2,
  '46.89':parseInt('24',8).toString(2),'47.122':30*4,'47.146':1/4+' ns',
  '47.154':parseInt('11001011',2),'47.162':Math.round((1.1**2-1)*100)+'%',
  '47.163':(100*1.1**5-150).toFixed(2)+' টাকা','47.166':-(5*27-2*9+3),'47.167':81/3,
  '47.168':'3√2','47.169':'1/'+3**6,'47.170':2**2/2+'π','47.171':8*8/(4*4/4),
  '47.173':22*21/2,'47.175':'10/21','48.1':200*.75*.8,'48.2':'9/16','48.3':'log '+2**8,
  '48.5':1+1,'49.1':'2√6','49.3':2**3,'49.4':'1/2','49.5':180*2/6+'°',
  '50.1':8**2/4+'√3','50.3':[2,3,4,7].reduce((sum,x)=>sum+Math.abs(x-4),0)/4,
  '50.4':'−2/3','50.6':'8/5','50.7':'−1/8','50.8':1+Math.log2(64),
  '51.6':'{1}','51.10':3+2,'51.16':(40-4*3)/2,'51.28':8/2+6
}
const normal = value => String(value).replaceAll('−','-').replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-2534))
for(const [id,value] of Object.entries(checks)){
  const answer=normal(questions.find(q=>q.id===id).answer)
  if(typeof value==='number') assert(Math.abs(Number(answer)-value)<1e-10,id)
  else assert.equal(answer,normal(value),id)
}
console.log(questions.length,'items,',lessons.length,'notes,',Object.keys(count).length,'cycles,',Object.keys(checks).length,'solution checks')
if(process.argv.includes('--inventory')){
  fs.writeFileSync(dir+'checks.js','// Generated by tests/check.cjs --inventory\nconst testedIds = new Set('+JSON.stringify(Object.keys(checks))+')\n')
  const rows=['cycle,section,adapted_items,official_keys_verified,scope,question_reference']
  for(let cycle=1;cycle<=Math.max(...Object.keys(count));cycle++){
    const n=count[cycle]||0
    const special = [12,14,16,19,23,26,32,39,42,48,49,51].includes(cycle)
    const stage = !n?'unresolved':cycle===24?'cancelled set':special?'special MCQ':'prelim selection'
    rows.push([cycle,stage,n,0,n?'partial':'inventory pending',sources[cycle]||''].join(','))
  }
  fs.writeFileSync('09-Offline-Pack.csv',rows.join('\n')+'\n')
}
