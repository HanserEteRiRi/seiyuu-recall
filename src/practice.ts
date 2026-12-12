export type Role = { name: string, work: string, url?: string, book?: string }
export type Person = {
  id: string, name: string, cn?: string, kana?: string, photo: string,
  url: string, imageUrl?: string, roles: Role[], common?: boolean
}
export type Mode = 'name-photo' | 'photo-name' | 'role-name' | 'name-role'
type Option = { id: string, label: string, photo?: string, sub?: string }
export type Card = {
  person: Person, role?: Role, mode: Mode, options: Option[], correctId: string
}
export type Progress = {
  seen: number, correct: number, streak: number, due: number, last: number, wrong: boolean
}

const days = [1, 3, 7, 14, 30, 60, 120]

export function updateProgress(prev: Progress | undefined, correct: boolean, now: number): Progress {
  const streak = correct ? (prev?.streak ?? 0) + 1 : 0
  const delay = correct ? days[Math.min(streak, days.length) - 1]! * 86400000 : 600000
  return {
    seen: (prev?.seen ?? 0) + 1, correct: (prev?.correct ?? 0) + Number(correct),
    streak, due: now + delay, last: now, wrong: !correct
  }
}

function shuffle<T>(items: T[], random: () => number, limit = items.length) {
  for (let i = items.length - 1; i >= items.length - limit && i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const temp = items[i]!
    items[i] = items[j]!
    items[j] = temp
  }
  return items
}

const label = (p: Person) => p.cn?.trim() || p.name.trim()
const normalize = (s: string) => s.normalize('NFKC').replace(/\s/g, '').toLowerCase()
const roleKey = (r: Role) => normalize(r.work) + '\0' + normalize(r.name)
const photoKey = (url: string) => url.trim().split(/[?#]/)[0]!
const modes: Mode[] = ['name-photo', 'photo-name', 'role-name', 'name-role']

export function createSession(
  pool: Person[], mode: Mode | 'mix', count: number, progress: Record<string, Progress>,
  now: number, candidates: Person[] = pool, random: () => number = Math.random,
  preferred?:Record<string,{role?:string,work?:string}>
): Card[] {
  if (pool.length < 4 || !(count >= 1) || !candidates.length) return []
  const allowed = new Set(candidates.map(p => p.id))
  const people = [...new Map(pool.map(p => [p.id, p])).values()]
  // 同一人跨书重复出现时仍算一个答案。空字符串标记多个所有者。
  const owners = new Map<string, string>()
  function register(key: string, id: string) {
    owners.set(key, (owners.get(key) ?? id) === id ? id : '')
  }
  for (const p of people) {
    register('n' + normalize(label(p)), p.id)
    if (p.photo) register('p' + photoKey(p.photo), p.id)
    if (p.imageUrl) register('p' + photoKey(p.imageUrl), p.id)
    for (const r of p.roles) register('r' + roleKey(r), p.id)
  }
  const names = people.filter(p => p.id && label(p) && owners.get('n' + normalize(label(p))) === p.id)
  const photos = names.filter(p => photoKey(p.photo || '') &&
    owners.get('p' + photoKey(p.photo)) === p.id &&
    (!p.imageUrl || owners.get('p' + photoKey(p.imageUrl)) === p.id))
  const hasPhoto = new Set(photos)
  const roles = new Map<Person, Role[]>()
  const solo = new Map<Person,Role[]>()
  for (const p of names) {
    const valid = p.roles.filter(r => r.name.trim() && r.work.trim() && !/^参与配音/.test(r.name))
    if (valid.length) roles.set(p, valid)
    const exclusive = valid.filter(r => owners.get('r' + roleKey(r)) === p.id)
    if (exclusive.length) solo.set(p,exclusive)
  }
  const actors = [...solo.keys()]
  const sources = { 'name-photo': photos, 'photo-name': names, 'role-name': names, 'name-role': actors }
  const queue = shuffle(names.filter(p => allowed.has(p.id)), random)
  function priority(p: Person) {
    const record = progress[p.id]
    return !record?.seen ? 1 : record.due <= now ? 0 : 2
  }
  queue.sort((a, b) => priority(a) - priority(b) ||
    (progress[a.id]?.due ?? 0) - (progress[b.id]?.due ?? 0))

  const cards: Card[] = []
  const order = mode === 'mix' ? shuffle([...modes], random) : [mode]
  function pick<T>(items: T[]) {
    return items[Math.floor(random() * items.length)]!
  }
  for (const person of queue) {
    const chosen = order.find(m => sources[m].length >= 4 &&
      (m === 'name-photo' || m === 'photo-name' ? hasPhoto.has(person) : roles.has(person)))
    if (!chosen) continue
    order.push(...order.splice(order.indexOf(chosen), 1))
    const old=preferred?.[person.id]
    const repeat=old?.role ? roles.get(person)?.find(r=>r.name===old.role && r.work===old.work) : undefined
    const role = chosen === 'role-name' || chosen === 'name-role' ?
      repeat || pick(solo.get(person) || roles.get(person)!) : undefined
    // 共演或换角时，其余配音者不能作为干扰项。反向题的干扰角色仅从独演角色中抽取。
    let source = sources[chosen]
    if (chosen==='role-name' && role && !owners.get('r'+roleKey(role))) {
      const key=roleKey(role)
      source=source.filter(p=>p===person || !p.roles.some(r=>roleKey(r)===key))
      if (source.length<4) continue
    }
    // 只打乱末尾四项，即使抽中本人也能留下三个干扰项。
    const sample = shuffle(source, random, 4).slice(-4)
    const options = sample.filter(p => p !== person).slice(0, 3)
    options.push(person)
    cards.push({
      person, mode: chosen, ...(role && { role }), correctId: person.id,
      options: shuffle(options, random).map((p): Option => {
        if (chosen === 'name-role') {
          const r = p === person ? role! : pick(solo.get(p)!)
          return { id: p.id, label: r.name, sub: r.work }
        }
        if (chosen === 'name-photo') return { id: p.id, label: label(p), photo: p.photo }
        return { id: p.id, label: label(p) }
      })
    })
    if (cards.length >= Math.floor(count)) break
  }
  return cards
}
