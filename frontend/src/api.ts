export type Binary = 'add' | 'subtract' | 'multiply' | 'divide' | 'power'
export type Unary = 'sqrt' | 'percent'
export type Calculation =
  | { operation: Binary; a: number; b: number }
  | { operation: Unary; a: number }

export async function calculate(input: Calculation): Promise<number> {
  let response: Response
  try {
    response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(6000),
    })
  } catch {
    throw new Error('Cannot reach the calculator. Try again.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok && typeof data?.error === 'string') {
    throw new Error(data.error)
  }
  if (!response.ok || !Number.isFinite(data?.result)) {
    throw new Error('Unexpected response. Try again.')
  }
  return data.result
}
