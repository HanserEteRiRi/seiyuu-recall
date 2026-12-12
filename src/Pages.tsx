import {useMemo, useState} from 'react'
import {
  ArrowRight, ArrowLeftRight, BookOpen, ChartColumn, Check, ChevronRight, Clock3, Flame,
  Guitar, Heart, History, LibraryBig, MicVocal, NotebookTabs, PencilLine, RotateCw, Search,
  Shuffle, Sparkles, Star, UserRound, X, AudioLines, Disc3, ChevronDown, Headphones
} from 'lucide-react'
import { ModeArt } from './Art'
import {
  books, bookKeys, modes, choices, sizes, display, rate, continuous, norm, dateKey, offsetDay,
  type Book, type Library, type State, type Round
} from './model'
import type {Person, Mode} from './practice'

export const pages = {
  home: ['学习',Headphones], books:['辞书',LibraryBig], wrong:['错题本',NotebookTabs],
  favorite:['收藏',Heart], stats:['统计',ChartColumn]
} as const
export type Page = keyof typeof pages | 'due'
export type Props = {
  s: State, lib: Library, pool:Person[], now:number, due:Person[],
  save: (v:Partial<State>)=>void, go:(page:Page)=>void, detail:(p:Person)=>void,
  start:(people?:Person[],source?:'home'|'favorite'|'due'|'wrong')=>void, toggle:(p:Person)=>void
}
export function Photo({p}:{p:Person}) {
  return p.photo ? <img className="photo" src={p.photo} loading="lazy" alt={display(p)}/> :
    <span className="noPhoto"><UserRound size={32}/></span>
}
export function HeartButton({liked,toggle}:{liked:boolean,toggle:()=>void}) {
  return <button className={'iconBtn heart'+(liked?' liked':'')} aria-pressed={liked} title={liked?'取消收藏':'收藏声优'}
    aria-label={liked?'取消收藏':'收藏声优'} onClick={toggle}><Heart size={19} fill={liked?'currentColor':'none'}/></button>
}
export function Ring({n,total,label}:{n:number,total:number,label?:string}) {
  const frac=total ? Math.min(n/total,1):0
  return <div className="ring">
    <svg viewBox="0 0 116 116"><circle cx="58" cy="58" r="51"/><circle cx="58" cy="58" r="51" pathLength="100" style={{strokeDasharray:frac*100+' 100',opacity:frac?1:0}}/></svg>
    <div><strong>{label||n}</strong><span>{label?'正确率':'/ '+total+' 题'}</span></div>
  </div>
}
export function Home({s,pool,due,save,go,detail,start,now,settings,resume,pending,same}:Props & {
  settings:()=>void, resume:()=>void,pending:Round|null,same:boolean
}) {
  const resumeLabel = pending && pending.answers.length===pending.cards.length ? '查看结果' : '继续练习'
  const learned=pool.filter(p=>s.progress[p.id]?.seen).length
  const today=s.days[dateKey(new Date(now))]||{n:0,hit:0}
  const [batch,setBatch] = useState(0)
  const photos = pool.filter(p=>p.photo)
  const preview = Array.from({length:7},(_,i)=>photos[(batch*7+i)%photos.length]).filter(Boolean)
  return <main className="home wrap">
    <div className="dash">
      <section className="hero">
        <button className="switch" onClick={()=>go('books')}><BookOpen size={17}/>当前辞书<span/><ArrowLeftRight size={14}/>切换</button>
        <h1>{books[s.book]}</h1>
        <div className="learned"><div><span>学习进度</span><b>{learned} <em>/ {pool.length} 人</em></b></div>
          <div className="rail"><i style={{width:learned/pool.length*100+'%'}}/></div></div>
        <button className="primary begin" title={pending&&same?pending.title:undefined} onClick={pending&&same?resume:()=>start()}>
          {pending&&same?resumeLabel:'开始学习'}<ArrowRight size={19}/></button>
      </section>
      <section className="today box">
        <div className="heading"><h2>今日学习</h2><button className="muted link" onClick={settings} title="设置每日目标"><PencilLine size={15}/>调整目标</button></div>
        <div className="readings"><Ring n={today.n} total={s.goal}/>
          <div className="values">
            <div><span><Flame size={17} color="#f39753" fill="#ffedd6"/>连续学习</span><strong>{continuous(s.days,now)}<small> 天</small></strong></div>
            <div><span><AudioLines size={17} color="var(--accent)"/>正确率</span><strong>{rate(today.hit,today.n)}</strong></div>
          </div>
        </div>
        <button className="due" onClick={()=>go('due')}><History size={18}/>待复习<b>{due.length}</b><span>人</span><ChevronRight size={17}/></button>
      </section>
    </div>
    {pending && <div className="resumeLine"><span>上次练习 · {pending.title}　已答 {pending.answers.length} / {pending.cards.length} 题</span>
      <button className="link" onClick={same?()=>start():resume}>{same?'开始新一组':resumeLabel}<ArrowRight size={16}/></button></div>}
    <section className="modes">
      <div className="heading"><h2>练习模式</h2>
        <label className="select">每组 {s.size} 题<ChevronDown size={14}/><select aria-label="每组题数" value={s.size} onChange={e=>save({size:Number(e.target.value)})}>
          {sizes.map(n=><option value={n} key={n}>每组 {n} 题</option>)}</select></label></div>
      <div className="modeGrid">{choices.map(k=>
        <button className={'mode box '+(s.mode===k?'active':'')} key={k} aria-pressed={s.mode===k}
          onClick={()=>save({mode:k})}><ModeArt mode={k}/>{modes[k]}
          {s.mode===k&&<span className="check"><Check size={13} strokeWidth={3}/></span>}</button>
      )}</div>
    </section>
    <section>
      <div className="heading"><h2>声优速览</h2><div className="links">
        <button className="muted link" onClick={()=>setBatch(v=>v+1)}><RotateCw size={15}/>换一批</button>
        <b/><button className="muted link" onClick={()=>go('books')}>查看全部<ChevronRight size={16}/></button></div></div>
      <div className="quick">{preview.map(p=><button key={p.id} onClick={()=>detail(p)} className="portrait"><Photo p={p}/><span>{display(p)}</span></button>)}</div>
    </section>
  </main>
}

