import {useRef, useEffect, useState, type ReactNode} from 'react'
import {ArrowRight, Download, ExternalLink, Heart, History, Upload, X} from 'lucide-react'
import {dateKey,display,parseBackup,rate,sizes,type State,type Round} from './model'
import type {Person} from './practice'
import {Photo,type Props} from './Pages'

export function Dialog({children,close,title}:{children:ReactNode,close:()=>void,title:string}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="dialogBody"><button className="iconBtn close" aria-label="关闭" onClick={close}><X size={20}/></button>{children}</div>
  </dialog>
}
export function ResumeDialog({round,close,resume,replace}:{
  round:Round,close:()=>void,resume:()=>void,replace?:()=>void
}) {
  const total=round.cards.length, done=round.answers.length
  const title=done===total?'上次练习已答完':'上次练习还没完成'
  return <Dialog close={close} title={title}>
    <div className="confirm resumePrompt">
      <h2><History size={21}/>{title}</h2>
      <section>
        <div><b>{round.title}</b><span>已答 {done} / {total} 题</span></div>
        <div className="rail"><i style={{width:done/total*100+'%'}}/></div>
      </section>
      {replace&&<p>开始新一组会替换上次的题目，已答题目的学习记录会保留。</p>}
      <div>
        <button className="secondary" onClick={replace||close}>{replace?'开始新一组':'稍后再说'}</button>
        <button className="primary" onClick={resume}>{done===total?'查看结果':'继续练习'}<ArrowRight size={17}/></button>
      </div>
    </div>
  </Dialog>
}

