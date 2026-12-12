import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {merge} from '../tools/merge.mjs'
import {createSession,type Person} from '../src/practice.ts'
import {books,bookKeys,choices,createLibrary,initial,answered,parseBackup,retryMissed,continuous,dateKey,offsetDay,readRound} from '../src/model.ts'

const lib=createLibrary(merge() as Person[])
const now=new Date(2026,11,12,21).getTime()
test('离线资料按人物 ID 关联，经历按年份排序并保留外部出处',()=>{
  const data=JSON.parse(readFileSync('public/data/profiles.json','utf8'))
  assert.equal(Object.keys(data).length,lib.byId.size)
  let entries=0
  for (const id of lib.byId.keys()) {
    const {facts,career}=data[id]
    assert.ok(facts.length>0)
    assert.ok(Array.isArray(career)&&career.length>0,id)
    for (const [k,v] of facts) assert.ok(k.trim() && v.trim())
    let year=0
    for (const event of career) {
      assert.match(event.year,/^(19|20)\d\d$/)
      assert.ok(+event.year>=year)
      assert.ok(event.text.trim())
      assert.equal(new URL(event.url).protocol,'https:')
      year=+event.year
      entries++
    }
  }
  assert.ok(entries>=10000)
  const yui=data['bgm-4703']
  assert.equal(Object.fromEntries(yui.facts)['生日'],'1986年1月19日')
  assert.ok(yui.career.some((e:{text:string})=>e.text.includes('出道')))
})
test('重开后恢复原有题序、选项和答题状态，忽略损坏或已结算的题组',()=>{
  const cards=createSession(lib.pools.common,'mix',5,{},now)
  const q={cards,book:'common',mode:'mix',source:'home',title:'常见女声优 · 混合练习',size:5,index:1,answers:['skip']}
  const read=(x:unknown)=>readRound(lib,()=>JSON.stringify(x))
  assert.deepEqual(read(q),q)
  const after={...q,answers:['skip',q.cards[1].correctId]}
  assert.deepEqual(read(after),after)
  assert.equal(read({...q,answers:['bad-id']}),null)
  assert.equal(read({...q,index:3}),null)
  assert.equal(read({...q,index:5}),null)
  assert.equal(readRound(lib,()=>'{incomplete'),null)
})
test('离线资源、来源和名录关联完整',()=>{
  const all=lib.pools.all
  assert.ok(all.length>=3000)
  assert.equal(all.length,new Set(all.map(p=>p.id)).size)
  for (const p of all) {
    assert.ok(p.name&&p.roles.length&&p.url.startsWith('https://bgm.tv/person/'))
    if (p.photo) {
      assert.ok(existsSync('public/'+p.photo),p.name)
      assert.equal(readFileSync('public/'+p.photo).toString('ascii',8,12),'WEBP')
      assert.ok(p.imageUrl?.startsWith('https:'),p.name)
    }
    for(const r of p.roles)assert.ok(r.name&&r.work)
  }
  for(const k of bookKeys) if(k!=='all') assert.ok(lib.pools[k].every(p=>!!p.photo),books[k])
})
for (const book of bookKeys) {
  test(books[book]+' 可生成全部题型，每题四个不同选项且一个正确答案',()=>{
    const pool=lib.pools[book]
    const people=new Map(pool.map(p=>[p.id,p]))
    const owners=new Map<string,Set<string>>()
    for (const p of pool) for (const r of p.roles) {
      const k=r.work+'-'+r.name
      if (!owners.has(k)) owners.set(k,new Set())
      owners.get(k)!.add(p.id)
    }
    for (const mode of choices) {
      const q=createSession(pool,mode,mode==='mix'?pool.length:20,{},now)
      assert.equal(q.length,mode==='mix'?pool.length:20)
      assert.equal(new Set(q.map(c=>c.person.id)).size,q.length)
      if (mode==='mix') assert.equal(new Set(q.map(c=>c.mode)).size,4)
      for (const c of q) {
        const opts=c.options
        assert.equal(opts.length,4)
        assert.equal(new Set(opts.map(o=>o.photo||o.label+'|'+o.sub)).size,4)
        assert.equal(opts.filter(o=>o.id===c.correctId).length,1)
        if (c.mode==='name-photo') assert.ok(opts.every(o=>o.photo&&o.photo===people.get(o.id)?.photo))
        if (c.mode==='photo-name') assert.ok(c.person.photo)
        if (c.mode.includes('role')) {
          assert.ok(c.role)
          const cast=owners.get(c.role.work+'-'+c.role.name)!
          assert.ok(cast.has(c.correctId))
          assert.ok(!c.role.name.startsWith('参与配音'))
          if (c.mode==='role-name') assert.deepEqual(opts.filter(o=>cast.has(o.id)).map(o=>o.id),[c.correctId])
          if (!['common','all'].includes(book)) assert.equal(c.role.book,book)
          if (c.mode==='name-role') for(const o of opts) assert.equal(owners.get(o.sub+'-'+o.label)!.has(c.correctId),o.id===c.correctId)
        }
      }
    }
  })
}
test('错题重练保留原角色和方向，恢复记录后答对即移出',()=>{
  const pool=lib.pools.lovelive
  const q=createSession(pool,'name-role',1,{},now)[0]
  const s=answered(initial,q,'skip','lovelive',now)
  const restored=parseBackup(JSON.stringify(s))
  const [card]=retryMissed(lib,restored,[q.person],now+1)
  assert.equal(card.person.id,q.person.id)
  assert.deepEqual(card.role,q.role)
  assert.equal(card.mode,q.mode)
  const fixed=answered(restored,card,card.correctId,'lovelive',now+1000)
  assert.equal(fixed.progress[q.person.id].wrong,false)
  assert.deepEqual(fixed.missed,{})
  assert.deepEqual(fixed.days[dateKey(new Date(now))],{n:2,hit:1})
  assert.equal(continuous(fixed.days,now),1)
  assert.equal(continuous(fixed.days,+offsetDay(now,1)),1)
  assert.equal(continuous(fixed.days,+offsetDay(now,2)),0)
  assert.throws(()=>parseBackup('{}'))
  assert.throws(()=>parseBackup(JSON.stringify({...fixed,size:-1})))
})
