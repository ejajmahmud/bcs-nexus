// Compile a self-contained study edition from the pinned inputs.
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
  read('app/src/main/assets/sittings.js'),read('app/src/main/assets/reader.js'), '({papers,scorable,externalReview})'].join('\n'))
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
// Material URLs contain their content hash. This avoids another download
// when the shell, an explanation, or one page of a paper changes.
const path=require('node:path')
const materials='docs/materials'
const expected=new Set()
const published=entries=>{
  const url=entries[0]
  const file=entries[1]
  const digest=entries[2]
  const hash=crypto.createHash('sha256').update(file).digest('hex')
  if(digest&&hash!==digest)throw Error('Incorrect study input '+url)
  if(!/^[a-zA-Z0-9_./-]+$/.test(url)||url.includes('..'))throw Error('Unsafe public filename')
  const dest=url.replace(/(\.[^.]+)$/, '-'+hash.slice(0,16)+'$1')
  const target=path.join(materials,dest)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  if(!fs.existsSync(target)||!fs.readFileSync(target).equals(file))fs.writeFileSync(target,file)
  expected.add(dest)
  return [dest,hash,file.length]
}
const exams=readObj('app/src/main/assets/sittings.js','sittings').exams
const bank=published(['questions.json',raw,meta.sha])
const pictures=meta.plates.map(([name])=>[name,...published([name,fs.readFileSync(parent+name)])])
const sheets=exams.flatMap(e=>e.pages.map(page=>{
  const name='facsimiles/'+page.name
  return [page.name,...published([name,fs.readFileSync(parent+name),page.sha])]
}))
if(expected.size!==1+pictures.length+sheets.length)throw Error('Duplicate public resource')
for(const name of fs.readdirSync(materials,{recursive:true})){
  const target=path.join(materials,name)
  if(fs.lstatSync(target).isDirectory()||expected.has(name.replaceAll('\\','/')))continue
  // Retire only stale files created by this builder.
  if(!/-[0-9a-f]{16}\.(?:png|jpg|webp|json)$/.test(name))throw Error('Unexpected study file: '+name)
  fs.unlinkSync(target)
}
write('study-pack.js','const mediaIndex = '+JSON.stringify({bank,pictures,sheets})+'\n')

write('coverage.csv',rows.join('\n')+'\n')
write('previous.js','const packManifest = '+JSON.stringify(meta)+'\n')
write('review.js',read(parent+'review.js'))
write('study.js',read('web/study-file.js')+'\n'+read('web/study.js'))
return 'materials/'
}
