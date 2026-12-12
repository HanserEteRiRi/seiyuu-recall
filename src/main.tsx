import {useState, useEffect, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Moon, Settings2, Sun} from 'lucide-react'
import {createSession,type Person} from './practice'
import {
  books, answered, createLibrary, initial, modes, parseBackup, readRound, resumeKey, retryMissed, storageKey,
  type Library,type Round,type State
} from './model'
import {Home, LibraryPage, pages, Stats, type Page, type Props} from './Pages'
import {Detail,ResumeDialog,Settings} from './Dialogs'
import {Quiz} from './Quiz'
import './style.css'
import './extra.css'

function App({lib,stored,warning}:{lib:Library,stored:State,warning:string}) {
  const [s,setS]=useState(stored)
  const [page,setPage]=useState<Page>('home')
  const [q,setQ]=useState<Round|null>(()=>readRound(lib))
  const [active,setActive]=useState(false)
  const [welcomeBack,setWelcomeBack]=useState(!!q)
  const [newRound,setNewRound]=useState<Round|null>(null)
  const [person,setPerson]=useState<Person|null>(null)
  const [settings,setSettings]=useState(false)
  const [message,tell]=useState(warning)
  const [now,setNow]=useState(Date.now)
  const answeredLock=useRef(false)
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return ()=>clearInterval(timer)
  },[])
  useEffect(()=>{
    if (message) {const timer=setTimeout(()=>tell(''),4200);return ()=>clearTimeout(timer)}
  },[message])
  useEffect(()=>{
    document.documentElement.dataset.theme=s.dark?'dark':'light'
  },[s.dark])
  const pool=lib.pools[s.book]
  const due=lib.pools.all.filter(p=>s.progress[p.id]?.due<=now).sort((a,b)=>s.progress[a.id].due-s.progress[b.id].due)
  function save(change:Partial<State>) {
    const state={...s,...change}
    try {localStorage.setItem(storageKey,JSON.stringify(state))}
    catch {tell('无法写入本地记录，请在设置里导出备份。')}
    setS(state)
  }
  function storeRound(round:Round|null) {
    setQ(round)
    try {
      if (round && round.index<round.cards.length) localStorage.setItem(resumeKey,JSON.stringify(round))
      else localStorage.removeItem(resumeKey)
    } catch {tell('无法保存这组练习，请检查剩余磁盘空间。')}
  }
  function go(to:Page) {
    setPage(to);setActive(false);setNow(Date.now());window.scrollTo(0,0)
  }
  function run(round:Round) {
    answeredLock.current=round.answers[round.index]!==undefined
    setWelcomeBack(false);setNewRound(null);storeRound(round);setActive(true);window.scrollTo(0,0)
  }
  function resume() {
    if (!q) return
    // Keep the exact question, options and feedback. A completed final answer can go straight to the recap.
    run(q.answers.length===q.cards.length ? {...q,index:q.cards.length} : q)
  }
  function start(candidates?:Person[],source:Round['source']='home') {
    const special=source!=='home'
    const poolUsed=special?lib.pools.all:pool
    const cards=source==='wrong'&&candidates?retryMissed(lib,s,candidates,Date.now()):
      createSession(poolUsed,special?'mix':s.mode,s.size,s.progress,Date.now(),candidates)
    if (!cards.length) {tell('当前条件下没有足够的有效选项，请试试混合练习。');return}
    const title=source==='wrong'?'错题重练':source==='favorite'?'收藏练习':source==='due'?'到期复习':books[s.book]+' · '+modes[s.mode]
    const round:Round={cards,book:special?'all':s.book,title,index:0,answers:[],source,mode:s.mode,size:s.size}
    if (q&&!active&&q.index<q.cards.length) setNewRound(round)
    else run(round)
  }
  function pick(id:string) {
    if (answeredLock.current || !q || q.answers.length!==q.index) return
    answeredLock.current=true
    const time=Date.now()
    const card=q.cards[q.index]
    const book=q.source==='wrong'?s.missed[card.person.id]?.book||q.book:q.book
    save(answered(s,card,id,book,time))
    storeRound({...q,answers:[...q.answers,id]})
    setNow(time)
  }
  function next() {
    if (!q || q.answers.length<=q.index) return
    answeredLock.current=false
    storeRound({...q,index:q.index+1})
    window.scrollTo(0,0)
  }
  function exit() {
    if (q&&q.index===q.cards.length) storeRound(null)
    go('home')
  }
  function again() {
    if (!q||q.source==='home') return start()
    const people=q.source==='favorite'?lib.pools.all.filter(p=>s.favorites.includes(p.id)):
      q.source==='due'?due:lib.pools.all.filter(p=>s.progress[p.id]?.wrong)
    if (people.length) start(people,q.source)
    else {exit();tell('已完成这项练习，可以开始新一组学习了。')}
  }
  function toggle(p:Person) {
    save({favorites:s.favorites.includes(p.id)?s.favorites.filter(id=>id!==p.id):[p.id,...s.favorites]})
  }
  const props:Props={s,lib,pool,now,due,save,go,start,toggle,detail:p=>setPerson(lib.byId.get(p.id)||p)}
  return <>
    <div className="topbar"><div className="wrap bar">
      <button className="brand" onClick={()=>go('home')}><img src="./mark.svg" alt=""/>不背声优</button>
      {!active&&<nav>{(Object.keys(pages) as (keyof typeof pages)[]).map(k=>{
        const [label,Icon]=pages[k]
        return <button className={page===k?'on':''} key={k} onClick={()=>go(k)}><Icon size={18}/>{label}</button>
      })}</nav>}
      <div className="actions">
        <button className="iconBtn" title={s.dark?'浅色模式':'深色模式'} onClick={()=>save({dark:!s.dark})}>{s.dark?<Sun size={20}/>:<Moon size={20}/>}</button>
        <button className="iconBtn" title="学习设置" onClick={()=>setSettings(true)}><Settings2 size={21}/></button>
      </div>
    </div></div>
    {active&&q ? <Quiz {...props} q={q} exit={exit} pick={pick} next={next} blocked={!!person||settings} retry={wrong=>start(wrong,'wrong')} again={again}/> :
      page==='home'? <Home {...props} settings={()=>setSettings(true)} resume={resume}
        same={!!q&&q.source==='home'&&q.book===s.book&&q.mode===s.mode&&q.size===s.size}
        pending={q&&q.index<q.cards.length?q:null}/> :
      page==='stats'?<Stats {...props}/> : <LibraryPage key={page} {...props} page={page}/>}
    {settings&&<Settings {...props} close={()=>setSettings(false)} restore={v=>{
      save(v);storeRound(null);setSettings(false);go('home');tell('已恢复学习记录')
    }}/>}
    {person&&<Detail p={person} s={s} toggle={toggle} close={()=>setPerson(null)}/>}
    {q&&(welcomeBack||newRound)&&<ResumeDialog round={q} resume={resume}
      close={()=>{setWelcomeBack(false);setNewRound(null)}}
      replace={newRound?()=>run(newRound):undefined}/>}
    {message&&<div className="toast" role="status">{message}</div>}
  </>
}

const root=createRoot(document.getElementById('root')!)
async function boot() {
  const response=await fetch('./data/catalog.json')
  if (!response.ok) throw Error('catalog')
  const lib=createLibrary(await response.json())
  let stored=initial, warning=''
  try {
    const raw=localStorage.getItem(storageKey)
    if (raw) stored=parseBackup(raw)
  } catch {warning='学习记录读取失败，可从设置中恢复备份。'}
  root.render(<App lib={lib} stored={stored} warning={warning}/>)
}
boot().catch(()=>root.render(<div className="empty"><h2>辞书读取失败</h2>
  <p>请检查本地数据，或重新打开应用。</p><button className="primary" onClick={()=>location.reload()}>重新加载</button></div>))
