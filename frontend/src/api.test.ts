import { expect, it, vi } from 'vitest'
import { calculate } from './api'

const input = { operation: 'divide', a: 10, b: 2 } as const

it('posts numeric operands and returns the API result', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ result: 5 }))
  vi.stubGlobal('fetch', fetch)
  await expect(calculate(input)).resolves.toBe(5)
  expect(fetch).toHaveBeenCalledWith('/api/calculate', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }))
})

it('surfaces API validation errors', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ error: 'Cannot divide by zero.' }, { status: 422 }))
  await expect(calculate({ ...input, b: 0 })).rejects.toThrow('Cannot divide by zero.')
})

it.each([
  new Response('gateway error', { status: 502 }),
  Response.json({ result: '5' }),
  Response.json({ result: null }),
])('rejects a malformed response', async response => {
  vi.stubGlobal('fetch', async () => response)
  await expect(calculate(input)).rejects.toThrow('Unexpected response')
})

it('explains network failure', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  await expect(calculate(input)).rejects.toThrow('Cannot reach the calculator')
})
