// Publish only this allowlist. Personal study files, vault notes, local app data,
// signing files, Android packages and intermediate research stay off Pages.
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
const dest='docs'
fs.mkdirSync(dest,{recursive:true})
const main='app/src/main/assets/'
const publicPack='app/src/release/assets/'
const write=(name,contents)=>fs.writeFileSync(path.join(dest,name),contents)
const read=path=>fs.readFileSync(path,'utf8')
const assets=['index.html','app.css','app.js','reader.js','plan.js','icons.js','bank.js','checks.js','LUCIDE-LICENSE.txt']
assets.push(...["annual.png","studio.png","samir.ttf","latin.woff2","bengali.woff2","latin-license.txt","bengali-license.txt","studio.css","sittings.js","sittings-ui.js","study-pack.js"])
for (const file of assets) write(file,fs.readFileSync(main+file))
for (const file of ['previous.js','review.js']) {
  const data=read(publicPack+file)
  if(data.length>200) throw Error('Production pack must be empty')
  write(file,data)
}
for (const file of ['offline.js','site.webmanifest','nexus-192.png','nexus-512.png']){
  write(file,fs.readFileSync('web/'+file))
}
const studyBuild=process.argv.includes('--study')
const figures=studyBuild?require('./web-pack.cjs')({fs,write,read,crypto}):''
let html=read(main+'index.html')
  .replace("connect-src 'none';","connect-src 'self'; worker-src 'self'; manifest-src 'self';")
  .replace('</head>',`<meta name="theme-color" content="#f8f5fd">
<link rel="manifest" href="site.webmanifest">
<link rel="icon" href="nexus-192.png">
<script defer src="offline.js"></script>
</head>`)
  .replace('</body>','<footer id="offline-info" role="status"></footer>\n</body>')
if(studyBuild){
  html=html.replace('<script defer src="sittings.js"></script>', '<script defer src="sittings.js"></script>\n<script defer src="study-pack.js"></script>')
    .replace("connect-src 'self';","connect-src 'self' https://raw.githubusercontent.com;")
    .replace("img-src 'self' data:;", "img-src 'self' data: https://raw.githubusercontent.com;")
    .replace('<script defer src="reader.js"></script>','')
    .replace('<script defer src="plan.js"></script>','')
    .replace('<script defer src="app.js"></script>','<script defer src="study.js"></script>')
    .replace('<main id="body"></main>', '<main id="body"><div class="loadingCard">BCS Nexus<progress></progress></div></main><div id="pack-status" role="status"><span id="download-status">প্রশ্নপত্র লোড হচ্ছে…</span> <button id="photos" hidden></button></div>')
}
write('index.html',html)
write('study.html',html)
write('app.css',read(main+'app.css')+'\n#offline-info{position:relative;margin:-109px auto 0;text-align:center;font-size:12px;color:#605874;pointer-events:none}\n')
const files=[...assets,'study.html','previous.js','review.js','site.webmanifest','nexus-192.png','nexus-512.png','offline.js'].sort()
if(studyBuild) files.push('study.js','coverage.csv')
const hash=crypto.createHash('sha256')
for(const name of files)hash.update(fs.readFileSync(path.join(dest,name)))
hash.update(read('web/worker.template'))
const revision=hash.digest('hex').slice(0,14)
write('worker.js',read('web/worker.template').replace('__REVISION__',revision)
  .replace('__FIGURES__',JSON.stringify(figures)).replace('__FILES__',JSON.stringify(files)))
write('.nojekyll','')
const allow=new Set([...files,'.nojekyll','worker.js'])
for(const name of fs.readdirSync(dest)){
  if(allow.has(name))continue
  if(!studyBuild && ['study.js','coverage.csv'].includes(name))fs.unlinkSync(path.join(dest,name))
  else throw Error('Unexpected file in docs: '+name)
}
console.log('Web app',revision,'·',files.length,'offline files')
