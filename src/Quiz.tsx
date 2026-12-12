import {useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, House, RotateCcw, X, ZoomIn} from 'lucide-react'
import {display, modes, rate, type Round} from './model'
import {HeartButton,Photo,Ring,type Props} from './Pages'
import {Dialog} from './Dialogs'
import type {Person} from './practice'
import './quiz-options.css'

const prompts = {
  'name-photo':'哪张照片是这位声优？', 'photo-name':'照片中的声优是谁？',
  'name-role':'她为哪个角色配过音？', 'role-name':'以下哪位声优为这个角色配过音？'
}
// Some credited portraits are printed covers with the actor's name in the margin.
const windows:Record<string,[number,number,number]> = {
  'bgm-3919':[337,398,399], 'bgm-4049':[353,372,365], 'bgm-55735':[153,236,400]
}
function TestPhoto({id,src,alt,large=false}:{id:string,src:string,alt:string,large?:boolean}) {
  if (!windows[id]) return <img className={large?'qphoto':undefined} src={src} alt={alt}/>
  const [w,h,originalWidth]=windows[id]
  return <span className={'maskedFace'+(large?' qphoto':'')} style={{aspectRatio:w+'/'+h}}>
    <img src={src} alt={alt} style={{width:originalWidth/w*100+'%',height:'auto'}}/>
  </span>
}
type QuizProps = Props & {
  q:Round, pick:(id:string)=>void, next:()=>void, exit:()=>void, blocked:boolean,
  retry:(wrong:Person[])=>void, again:()=>void
}
export function Quiz({s,q,pick,next,exit,blocked,detail,toggle,retry,again,lib}:QuizProps) {
  const card=q.cards[q.index]
  const answer=q.answers[q.index]
  const done=answer!==undefined
  const count=q.cards.length
  const actionRef=useRef<HTMLDivElement>(null)
  const [zoom,setZoom]=useState<{id:string,src:string,alt:string}|null>(null)
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if (zoom||blocked||e.repeat||e.altKey||e.ctrlKey||e.metaKey) return
      if (e.key==='Escape') {e.preventDefault();exit();return}
      if (!card) return
      const index=Number(e.key)-1
      const option=card.options[index]
      if (option) {
        e.preventDefault()
        if (!done) pick(option.id)
        else {
          const actor=lib.byId.get(option.id)
          if (actor) detail(actor)
        }
      }
      if (done&&(e.key==='Enter'||e.key===' ')) {e.preventDefault();next()}
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[zoom,blocked,card,done,pick,next,exit,detail,lib])
  useEffect(()=>{
    if (done) actionRef.current?.scrollIntoView({block:'nearest'})
    else window.scrollTo(0,0)
  },[q.index,done])
  if (!card) {
    const wrong=q.cards.filter((c,i)=>c.correctId!==q.answers[i]).map(c=>c.person)
    const hit=count-wrong.length
    return <main className="result wrap">
      <section className="box">
        <Ring n={hit} total={count} label={rate(hit,count)}/>
        <h1>{wrong.length?'本组练习完成':'全部答对！'}</h1>
        <p>{q.title}　·　答对 {hit} 题，答错 {wrong.length} 题</p>
        <div className="resultActions">
          <button className="secondary" onClick={exit}><House size={18}/>返回首页</button>
          {wrong.length>0 && <button className="secondary" onClick={()=>retry(wrong)}><RotateCcw size={17}/>重练错题</button>}
          <button className="primary" onClick={again}>再来一组<ArrowRight size={18}/></button>
        </div>
      </section>
      <div className="heading"><h2>本组回顾</h2><span className="muted">点击查看声优资料</span></div>
      <div className="recap">{q.cards.map((c,i)=>{
        const hit=c.correctId===q.answers[i]
        return <button key={c.correctId} className="box" onClick={()=>detail(c.person)}>
          <Photo p={c.person}/><div><b>{display(c.person)}</b><small>{c.role?.name || modes[c.mode]}</small></div>
          {hit?<Check size={18} color="var(--accent)"/>:<X size={18} color="var(--bad)"/>}
        </button>
      })}</div>
    </main>
  }
  const {person:p,role,mode,options}=card
  const name=display(p)
  const isPhoto=mode==='name-photo'
  const correct=answer===card.correctId
  return <main className="quiz wrap">
    <div className="quizTop">
      <button className="link" onClick={exit}><ArrowLeft size={18}/>暂停练习</button>
      <span>{q.title}</span><b>{q.index+1} <em>/ {count}</em></b>
    </div>
    <div className="rail"><i style={{width:q.answers.length/count*100+'%'}}/></div>
    <section className="question">
      <p>{prompts[mode]}</p>
      {mode==='photo-name' ? <button className="zoomTarget" title="放大照片" onClick={()=>setZoom({id:p.id,src:p.photo,alt:'待辨认的声优照片'})}>
        <TestPhoto id={p.id} src={p.photo} alt="待辨认的声优照片" large/><i><ZoomIn size={16}/></i>
      </button> :
        mode==='role-name'? <><h1>{role?.name}</h1><span>《{role?.work}》</span></> :
        <><h1>{name}</h1><span>{[name!==p.name?p.name:'',p.kana].filter(Boolean).join('　')}</span></>}
    </section>
    <div className={'options '+(isPhoto?'pictureOpts':'textOpts')}>{options.map((o,i)=>{
      const right=done&&o.id===card.correctId
      const wrong=done&&o.id===answer&&!right
      const actor=done?lib.byId.get(o.id):undefined
      const option=<button key={o.id} className={'option box '+(right?'right':wrong?'incorrect':'')}
        aria-haspopup={done?'dialog':undefined} title={actor?'查看声优资料 · '+display(actor):undefined}
        onClick={()=>{if (!done) pick(o.id); else if (actor) detail(actor)}}>
        <kbd>{i+1}</kbd>
        {isPhoto ? <><TestPhoto id={o.id} alt={'照片 '+(i+1)} src={o.photo!}/>{done&&<b>{o.label}</b>}</> :
          <span><b>{o.label}</b>{o.sub&&<small>《{o.sub}》</small>}</span>}
        {(right||wrong)&&<i>{right?<Check size={17}/>:<X size={17}/>}</i>}
      </button>
      return !isPhoto?option:<div className="photoChoice" key={o.id}>{option}
        <button className="zoomChoice" title={'放大照片 '+(i+1)} onClick={()=>setZoom({id:o.id,src:o.photo!,alt:'照片 '+(i+1)})}><ZoomIn size={16}/></button>
      </div>
    })}</div>
    <div className="response" ref={actionRef}>
      {done?<div className={'feedback box '+(correct?'right':'incorrect')}>
        <div className="explain" role="status"><strong>{correct?<Check size={18}/>:<X size={18}/>}{correct?'回答正确':answer==='skip'?'已加入错题本':'回答错误'}
          <span className="optionHint">点击任一选项查看声优资料</span></strong>
          <button className="link" onClick={()=>detail(p)}>{name}{role?' · '+role.name:'　'+(p.kana||p.name)}<ChevronRight size={15}/></button>
          {!correct&&answer!=='skip'&&<small>你的选择　{isPhoto?display(lib.byId.get(answer)!):options.find(o=>o.id===answer)?.label}</small>}
        </div>
        <HeartButton liked={s.favorites.includes(p.id)} toggle={()=>toggle(p)}/>
        <button className="primary" onClick={next}>{q.index+1===count?'查看结果':'下一题'}<ArrowRight size={18}/></button>
      </div>:<button className="link skip" onClick={()=>pick('skip')}><CircleHelp size={17}/>不认识</button>}
    </div>
    <div className="shortcut">按 <kbd>1</kbd> – <kbd>4</kbd> {done?'查看资料':'选择'}　　<kbd>空格</kbd> 或 <kbd>Enter</kbd> 继续　　<kbd>Esc</kbd> 暂停</div>
    {zoom&&<Dialog close={()=>setZoom(null)} title="放大照片"><div className="enlarged">
      <TestPhoto {...zoom} large/>
    </div></Dialog>}
  </main>
}