const covers = [MicVocal,LibraryBig,Star,Disc3,Guitar]
const headings = {books:'选择辞书',favorite:'我的收藏',wrong:'错题本',due:'待复习'}
const hints = {
  books:'', favorite:'在声优详情或答题后点击爱心，就能在这里找到她。',
  wrong:'答错或选择「不认识」的声优会出现在这里，答对后自动移出。',
  due:'已到复习时间的声优会出现在这里，先从一组新题开始吧。'
}
export function LibraryPage({s,lib,go,detail,toggle,save,start,due,page,now}:Props & {page:keyof typeof headings}) {
  const [query,setQuery]=useState('')
  const [limit,setLimit]=useState(36)
  const [filter,setFilter]=useState<'all'|'unseen'|'seen'|'photo'>('all')
  const [book,setBook]=useState(s.book)
  function preview(k:Book) {
    setBook(k)
    setQuery('')
    setFilter('all')
    setLimit(36)
  }
  const current=lib.pools[s.book]
  const learned=useMemo(()=>current.filter(p=>s.progress[p.id]).length,[current,s.progress])
  const CurrentIcon=covers[bookKeys.indexOf(s.book)]
  const all=lib.pools.all
  const collection=page!=='books'
  const source=page==='due'?due:page==='wrong'?all.filter(p=>s.progress[p.id]?.wrong).sort((a,b)=>s.progress[b.id].last-s.progress[a.id].last):
    page==='favorite'?s.favorites.flatMap(id=>lib.byId.get(id)??[]):lib.pools[book]
  const key=norm(query)
  const list=source.filter(p=>(!key||lib.search.get(p.id)?.includes(key))&&
    (filter==='all' || (filter==='photo' ? p.photo : filter==='seen' ? s.progress[p.id] : !s.progress[p.id])))
  const next = useMemo(()=>Object.values(s.progress).sort((a,b)=>a.due-b.due).find(x=>x.due>now),[s.progress,now])
  return <main className="wrap directory">
    <div className="heading"><h1>{headings[page]}{collection&&<em>{source.length} 人</em>}</h1>
      {collection&&<button className="primary" disabled={!list.length} onClick={()=>start(list,page)}><Shuffle size={17}/>{page==='wrong'?'重练错题':page==='due'?'开始复习':'练习收藏'}</button>}
    </div>
    {!collection&&<section className="bookSection">
      <h2>当前辞书</h2>
      <button className="currentBook box" onClick={()=>{
        preview(s.book)
        requestAnimationFrame(()=>document.getElementById('bookListTitle')?.scrollIntoView())
      }}>
        <CurrentIcon size={21}/><strong>{books[s.book]}</strong>
        <span className="rail"><i style={{width:rate(learned,current.length)}}/></span>
        <span className="muted">已学习 {learned} / {current.length} 人</span>
        <span className="link">查看名单<ChevronRight size={16}/></span>
      </button>
    </section>}
    {!collection&&<section className="bookSection">
      <h2>所有辞书</h2>
      <div className="bookGrid">{bookKeys.map((k,i)=>{
        const Icon=covers[i]
        return <button key={k} aria-pressed={k===book} className={'book book'+i+(k===book?' selected':'')} onClick={()=>preview(k)}>
          <Icon className="watermark" size={92}/><Icon size={24}/><strong>{books[k]}</strong>
          <span>{lib.pools[k].length} 人</span>
          {s.book===k&&<small><Check size={12}/>学习中</small>}</button>
      })}</div>
    </section>}
    {!collection&&<div className="heading bookTitle" id="bookListTitle"><div><h2>{books[book]}{book!==s.book&&<em>预览</em>}</h2>
      <p>{source.filter(p=>s.progress[p.id]).length} 人已学习　·　{source.filter(p=>p.photo).length} 人有照片</p></div>
      <button className="primary" onClick={()=>{save({book});go('home')}}>{s.book===book?'返回学习':'选用这本辞书'}<ArrowRight size={17}/></button></div>}
    {collection&&<p className="hint">{page==='favorite'?'从收藏中抽题，练习四种题型。':page==='wrong'?'优先重现上次答错的题型和角色，答对后移出错题本。':'答错后 10 分钟复习，连续答对后逐步延长间隔。'}</p>}
    {source.length>0 && <div className="tools">
      <label className="search"><Search size={18}/><input placeholder="搜索声优、假名、角色或作品" value={query} onChange={e=>{setQuery(e.target.value);setLimit(36)}}/>
        {query&&<button title="清空搜索" onClick={()=>setQuery('')}><X size={17}/></button>}</label>
      {!collection&&<div className="filters">{(['all','unseen','seen','photo'] as const).map((k,i)=>
        <button key={k} aria-pressed={filter===k} className={filter===k?'active':''} onClick={()=>{setFilter(k);setLimit(36)}}>{['全部','未学习','已学习','有照片'][i]}</button>)}</div>}
      <span className="muted">共 {list.length} 人</span>
    </div>}
    {list.length ? <><div className="peopleList">{list.slice(0,limit).map(p=>
      <div className="person box" key={p.id}><button className="personInfo" onClick={()=>detail(p)}>
        <Photo p={p}/><div><strong>{display(p)}</strong><span>{p.kana || (p.name!==p.cn?p.name:'') || p.roles[0].work}</span>
          <small>{page==='wrong'? modes[s.missed[p.id]?.mode] || '混合练习' : p.roles.slice(0,2).map(r=>r.name).join(' · ')}</small></div></button>
        <HeartButton liked={s.favorites.includes(p.id)} toggle={()=>toggle(p)}/></div>)}</div>
      {list.length>limit&&<button className="secondary more" onClick={()=>setLimit(v=>v+60)}>显示更多<ChevronDown size={17}/></button>}</> :
      <div className="empty box"><div>{source.length?<Search/>:page==='favorite'?<Heart/>:page==='wrong'?<NotebookTabs/>:<Clock3/>}</div>
        <h2>{source.length?'没有匹配的声优':page==='favorite'?'还没有收藏':page==='wrong'?'目前没有错题':'暂时没有待复习的声优'}</h2>
        <p>{source.length?'试试其他关键词或筛选条件。':page==='due'&&next?'下次复习时间　'+new Date(next.due).toLocaleString('zh-CN',{hour12:false}):hints[page]}</p>
        <button className="secondary" onClick={()=>source.length?(setQuery(''),setFilter('all')):go(page==='favorite'?'books':'home')}>{source.length?'清除筛选':page==='favorite'?'浏览辞书':'返回学习'}</button></div>}
  </main>
}
export function Stats({s,now,lib}:Props) {
  const data=Object.values(s.progress)
  const total=data.reduce((n,r)=>n+r.seen,0), hits=data.reduce((n,r)=>n+r.correct,0)
  const days=Array.from({length:7},(_,i)=>offsetDay(now,i-6))
  const nums=days.map(d=>s.days[dateKey(d)]?.n||0)
  const max=Math.max(...nums,s.goal)
  return <main className="wrap stats"><h1>学习统计</h1>
    <div className="metricGrid">{[['已学声优',data.length+' 人'],['累计答题',total+' 题'],['总正确率',rate(hits,total)],['连续学习',continuous(s.days,now)+' 天']].map(([l,v])=>
      <div className="box" key={l}><span>{l}</span><strong>{v}</strong></div>)}</div>
    <div className="statGrid"><section className="box"><div className="heading"><h2>近 7 天</h2><span className="muted">共 {nums.reduce((a,b)=>a+b,0)} 题</span></div>
      <div className="bars">{days.map((d,i)=><div key={i}><div><strong>{nums[i]}</strong><i style={{height:(nums[i]/max*78)+'%'}}/></div><span>{i===6?'今天':(d.getMonth()+1)+'/'+d.getDate()}</span></div>)}</div></section>
      <section className="box"><h2>题型正确率</h2>{(choices.slice(1) as Mode[]).map(k=>{
        const {n,hit}=s.modes[k]||{hit:0,n:0}
        return <div key={k} className="skill"><span>{modes[k]}<em>{hit} / {n}</em><b>{rate(hit,n)}</b></span>
          <div className="rail"><i style={{width:n?rate(hit,n):'0%'}}/></div></div>
      })}</section></div>
    <section className="box booksStat"><h2><Sparkles size={19}/>辞书进度</h2>{bookKeys.map(k=>{
      const n=lib.pools[k].length, learned=lib.pools[k].filter(p=>s.progress[p.id]).length
      return <div key={k}><span>{books[k]}</span><div className="rail"><i style={{width:learned/n*100+'%'}}/></div><b>{learned} / {n}</b></div>
    })}</section>
  </main>
}
