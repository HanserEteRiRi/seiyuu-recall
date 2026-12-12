import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const unify = s => s.normalize('NFKC').toLowerCase().replace(/[\s・·]/g,'')
// The archive lists cast credits without characters for these two actors.
const supplemental = {
  'bgm-104298': {name:'学生 B',work:'道口时间',url:'https://www.mau2.com/anime/fumikirijikan'},
  'bgm-103253': {name:'天使',work:'sin 七大罪',url:'https://thetv.jp/person/2000040687/'}
}
export function merge() {
  const index = new Map()
  for (const kind of ['base','series']) {
    const input = JSON.parse(readFileSync(`public/data/${kind}.json`, 'utf8'))
    for (const entry of input) {
      const p = index.get(entry.id) ?? { ...entry, roles: [] }
      if (!p.name || !p.id || !entry.roles.length) throw Error('无效条目 ' + entry.id)
      if (p.photo && !existsSync('public/' + p.photo)) p.photo = ''
      if (!p.photo && entry.photo && existsSync('public/' + entry.photo)) {
        p.photo = entry.photo
        p.imageUrl = entry.imageUrl
      }
      p.kana ||= entry.kana
      p.cn ||= entry.cn
      for (const role of entry.roles) {
        if (!role.name || !role.work) continue
        const repeat = p.roles.find(r => unify(r.name) === unify(role.name) && unify(r.work) === unify(role.work))
        if (!repeat || (repeat.book && role.book && repeat.book !== role.book)) p.roles.push(role)
        else if (role.book) repeat.book = role.book
      }
      index.set(p.id, p)
    }
  }
  const photos = new Map()
  for (const p of index.values()) {
    const extra = supplemental[p.id]
    if (extra && !p.roles.some(r=>r.work===extra.work&&r.name===extra.name)) p.roles.unshift(extra)
    if (!p.photo) continue
    if (!/^photos\/(base|series)\/[\w.-]+\.webp$/.test(p.photo)) throw Error(p.photo)
    const hash = createHash('sha256').update(readFileSync('public/' + p.photo)).digest('hex')
    if (photos.has(hash)) {
      console.warn('重复照片，跳过', p.name, photos.get(hash))
      p.photo = ''
    } else photos.set(hash, p.name)
  }
  return Array.from(index.values())
}
if (pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const people = merge()
  writeFileSync('public/data/catalog.json', JSON.stringify(people))
  console.log('名录',people.length,'照片',people.filter(p => p.photo).length,'角色关联',people.reduce((sum,p)=>sum+p.roles.length,0))
}
