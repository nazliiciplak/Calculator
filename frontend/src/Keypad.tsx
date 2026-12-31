import { Delete, Divide, Equal, Minus, Plus, Radical, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Binary } from './api'
import type { Key } from './calculator'

type Button = { key: Key; name?: string; face?: ReactNode; tone?: string; wide?: boolean }
const buttons: Button[] = [
  { key: 'clear', name: 'All clear', face: 'AC', tone: 'clear', wide: true },
  { key: 'percent', name: 'Percent', face: '%', tone: 'function' },
  { key: 'delete', name: 'Backspace', face: <Delete />, tone: 'function' },
  { key: 'sqrt', name: 'Square root', face: <Radical />, tone: 'function' },
  { key: 'power', name: 'Power', face: <span>x<sup>y</sup></span>, tone: 'function' },
  { key: 'sign', name: 'Change sign', face: <span>±</span>, tone: 'function' },
  { key: 'divide', name: 'Divide', face: <Divide />, tone: 'operator' },
  { key: '7' }, { key: '8' }, { key: '9' },
  { key: 'multiply', name: 'Multiply', face: <X />, tone: 'operator' },
  { key: '4' }, { key: '5' }, { key: '6' },
  { key: 'subtract', name: 'Subtract', face: <Minus />, tone: 'operator' },
  { key: '1' }, { key: '2' }, { key: '3' },
  { key: 'add', name: 'Add', face: <Plus />, tone: 'operator' },
  { key: '0', wide: true },
  { key: '.', name: 'Decimal point' },
  { key: 'equals', name: 'Equals', face: <Equal />, tone: 'equals' },
]

const shortcuts: Record<string, Key> = {
  '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'power',
  '%': 'percent', r: 'sqrt', n: 'sign', '.': '.', ',': '.',
  Enter: 'equals', '=': 'equals', Backspace: 'delete', Escape: 'clear',
}

export function keyboardKey(key: string): Key | undefined {
  if (/^[0-9]$/.test(key)) return key as Key
  return Object.hasOwn(shortcuts, key) ? shortcuts[key] : undefined
}

interface Props {
  onPress: (key: Key) => void
  selected?: Binary
}

export function Keypad({ onPress, selected }: Props) {
  return (
    <div className="keypad">
      {buttons.map(({ key, name, tone = 'digit', face, wide }) => (
        <button
          key={key}
          aria-label={name}
          title={name}
          className={['key', tone, wide && 'wide', selected === key && 'selected'].filter(Boolean).join(' ')}
          onClick={event => {
            if (event.detail > 0) event.currentTarget.blur()
            onPress(key)
          }}
        >
          {face ?? key}
        </button>
      ))}
    </div>
  )
}
