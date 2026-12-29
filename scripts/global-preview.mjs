import fs from 'node:fs'
import {globalPage, nav} from '../src/global.mjs'
fs.rmSync('review',{recursive:true,force:true});fs.cpSync('dist','review',{recursive:true})
const models=JSON.parse(fs.readFileSync('data/global.json'))
for(const f of fs.readdirSync('review',{recursive:true}).map(x=>x.replaceAll('\\','/')).filter(x=>x.endsWith('index.html')&&!x.startsWith('admin/'))){
 const file='review/'+f
 fs.writeFileSync(file,nav(fs.readFileSync(file,'utf8')))
}
for(const key of ['',...models.map(m=>m.id.toLowerCase()+'/')]){
 const url='/global-catalogue/'+key
 fs.mkdirSync('review'+url,{recursive:true})
 fs.writeFileSync('review'+url+'index.html',globalPage(url,models,true))
}
fs.copyFileSync('data/global.json','review/local-global.json')
