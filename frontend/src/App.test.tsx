import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from './App'

const button = (name: string) => screen.getByRole('button', { name })
const display = () => screen.getByLabelText('Display')

it('calculates from the keypad, reuses a result and clears history separately', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn().mockResolvedValue(Response.json({ result: 12 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  expect(display()).toHaveTextContent('0')
  for (const key of ['3', 'Multiply', '4', 'Equals']) await user.click(button(key))
  expect(display()).toHaveTextContent('12')
  expect(JSON.parse(fetch.mock.calls[0]![1].body)).toEqual({ operation: 'multiply', a: 3, b: 4 })
  await user.click(button('All clear'))
  expect(display()).toHaveTextContent('0')
  await user.click(within(screen.getByRole('list')).getByRole('button'))
  expect(display()).toHaveTextContent('12')
  await user.click(button('Clear history'))
  expect(screen.getByText('No calculations yet')).toBeInTheDocument()
  expect(display()).toHaveTextContent('12')
})

it('shows a division error and lets the user correct the divisor', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: 'Cannot divide by zero.' }, { status: 422 }))
    .mockResolvedValueOnce(Response.json({ result: 4 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  await user.keyboard('8/0{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot divide by zero.')
  expect(screen.queryByRole('list')).toBeNull()
  await user.keyboard('2=')
  expect(display()).toHaveTextContent('4')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('sends only one operand for percent and square root', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ result: 0.25 }))
    .mockResolvedValueOnce(Response.json({ result: 0.5 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  await user.keyboard('25%r')
  expect(fetch.mock.calls.map(([, options]) => JSON.parse(options.body))).toEqual([
    { operation: 'percent', a: 25 }, { operation: 'sqrt', a: 0.25 },
  ])
  expect(display()).toHaveTextContent('0.5')
  expect(screen.getByText('√(0.25) =', { selector: '.context span' })).toBeInTheDocument()
})

it('preserves rapid input across a delayed request and evaluates left to right', async () => {
  let respond!: (response: Response) => void
  const first = new Promise<Response>(resolve => { respond = resolve })
  const fetch = vi.fn().mockReturnValueOnce(first).mockResolvedValueOnce(Response.json({ result: 20 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  for (const key of '2+3*4=') fireEvent.keyDown(window, { key })
  expect(await screen.findByText('Calculating…')).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledTimes(1)
  respond(Response.json({ result: 5 }))
  await waitFor(() => expect(display()).toHaveTextContent('20'))
  expect(JSON.parse(fetch.mock.calls[1]![1].body)).toEqual({ operation: 'multiply', a: 5, b: 4 })
})

it('ignores unrelated keys and browser shortcuts', async () => {
  render(<App />)
  fireEvent.keyDown(window, { key: '5', ctrlKey: true })
  fireEvent.keyDown(window, { key: 'z' })
  await userEvent.keyboard('1,5')
  expect(display()).toHaveTextContent('1.5')
})

it('copies the displayed value', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.keyboard('42')
  await user.click(button('Copy value'))
  expect(await navigator.clipboard.readText()).toBe('42')
  expect(button('Copied')).toBeInTheDocument()
})

it('evaluates on Enter when switching between the mouse and keyboard', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', async () => Response.json({ result: 9 }))
  render(<App />)
  await user.click(button('7'))
  await user.keyboard('+2{Enter}')
  expect(display()).toHaveTextContent(/^9$/)
})
