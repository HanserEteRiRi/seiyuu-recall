import {createSession, updateProgress, type Card, type Mode, type Person, type Progress} from './practice.ts'

export const books = {
  common: '常见女声优', all: '所有女声优', imas: '偶像大师', lovelive: 'Love Live!', bandori: 'BanG Dream!'
}
export type Book = keyof typeof books
export const bookKeys = Object.keys(books) as Book[]
export const modes = {
  mix:'混合练习', 'name-photo':'看名字选照片', 'photo-name':'看照片选名字',
  'role-name':'看角色选声优', 'name-role':'看声优选角色'
}
export type Choice = keyof typeof modes
export const choices = Object.keys(modes) as Choice[]
export const sizes = [5,10,15,20,30,50]
export const display = (p:Person) => p.cn || p.name
export const rate = (n:number,total:number) => total ? Math.round(n / total * 100) + '%' : '—'
export const norm = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[\s·・!！]/g,'')
export const dateKey = (date: Date) => [date.getFullYear(),date.getMonth()+1,date.getDate()].map(v => String(v).padStart(2,'0')).join('-')
export function offsetDay(time:number, n:number) {
  const day = new Date(time)
  day.setDate(day.getDate()+n)
  return day
}
export type Count = {n:number, hit:number}
export type State = {
  version:1, book:Book, mode:Choice, size:number, goal:number, dark:boolean, favorites:string[],
  progress:Record<string,Progress>, days:Record<string,Count>, modes:Partial<Record<Mode,Count>>,
  missed:Record<string,{mode: Mode,book:Book,role?:string,work?:string}>
}
export const initial:State = {
  version:1,book:'common',mode:'mix',size:10,goal:20,dark:false,favorites:[],progress:{},days:{},modes:{},missed:{}
}
export const storageKey = 'seiyuu-study-v1'
export const resumeKey = 'seiyuu-session-v1'
export function parseBackup(raw:string):State {
  const v = JSON.parse(raw)
  const bad = () => {throw Error('备份内容不完整或版本不匹配')}
  const int = (x:unknown) => typeof x==='number' && Number.isSafeInteger(x) && x>=0
  const id = (x:unknown) => typeof x==='string' && /^bgm-\d+$/.test(x)
  const record = (x:unknown) => !!x && typeof x === 'object' && !Array.isArray(x)
  const count = (x:Count) => x && int(x.n) && int(x.hit) && x.hit<=x.n
  if (v?.version!==1 || !bookKeys.includes(v.book) || !choices.includes(v.mode) ||
      !sizes.includes(v.size) || !int(v.goal) || v.goal<1 || v.goal>999 || typeof v.dark!=='boolean' ||
      !Array.isArray(v.favorites) || !v.favorites.every(id) ||
      ![v.progress,v.days,v.modes,v.missed].every(record)) bad()
  for (const [key,p] of Object.entries<Progress>(v.progress))
    if (!id(key) || !p || ![p.seen,p.correct,p.last,p.due,p.streak].every(int) ||
        p.correct>p.seen || typeof p.wrong!=='boolean') bad()
  for (const [key,c] of Object.entries<Count>(v.days))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !count(c)) bad()
  for (const [key,c] of Object.entries<Count>(v.modes))
    if (!choices.slice(1).includes(key as Mode) || !count(c)) bad()
  for (const [key,m] of Object.entries<State['missed'][string]>(v.missed))
    if (!id(key) || !m || !choices.slice(1).includes(m.mode) || !bookKeys.includes(m.book) ||
        [m.role,m.work].some(s=>s!==undefined && typeof s!=='string')) bad()
  return v
}

