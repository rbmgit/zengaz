import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {assets,extend,globalPage} from '../src/global.mjs'
import {onRequest} from '../functions/[[path]].js'
const ms=JSON.parse(fs.readFileSync('data/global.json'))
const ps=JSON.parse(fs.readFileSync('data/products.json'))
test('Global sources, paths and assets',()=>{
 assert.equal(new Set(ms.flatMap(m=>m.entries.map(x=>x.page))).size,86)
 assert.equal(new Set(ms.map(m=>m.id.toLowerCase())).size,ms.length)
 for(const m of ms){
  const path='/global-catalogue/'+m.id.toLowerCase()+'/'
  const page=globalPage(path,ms)
  assert.ok(page.includes('https://zengaz.id'+path))
  assert.doesNotMatch(page,/"@type":"Offer"|data-add=/)
  for(const x of assets(m))assert.ok(fs.existsSync('public/assets/g27/'+x+'.webp'))
 }
 assert.equal(extend('a',[]),'a')
})
test('Global public language is timeless and clearly reference-only',()=>{
 const page=globalPage('/global-catalogue/',ms)
 assert.match(page,/INTERNATIONAL COLLECTION/)
 assert.match(page,/KATALOG<br>GLOBAL/)
 assert.match(page,/Jelajahi berbagai model, desain, dan inovasi ZENGAZ dari seluruh dunia\./)
 assert.match(page,/Jelajahi Koleksi Indonesia/)
 assert.doesNotMatch(page,/2027|GLOBAL EDITION|2027 \/ HLM\./)
})
test('Worker gates draft content, canonical URLs and scoped media',async t=>{
 const env={SUPABASE_URL:'https://local.invalid',SUPABASE_PUBLISHABLE_KEY:'fixture',INDEX_PUBLIC:'true'}
 const get=path=>onRequest({request:new Request('https://zengaz.id'+path),env,next:()=>new Response('test')})
 t.mock.method(globalThis,'fetch',async u=>Response.json(u.endsWith('/global_published')?[ms[0]]:ps))
 assert.equal((await get('/global-catalogue/')).status,404)
 assert.equal((await get('/assets/g27/238.webp')).status,404)
 env.GLOBAL_PUBLIC='true'
 assert.equal((await get('/global-catalogue/zl-29/')).status,200)
 assert.equal((await get('/global-catalogue/zl-12/')).status,404)
 assert.equal((await get('/assets/g27/238.webp')).status,200)
 assert.equal((await get('/assets/g27/664.webp')).status,404)
 const xml=await(await get('/sitemap.xml')).text()
 assert.ok(xml.includes('/global-catalogue/zl-29/')&&!xml.includes('/global-catalogue/zl-12/'))
})
