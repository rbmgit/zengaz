const root=document.querySelector('.g27'), q=root.querySelector('input'),filter=root.querySelector('select'),dialog=root.querySelector('dialog')
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const rows=root.querySelectorAll('article').length?root.querySelectorAll('article'):root.querySelectorAll('.gc')
function run(){
 let n=0
 for(const r of rows){
 r.hidden=!norm(r.dataset.tags).includes(norm(q.value))||!!filter.value&&(r.dataset.cat||r.querySelector('.gline b')?.textContent)!==filter.value
 if(!r.hidden)n++
 }
 root.querySelector('#gempty').hidden=!!n
}
q.oninput=filter.onchange=run
root.querySelectorAll('.gphotos button').forEach(b=>b.onclick=()=>{
 const a=b.querySelector('img'),x=dialog.querySelector('img')
 x.src=a.src;x.alt=a.alt;dialog.querySelector('p').textContent=a.alt;dialog.showModal()
})
dialog.querySelector('button').onclick=()=>dialog.close()
