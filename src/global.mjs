import {layout} from './render.mjs'
const base='/global-catalogue/', origin='https://zengaz.id'
const e=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const path=m=>base+m.id.toLowerCase()+'/'
const img=x=>'/assets/g27/'+Number(x)+'.webp'
const intro='Jelajahi berbagai model, desain, dan inovasi ZENGAZ dari seluruh dunia.'
const timeless=s=>String(s??'').replace(/\b2027\b/g,'').replace(/\s*\/\s*HLM\.\s*\d+/gi,'').replace(/\s{2,}/g,' ').trim()
const unique=a=>[...new Set(a.filter(Boolean))]
export const assets=m=>[m.image,...m.entries.flatMap(a=>a.images)]
export const nav=html=>html.replaceAll('<a href="/lookbook/">Lookbook</a>','<a href="/lookbook/">Lookbook</a><a href="'+base+'">Katalog Global</a>')
export const extend=(xml,ms)=>ms.length?xml.replace('</urlset>',[base,...ms.map(path)].map(u=>'<url><loc>'+origin+u+'</loc></url>').join('')+'</urlset>'):xml
const photo=(x,name,priority=false)=>`<img src="${img(x)}" alt="${e(name)}" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`
function card(m){
const tags=unique(m.entries.flatMap(a=>[a.pack,a.title,a.article]))
return `<a class="gc" href="${path(m)}" data-tags="${e([m.name,m.code,...tags].join(' '))}" data-cat="${e(m.category)}"><div>${photo(m.image,m.name)}</div><small>${e(m.code||m.category)} · ${m.entries.length} lembar</small><h3>${e(m.name)} ↗</h3></a>`
}
function entry(a,m){
const label=e(timeless(a.title)), first=a.images.length>=5&&a.page!==43
return `<article id="p${Number(a.page)}" data-tags="${e([a.pack,a.title,a.article].join(' '))}"><div><small>INTERNATIONAL COLLECTION</small><h2>${label}</h2><p>${e(a.caption)}</p>
${[["Kemasan",a.pack],["Ukuran",a.size],["Artikel",!a.warning&&a.article],["Isi",a.quantity&&a.quantity+' pcs'],["Inner",a.inner],["Karton",a.carton&&a.carton+' pcs']].map(([k,v])=>v?`<div class="gline"><span>${k}</span><b>${e(v)}</b></div>`:'').join('')}
${a.warning?'<p>Identitas atau rincian kemasan masih dalam verifikasi.</p>':''}</div>
<div class="gphotos">${a.images.map((x,i)=>`<button type="button" class="${i===0&&first?'gwide':''}" aria-label="Perbesar ${label} · ${i+1}">${photo(x,m.name+' — '+a.title+' · '+(i+1))}</button>`).join('')}</div></article>`
}
export function globalPage(url,ms,preview=false){
if(!ms.length)return null
const m=ms.find(x=>path(x)===url)
if(!m&&url!==base)return null
const title=m?timeless(m.seo||[m.name,m.code].filter(Boolean).join(' · ')):'Katalog Global ZENGAZ'
const description=timeless(m?.description||intro)
const picks=m?[m.image]:ms.slice().sort((a,b)=>([664,461,238, ...ms.map(x=>x.image)].indexOf(a.image)-[664,461,238, ...ms.map(x=>x.image)].indexOf(b.image))).slice(0,3).map(a=>a.image)
const data=m?m.entries:ms
const body=`<section class="g27"><div class="gbanner"><div><small>INTERNATIONAL COLLECTION</small><h1>${m?e(timeless(m.name)):'KATALOG<br>GLOBAL'}<em>.</em></h1><p>${e(description)}</p><a href="${m?base:'/collections/'}">${m?'← Semua model':'Jelajahi Koleksi Indonesia ↗'}</a></div><div class="gstage">${picks.map(x=>photo(x,ms.find(o=>o.image===x)?.name,true)).join('')}</div></div>
<div class="gbar"><h2>${m?'Detail & koleksi':'Jelajahi katalog'}</h2><input type="search" id="gsearch" placeholder="${m?'Seri, artikel, kemasan':'Model, kode, seri, artikel'}" aria-label="Cari katalog global">
<select aria-label="Filter katalog" id="gfilter"><option value="">${m?'Semua kemasan':'Semua kategori'}</option>${unique(data.map(a=>m?a.pack:a.category)).map(x=>'<option>'+e(x)+'</option>').join('')}</select></div>
<p id="gempty" hidden role="status">Tidak ada hasil. Coba kata lain atau hapus filter.</p>
${m?m.entries.map(a=>entry(a,m)).join(''):`<div class="ggrid">${ms.map(card).join('')}</div>`}
${m?`<div class="gfoot"><p>${intro}</p><a href="/collections/">Lihat koleksi Indonesia ↗</a></div><div class="ggrid">${ms.filter(x=>x!==m&&x.category===m.category).slice(0,4).map(card).join('')}</div>`:''}
<dialog id="gzoom" aria-label="Detail foto"><button type="button">Tutup ×</button><img alt=""><p></p></dialog></section>`
return nav(layout(title,body,url,{desc:description,noindex:preview,image:img(picks[0]),parent:m?[['Katalog Global',base]]:[],schema:[{'@type':m?'WebPage':'CollectionPage',name:title,url:origin+url}]})).replace('</head>','<link rel="stylesheet" href="/assets/global27.css"><script defer src="/assets/global27.js"></script></head>')
}
