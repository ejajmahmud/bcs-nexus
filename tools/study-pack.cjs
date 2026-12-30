// A personal installation file is a fixed concatenation of the reviewed inputs.
// No filenames, metadata, HTML or JS supplied by an imported file are executed.
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm')
const root='app/src/main/assets/', personal='app/src/debug/assets/'
const set=vm.runInNewContext(fs.readFileSync(root+'sittings.js','utf8')+';sittings')
const bundle=vm.runInNewContext(fs.readFileSync('docs/previous.js','utf8')+';packManifest')
const readFile=f=>fs.readFileSync(f)
const blocks=[['build/study-input.json',bundle.sha],
 ...bundle.plates.map(([name])=>[personal+name]),
 ...set.exams.flatMap(x=>x.pages.map(p=>[personal+'facsimiles/'+p.name,p.sha]))]
const hashes=[],bytes=[]
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const archive='BCS-Nexus.bcspack'
const fd=fs.openSync(archive,'w')
try {
  for(const [file,expected] of blocks){
    const data=readFile(file),digest=hash(data)
    if(expected && expected!==digest)throw Error('Wrong content '+file)
    bytes.push(data.length)
    hashes.push(digest)
    if(fs.writeSync(fd,data)!==data.length)throw Error('Incomplete archive')
  }
}finally {fs.closeSync(fd)}
const b=readFile(archive)
if(b.length!==bytes.reduce((x,y)=>x+y,0))throw Error('Missing bytes')
const id=hash(b)
fs.writeFileSync(root+'study-pack.js','const personalPack='+JSON.stringify({id,bytes})+'\n')
console.log(archive,b.length,hashes.length,id)
