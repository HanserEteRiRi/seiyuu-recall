import type { Choice } from './model'

export function ModeArt({mode}:{mode:Choice}) {
  return <svg viewBox="0 0 76 60" className="art" fill="none" aria-hidden="true">
    {mode==='mix' ? <>
      <ellipse cx="37" cy="31" rx="28" ry="23" fill="#cef4e9" transform="rotate(-20 37 31)"/>
      <path d="M14 19h5c17 0 17 24 33 24h4" stroke="#68ceae" strokeWidth="7" strokeLinecap="round"/>
      <path d="M52 35q0-2 2-1l10 7q3 2 0 4l-10 7q-2 1-2-1" fill="#68ceae"/>
      <path d="M14 43h5c14 0 16-25 33-25h5" stroke="#10967d" strokeWidth="7" strokeLinecap="round"/>
      <path d="M52 10q0-2 2-1l10 7q3 2 0 4l-10 7q-2 1-2-1" fill="#10967d"/>
    </> : mode==='name-photo' ? <>
      <rect x="11" y="16" width="43" height="34" rx="6" fill="#b3d4ff" transform="rotate(-13 32 33)"/>
      <g transform="rotate(8 41 30)">
        <rect x="20" y="10" width="44" height="37" rx="6" fill="#528dee"/>
        <rect x="24" y="14" width="36" height="29" rx="3" fill="#e9f5ff"/>
        <circle cx="34" cy="22" r="4" fill="#ffbf64"/>
        <path d="m24 37 8-7q2-2 4 0l5 5 8-10q2-3 5 0l6 8v7q0 3-3 3H27q-3 0-3-3" fill="#79b6fd"/>
        <path d="m39 43 12-15 9 7v5q0 3-3 3" fill="#528dee"/>
      </g><Spark x={13} y={13} c="#659ff9"/>
    </> : mode==='photo-name' ? <>
      <g transform="rotate(-8 37 30)">
        <rect x="11" y="14" width="53" height="37" rx="7" fill="#f9b147"/>
        <rect x="14" y="20" width="47" height="27" rx="4" fill="#fff2d4"/>
        <circle cx="27" cy="29" r="5" fill="#faab39"/>
        <path d="M18 42q1-8 9-8t9 8" fill="#faab39"/>
        <path d="M41 30h13m-13 7h9" stroke="#f3ae52" strokeWidth="3.5" strokeLinecap="round"/>
        <rect x="31" y="8" width="13" height="10" rx="3" fill="#ee8e3b"/>
      </g><Spark x={64} y={11} c="#ffcb60"/>
    </> : mode==='role-name' ? <>
      <path d="M37 27h19q10 0 10 10t-8 10l2 7-11-6H37q-10 0-10-11t10-10" fill="#c9b9ff"/>
      <g transform="rotate(-8 32 30)">
        <path d="M25 9h13q17 0 17 16t-17 16H26L13 48l3-10Q8 34 8 25T25 9" fill="#9274ed"/>
        <path d="m32 14 3.7 7.2 8.1 1.3-6 5.5 1.5 8-7.3-3.7-7.3 3.7 1.5-8-6-5.5 8.1-1.3Z" fill="#fff"/>
      </g><Spark x={61} y={14} c="#a991fa"/>
    </> : <>
      <g transform="rotate(-6 36 31)">
        <rect x="14" y="21" width="48" height="30" rx="6" fill="#ff9186"/>
        <path d="M14 22h48v6H14" fill="#ed6e68"/>
        <g transform="rotate(-13 14 21)">
          <rect x="14" y="12" width="49" height="10" rx="3" fill="#f47c77"/>
          <path d="m21 12 7 10h7l-7-10m8 0 7 10h7l-7-10m8 0 7 10h4v-4l-4-6" fill="#ffe0db"/>
        </g>
        <path d="M33 33q0-2 2-1l10 6q2 1 0 2l-10 6q-2 1-2-1Z" fill="#fff"/>
      </g><Spark x={12} y={12} c="#ff9680"/>
    </>}
  </svg>
}
function Spark({x,y,c}:{x:number,y:number,c:string}) {
  return <path transform={`translate(${x} ${y})`} d="M0-6Q1-1 6 0Q1 1 0 6Q-1 1-6 0Q-1-1 0-6" fill={c}/>
}
