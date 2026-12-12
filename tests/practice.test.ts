import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, updateProgress, type Person } from '../src/practice.ts'

const pool: Person[] = Array.from({ length: 8 }, (_, i) => ({
  id: String(i), name: '声优' + i, cn: i % 2 ? '中文名' + i : '',
  photo: i + '.jpg', url: '', roles: [{ name: '角色' + i, work: '作品' }]
}))
const zero = () => 0

test('错题十分钟后复习，答对立即移除，连续正确延长间隔', () => {
  const wrong = updateProgress(updateProgress(undefined, true, 0), false, 10)
  assert.deepEqual(wrong, { seen: 2, correct: 1, streak: 0, last: 10, due: 600010, wrong: true })
  const right = updateProgress(wrong, true, 20)
  assert.equal(right.wrong, false)
  assert.equal(right.due, 86400020)
  let later = right
  for (let i = 0; i < 100; i++) later = updateProgress(later, true, 20)
  assert.ok(Number.isFinite(later.due) && later.due > right.due)
})

test('混合练习覆盖四种模式，每题一个正确选项，每人仅出现一次', () => {
  const before = structuredClone(pool)
  const cards = createSession(pool, 'mix', 12, {}, 0, undefined, zero)
  assert.equal(cards.length, 8)
  assert.equal(new Set(cards.map(c => c.mode)).size, 4)
  assert.equal(new Set(cards.map(c => c.person.id)).size, 8)
  for (const c of cards) {
    assert.equal(c.options.length, 4)
    assert.equal(new Set(c.options.map(o => o.id)).size, 4)
    const answer = c.options.find(o => o.id === c.correctId)!
    assert.equal(answer.id, c.person.id)
    assert.equal(!!c.role, c.mode.includes('role'))
    if (c.role) assert.ok(c.person.roles.includes(c.role))
    for (const o of c.options) {
      const p = pool[Number(o.id)]!
      assert.equal(o.photo, c.mode === 'name-photo' ? p.photo : undefined)
      assert.equal(o.label, c.mode === 'name-role' ? p.roles[0]!.name : p.cn || p.name)
      assert.equal(o.sub, c.mode === 'name-role' ? p.roles[0]!.work : undefined)
    }
  }
  assert.deepEqual(pool, before)
})

test('子集内先到期、再新题、最后未到期，干扰项来自全池', () => {
  const progress = { 0: updateProgress(undefined, true, 0), 1: updateProgress(undefined, false, 0) }
  const cards = createSession(pool, 'photo-name', 5, progress, 600000, pool.slice(0, 3), zero)
  assert.deepEqual(cards.map(c => c.correctId), ['1', '2', '0'])
})

test('过滤重名、重复图片、无图和多人共演角色，保留同名不同作品角色', () => {
  const data = structuredClone(pool)
  data[0]!.cn = '中文名 1'
  data[2]!.photo = '3.jpg?size=80'
  data[4]!.photo = ''
  data[5]!.roles = data[6]!.roles
  data[7]!.roles = [{ name: '角色6', work: '另一部' }]
  assert.deepEqual(createSession(data, 'name-photo', 8, {}, 0), [])
  const photos = createSession(data, 'photo-name', 8, {}, 0)
  assert.deepEqual(photos.map(c => c.correctId).sort(), ['5', '6', '7'])
  const roles = createSession(data, 'name-role', 8, {}, 0)
  assert.deepEqual(roles.map(c => c.correctId).sort(), ['2', '3', '4', '5', '6', '7'])
  const shared=createSession(data, 'role-name', 8, {}, 0, data.slice(5, 7))
  assert.equal(shared.length,2)
  for (const c of shared) assert.equal(c.options.filter(o=>['5','6'].includes(o.id)).length,1)
})
