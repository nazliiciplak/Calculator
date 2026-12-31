import { calculate, type Binary, type Calculation, type Unary } from './api'

export const symbols = { add: '+', subtract: '−', multiply: '×', divide: '÷', power: '^' }
export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
export type Key = Digit | '.' | 'sign' | 'delete' | 'clear' | 'equals' | Binary | Unary
export type Action = Key | 'clearHistory' | { recall: number }
export type RecordItem = { expression: string; value: number }

export interface State {
  entry: string
  pending?: { a: number; operation: Binary }
  // After an answer, a digit starts a new entry and an operator reuses the answer.
  fresh?: boolean
  expression?: string
  error?: string
  history: RecordItem[]
}

export const initial: State = { entry: '0', history: [] }

export function format(value: number): string {
  // Round only the display. A chained calculation keeps the server's full result.
  const rounded = Number(value.toPrecision(15))
  return String(Number.isFinite(rounded) ? rounded : value)
}

export function display(state: State): string {
  if (state.entry === '') return format(state.pending!.a)
  return state.fresh ? format(Number(state.entry)) : state.entry
}

export function caption(state: State): string {
  if (state.error) return state.error
  if (state.pending) return format(state.pending.a) + ' ' + symbols[state.pending.operation]
  return state.expression ? state.expression + ' =' : ''
}

function describe(input: Calculation): string {
  const a = format(input.a)
  if (!('b' in input)) return input.operation === 'sqrt' ? '√(' + a + ')' : a + '%'
  const b = format(input.b)
  const left = input.operation === 'power' && input.a < 0 ? '(' + a + ')' : a
  return [left, symbols[input.operation], input.b < 0 ? '(' + b + ')' : b].join(' ')
}

function enter(entry: string, key: Digit | '.'): string {
  if (key === '.') return entry.includes('.') ? entry : (entry || '0') + '.'
  if (entry.replace(/\D/g, '').length >= 15) return entry
  if (entry === '0' || entry === '-0') return entry.slice(0, -1) + key
  return entry + key
}

async function evaluate(state: State, input: Calculation, next?: Binary): Promise<State> {
  try {
    const value = await calculate(input)
    const expression = describe(input)
    const history = [{ value, expression }, ...state.history].slice(0, 20)
    if (next) return { entry: '', pending: { a: value, operation: next }, history }
    // A unary operation may transform just the right operand, e.g. 2 + √(9).
    const pending = 'b' in input ? undefined : state.pending
    return { entry: String(value), pending, expression, fresh: true, history }
  } catch (error) {
    return { ...state, error: (error as Error).message }
  }
}

export async function press(state: State, key: Action): Promise<State> {
  const { entry, history, pending } = state
  const editing = { history, pending }
  if (key === 'clearHistory') return { ...state, history: [] }
  if (key === 'clear') return { ...initial, history }
  if (typeof key === 'object') return { ...editing, entry: String(key.recall), fresh: true }

  switch (key) {
    case 'delete':
      if (!entry) return { history, entry: String(pending!.a), fresh: true }
      return { ...editing, entry: state.fresh ? '0' : entry.slice(0, -1).replace(/^-$/, '') || '0' }
    case 'sign':
      if (state.fresh && entry === '0') return { ...editing, entry: '-0' }
      return {
        ...editing, fresh: state.fresh,
        entry: entry.startsWith('-') ? entry.slice(1) : '-' + (entry || '0'),
      }
    case 'sqrt':
    case 'percent':
      if (!entry) return { ...state, error: 'Enter the second number first.' }
      return evaluate(state, { operation: key, a: Number(entry) })
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
    case 'power':
      if (pending && entry) return evaluate(state, { ...pending, b: Number(entry) }, key)
      return { history, pending: { a: pending?.a ?? Number(entry), operation: key }, entry: '' }
    case 'equals':
      if (!pending) return state
      if (!entry) return { ...state, error: 'Enter the second number first.' }
      return evaluate(state, { ...pending, b: Number(entry) })
    default:
      return { ...editing, entry: enter(state.fresh || state.error ? '' : entry, key) }
  }
}