export function createLibrary(people:Person[]) {
  const byId = new Map(people.map(p => [p.id,p]))
  const search = new Map(people.map(p => [p.id,norm([p.name,p.cn,p.kana,...p.roles.flatMap(r=>[r.name,r.work])].join('|'))]))
  const pools = Object.fromEntries(bookKeys.map(book => [book,
    book==='all' ? people : book==='common' ? people.filter(p=>p.common) :
      people.flatMap(p => {
        const roles = p.roles.filter(r=>r.book===book)
        return roles.length ? [{...p,roles}] : []
      })
  ])) as Record<Book,Person[]>
  return {byId,pools,search}
}
export type Library = ReturnType<typeof createLibrary>
export function continuous(days:State['days'],time:number) {
  let i = days[dateKey(new Date(time))]?.n ? 0 : 1
  let n = 0
  while (days[dateKey(offsetDay(time,-i++))]?.n) n++
  return n
}
export function answered(s:State,card:Card,option:string,book:Book,time:number):State {
  const id=card.person.id, hit = card.correctId===option, day=dateKey(new Date(time))
  const bump=(c?:Count)=>({n:(c?.n||0)+1,hit:(c?.hit||0)+Number(hit)})
  const missed={...s.missed}
  if (hit) delete missed[id]
  else missed[id]={mode:card.mode,book,role:card.role?.name,work:card.role?.work}
  return {...s,missed,progress:{...s.progress,[id]:updateProgress(s.progress[id],hit,time)},
    days:{...s.days,[day]:bump(s.days[day])}, modes:{...s.modes,[card.mode]:bump(s.modes[card.mode])}}
}
export type Round = {
  cards:Card[], book:Book, title:string, index:number, answers:string[],
  source:'home'|'favorite'|'due'|'wrong',mode:Choice,size:number
}
export function readRound(lib:Library, read:()=>string|null=()=>localStorage.getItem(resumeKey)):Round|null {
  try {
    const q:Round = JSON.parse(read()||'null')
    if (!Array.isArray(q?.cards) || !Number.isInteger(q.index) || !q.cards[q.index] ||
        !Array.isArray(q.answers) || ![q.index,q.index+1].includes(q.answers.length) ||
        !bookKeys.includes(q.book) || !choices.includes(q.mode) || typeof q.title!=='string') return null
    for (const [i,c] of q.cards.entries()) {
      const p=lib.byId.get(c.person.id)
      if (!p || c.correctId!==p.id || !choices.slice(1).includes(c.mode) ||
          !Array.isArray(c.options) || c.options.length!==4 ||
          !c.options.some(o=>o.id===c.correctId) ||
          (i<q.answers.length && q.answers[i]!=='skip' && !c.options.some(o=>o.id===q.answers[i]))) return null
      for (const option of c.options) {
        const actor=lib.byId.get(option.id)
        if (!actor || (c.mode==='name-photo' && !actor.photo)) return null
        if (c.mode==='name-photo') option.photo=actor.photo
      }
      if (c.mode==='photo-name' && !p.photo) return null
      c.person.photo=p.photo
    }
    return q
  } catch { /* Discard a stale round without affecting the study history. */ }
  return null
}

// Retain the missed direction and role, reshuffling distractors on each attempt.
export function retryMissed(lib:Library,s:State,candidates:Person[],now:number) {
  const result:Card[] = []
  const groups = new Map<string,Person[]>()
  const chosen = [...candidates].sort((a,b)=>s.progress[a.id].last-s.progress[b.id].last).slice(0,s.size)
  for (const p of chosen) {
    const miss=s.missed[p.id]
    const key=(miss?.book||'all')+'|'+(miss?.mode||'mix')
    groups.set(key,[...(groups.get(key)||[]),p])
  }
  for (const [key,people] of groups) {
    const [book,mode]=key.split('|') as [Book,Choice]
    result.push(...createSession(lib.pools[book],mode,s.size,s.progress,now,people,Math.random,s.missed))
  }
  const missing=chosen.filter(p=>!result.some(c=>c.person.id===p.id))
  if (missing.length) result.push(...createSession(lib.pools.all,'mix',s.size,s.progress,now,missing))
  return result
}
