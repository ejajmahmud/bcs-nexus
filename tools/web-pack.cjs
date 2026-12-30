// Compile metadata only, never the question text or third-party explanations.
module.exports=function ({fs,write,read,crypto}){
const vm=require('node:vm')
const readObj=(file,name)=>vm.runInNewContext(read(file)+'\n;'+name)
const parent='app/src/debug/assets/'
const imported=readObj(parent+'previous.js','pastBank')
const root='https://raw.githubusercontent.com/'+imported.repo.split('github.com/')[1]+'/'+imported.revision+'/'
const meta={repo:imported.repo,revision:imported.revision,host:root,sha:imported.dataSha256,
  count:imported.records.length,exams:imported.exams,terms:imported.license,
  subjects:[],supplements:{},flags:{},plates:[]}
const raw=fs.readFileSync(process.argv.find(x=>x.endsWith('input.json'))||'build/study-input.json')
if(crypto.createHash('sha256').update(raw).digest('hex')!==meta.sha)throw Error('Source digest mismatch')
const byArchive=new Map(imported.records.map(q=>[q.id,q]))
const unique=new Map()
for(const q of JSON.parse(raw).questions){
  const item=byArchive.get(Number(q.exam_slug.slice(0,2))+'.'+q.question_number)
  meta.subjects[q.subject_id-1]=item.s
  if(item.bn)meta.supplements[item.id]=item.bn
  if(item.flags.length)meta.flags[item.id]=item.flags
  for(const [names,files] of [[q.question_image_paths,item.img],[q.solve_note_image_paths,item.sol]]){
    for(let i=0;i<names.length;i++){
      if(!names[i].startsWith('images/')||names[i].includes('..'))throw Error('Invalid figure name')
      unique.set(files[i],names[i])
    }
  }
}
meta.plates=[...unique]
if(meta.plates.length!==799||meta.count!==5350)throw Error('Inventory mismatch')
const archive=vm.runInNewContext([read(parent+'previous.js'),read(parent+'review.js'),
  read('app/src/main/assets/reader.js'), '({papers,scorable,externalReview})'].join('\n'))
const rows=['BCS,Transcriptions,Source key missing,Two sources agree,Keys conflict,Scored,Diagram-only explanation,Bangla supplements']
for(const exam of imported.exams){
  const records=archive.papers.filter(q=>q.y===exam.y)
  if(records.length!==exam.size || new Set(records.map(q=>q.n)).size!==exam.size)throw Error('Bad sitting '+exam.y)
  const count=predicate=>records.filter(predicate).length
  const outcome=q=>archive.externalReview.outcomes[q.id]?.[0]
  rows.push([exam.y,records.length,count(q=>q.k<0),count(q=>outcome(q)==='agree'),
    count(q=>outcome(q)==='conflict'),count(archive.scorable),
    count(q=>q.sol.length&&!q.e&&!q.bn),count(q=>q.bn)].join(','))
}
write('coverage.csv',rows.join('\n')+'\n')
write('previous.js','const packManifest = '+JSON.stringify(meta)+'\n')
write('review.js',read(parent+'review.js'))
write('study.js',read('web/study-file.js')+'\n'+read('web/study.js'))
return root+'images/'
}
