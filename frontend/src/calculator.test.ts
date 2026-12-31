import { expect, it, vi } from 'vitest'
import { caption, display, format, initial, press, type Action } from './calculator'

async function run(...keys: Action[]) {
  let state = initial
  for (const key of keys) state = await press(state, key)
  return state
}

it('normalizes leading zeros and keeps one decimal point while typing', async () => {
  expect(display(await run('0', '0', '2', '.', '.', '0'))).toBe('2.0')
  expect(display(await run('sign', '.', '5'))).toBe('-0.5')
  expect(display(await run('sign', '4', 'sign'))).toBe('4')
  expect(display(await run('1', 'add', '.', '5'))).toBe('0.5')
})

it('limits input to 15 digits', async () => {
  expect(display(await run(...Array(25).fill('8')))).toBe('8'.repeat(15))
})

it('deletes a digit, a sign or a pending operator', async () => {
  expect(display(await run('2', '5', 'delete'))).toBe('2')
  expect(display(await run('sign', '3', 'delete'))).toBe('0')
  const cancelled = await run('5', 'power', 'delete')
  expect(cancelled.pending).toBeUndefined()
  expect(display(cancelled)).toBe('5')
  expect(display(await press(cancelled, 'delete'))).toBe('0')
})

it('replaces a pending operator and requires a second number before evaluation', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const state = await run('equals', '7', 'add', 'divide')
  expect(display(state)).toBe('7')
  expect(caption(state)).toBe('7 ÷')
  for (const key of ['equals', 'percent'] as const) {
    expect(caption(await press(state, key))).toMatch(/second number/)
  }
  expect(fetch).not.toHaveBeenCalled()
})

it('formats results without losing precision in the next request', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ result: 1/3 }))
    .mockResolvedValueOnce(Response.json({ result: 1 }))
  vi.stubGlobal('fetch', fetch)
  const state = await run('1', 'divide', '3', 'multiply', '3', 'equals')
  expect(state.history[0]?.expression).toBe('0.333333333333333 × 3')
  expect(JSON.parse(fetch.mock.calls[1]![1].body).a).toBe(1/3)
  expect(format(0.1 + 0.2)).toBe('0.3')
  expect(format(Number.MAX_VALUE)).toBe(String(Number.MAX_VALUE))
})

it('marks negative power operands clearly and starts a new entry after a result', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ result: 0.25 }))
  const state = await run('2', 'sign', 'power', 'sign', '2', 'equals')
  expect(caption(state)).toBe('(-2) ^ (-2) =')
  expect(display(await press(state, '7'))).toBe('7')
})

it('keeps only the last 20 results and treats recalled zero as a fresh value', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ result: 0 }))
  const state = await run(...Array(22).fill('sqrt'))
  expect(state.history).toHaveLength(20)
  expect(display(await press(state, 'sign'))).toBe('-0')
})
