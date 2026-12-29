import fs from "node:fs"
import assert from "node:assert/strict"
export async function testGlobal(owner,op,cat,sql){
const docs=JSON.parse(fs.readFileSync('data/global.json'))
const save=(fn,d,n=0,mode='draft')=>fn('select global_save($1,$2,$3) as n',d,n,mode)
const read=async()=> (await sql('select global_published() as docs'))[0].docs
await assert.rejects(save(op,docs[0]))
for(const d of docs)await save(cat,d)
assert.equal((await read()).length,0)
const doc={...docs[0],reviewed:true}
await assert.rejects(save(cat,doc,1,'publish'))
await assert.rejects(save(owner,doc,0))
await assert.rejects(save(owner,{...doc,price:1},1))
await save(owner,doc,1)
await save(owner,doc,2,'publish')
assert.equal((await read()).length,1)
await save(cat,{...doc,name:'Draft'},3)
assert.equal((await read())[0].name,doc.name)
await save(owner,doc,4,'withdraw')
assert.equal((await read()).length,0)
console.log('PASS global import, role checks, publication, draft isolation, stale revision, withdrawal')
}