type Profile = {
  facts:[string,string][],
  career:{year:string,text:string,url?:string}[]
}
type Profiles = Record<string,Profile>
let profiles:Promise<Profiles>|undefined
function fetchProfiles() {
  // Keep biographies out of the saved round and load them once, on the first profile view.
  return profiles ??= fetch('./data/profiles.json').then(async res=>{
    if (!res.ok) throw Error('profiles')
    return await res.json() as Profiles
  }).catch(err=>{profiles=undefined;throw err})
}
const tabs=['配音角色','基本信息','经历']
export function Detail({p,s,toggle,close}:{p:Person,s:State,toggle:Props['toggle'],close:()=>void}) {
  const liked=s.favorites.includes(p.id), item=s.progress[p.id]
  const [tab,setTab]=useState(0)
  const [profile,setProfile]=useState<Profile|null>()
  useEffect(()=>{
    let open=true
    fetchProfiles().then(data=>{if(open)setProfile(data[p.id]??null)})
      .catch(()=>{if(open)setProfile(null)})
    return ()=>{open=false}
  },[p.id])
  const facts=[['日文名',p.name],['中文名',p.cn],['假名',p.kana],...(profile?.facts||[])]
    .filter(([k,v],i,rows)=>v && !(k==='中文名'&&v===p.name) && rows.findIndex(([a,b])=>a===k&&b)===i)
  return <Dialog close={close} title="声优资料">
    <header className="profile"><Photo p={p}/><div><h1>{display(p)}</h1>
      <p>{[p.cn&&p.cn!==p.name?p.name:'',p.kana].filter(Boolean).join('　')}</p>
      <button className={'secondary '+(liked?'liked':'')} onClick={()=>toggle(p)}>
        <Heart size={16} fill={liked?'currentColor':'none'}/>{liked?'已收藏':'收藏声优'}</button></div></header>
    {item&&<div className="facts">答题 {item.seen} 次　·　正确率 {rate(item.correct,item.seen)}　·　{item.due<=Date.now()?'待复习':'下次复习 '+new Date(item.due).toLocaleDateString('zh-CN')}</div>}
    <div className="profileTabs" role="tablist" aria-label="声优资料栏目">
      {tabs.map((label,i)=><button key={label} id={'tab-'+i} role="tab" aria-selected={i===tab}
        aria-controls="profilePanel" tabIndex={i===tab?0:-1} onClick={()=>setTab(i)}
        onKeyDown={e=>{
          const to=({ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2} as Record<string,number>)[e.key]
          if(to===undefined)return
          e.preventDefault();setTab(to);document.getElementById('tab-'+to)?.focus()
        }}>{label}</button>)}
    </div>
    <div key={tab} className="profilePanel" id="profilePanel" role="tabpanel" aria-labelledby={'tab-'+tab} tabIndex={0}>
      {tab===0 ? <div className="roles">{p.roles.map((r,i)=>
        <a key={i} target="_blank" rel="noreferrer" href={r.url||p.url} title="查看配音资料"><b>{r.name}</b><span>{r.work}</span><ExternalLink size={13}/></a>)}</div>
        : profile===undefined ? <p className="profileHint">正在读取本地资料…</p> :
        tab===1 ? <>
          <dl className="bio">{facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {!profile?.facts.length&&<p className="profileHint">暂无更多可核实的资料。</p>}
        </> :
        profile?.career.length ? <><p className="profileHint">配音作品按首播年份排列，实际参与年份可能不同。</p>
          <ol className="career">{profile.career.map(({year,text,url},i)=>
          <li key={i}><time>{year}</time><a href={url||p.url} target="_blank" rel="noreferrer">{text}<ExternalLink size={13}/></a></li>
        )}</ol></> : <p className="profileHint">暂无可核实年份的经历，可在配音角色中查看作品。</p>}
    </div>
    <footer><a href={p.url} target="_blank" rel="noreferrer">人物资料 · Bangumi <ExternalLink size={13}/></a>
      {p.imageUrl&&<a href={p.imageUrl} target="_blank" rel="noreferrer">照片来源<ExternalLink size={13}/></a>}</footer>
  </Dialog>
}

export function Settings({s,close,save,restore,lib}:Pick<Props,'s'|'save'|'lib'>&{close:()=>void,restore:(v:State)=>void}) {
  const [goal,setGoal]=useState(String(s.goal)), [size,setSize]=useState(s.size)
  const [imported,setImported]=useState<State|null>(null), [error,setError]=useState('')
  const file=useRef<HTMLInputElement>(null)
  function backup() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url;a.download='不背声优-'+dateKey(new Date())+'.json'
    document.body.append(a);a.click();a.remove()
    window.setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  async function load(f:File) {
    try {
      if (f.size>5000000) throw Error()
      setImported(parseBackup(await f.text()))
      setError('')
    } catch {setImported(null);setError('无法识别此备份，请选择从本软件导出的 JSON 文件。')}
  }
  return <Dialog close={close} title="学习设置">
    <h1>学习设置</h1>
    {imported ? <div className="confirm"><h2>恢复这份备份？</h2>
      <p>备份中有 {Object.keys(imported.progress).length} 位声优的学习记录、{imported.favorites.length} 个收藏。恢复后将覆盖当前记录、设置和未完成的练习。</p>
      <div><button className="secondary" onClick={()=>setImported(null)}>取消</button><button className="primary" onClick={()=>restore(imported)}>确认恢复</button></div>
    </div> : <>
      <div className="settingsRow"><label htmlFor="goal">每日目标</label><div>
        <input type="number" min="1" max="999" step="1" value={goal} id="goal" onChange={e=>setGoal(e.target.value)}/> 题</div></div>
      <div className="settingsRow"><label htmlFor="size">每组题数</label><div><select id="size" value={size} onChange={e=>setSize(+e.target.value)}>
        {sizes.map(n=><option key={n}>{n}</option>)}</select> 题</div></div>
      <div className="settingsRow"><span>学习记录</span><div><button className="secondary" onClick={backup}><Download size={15}/>导出</button>
        <button className="secondary" onClick={()=>file.current?.click()}><Upload size={15}/>恢复</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{
          const f=e.target.files?.[0];if(f)void load(f);e.target.value=''
        }}/></div></div>
      {error&&<p className="error">{error}</p>}
      <div className="about"><h3>不背声优　1.1.0</h3>
        <p>本地收录 {lib.pools.all.length} 位女声优，其中 {lib.pools.all.filter(p=>p.photo).length} 位有照片。「所有女声优」包含本版完整名录，缺图条目仅参与文字题。</p>
        <p>答题后自动保存。答错 10 分钟后复习，连续答对按 1、3、7、14、30、60、120 天安排复习。同一声优在不同辞书中共享进度。</p>
        <p>资料来自 <a href="https://github.com/bangumi/Archive" rel="noreferrer" target="_blank">Bangumi Archive</a>、<a href="https://www.seiyuawards.jp/" rel="noreferrer" target="_blank">日本声优奖</a>及声优官网等。点击角色或经历可查看来源。照片与资料的权利归原权利人所有。</p>
      </div>
      <button className="primary full" disabled={!/^\d{1,3}$/.test(goal)||+goal<1} onClick={()=>{save({size,goal:+goal});close()}}>保存设置</button>
    </>}
  </Dialog>
}
