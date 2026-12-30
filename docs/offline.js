if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./worker.js').catch(()=>{
      document.querySelector('#offline-info').textContent='Offline cache unavailable on this browser.'
    })
  })
  navigator.serviceWorker.ready.then(()=>{
    const notice=document.querySelector('#offline-info')
    if(notice)notice.textContent=document.querySelector('#photos')?'App cached · অ্যাপ সংরক্ষিত':'Offline ready · অফলাইনে পড়ুন'
  })
}

// The previous worker used cached navigations. Swap editions once the new shell
// is fully installed, never reload while a learner is writing or answering.
if('serviceWorker' in navigator){
  const hasController=!!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hasController)return
    const status=document.querySelector('#pack-status')
    if(!status||status.querySelector('#updatePage'))return
    const apply=document.createElement('button')
    apply.id='updatePage'
    apply.textContent='Update available · Refresh'
    apply.onclick=()=>location.reload()
    status.appendChild(apply)
  })
}
