if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./worker.js').catch(()=>{
      document.querySelector('#offline-info').textContent='Offline cache unavailable on this browser.'
    })
  })
  navigator.serviceWorker.ready.then(()=>{
    const notice=document.querySelector('#offline-info')
    if(notice)notice.textContent='Offline ready · অফলাইনে পড়ুন'
  })
}
