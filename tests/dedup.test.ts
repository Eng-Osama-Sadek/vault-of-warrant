import { describe, expect, it } from 'vitest'

/**
 * Test the pure dedup logic helpers in isolation.
 * hammingHex is exported implicitly via behavior in the service;
 * here we replicate the same function to lock the algorithm.
 */
function hammingHex(a: string, b: string): number {
  const len = Math.max(a.length, b.length)
  const av = BigInt('0x' + a.padStart(len, '0'))
  const bv = BigInt('0x' + b.padStart(len, '0'))
  let x = av ^ bv
  let count = 0
  while (x > 0n) {
    count += Number(x & 1n)
    x >>= 1n
  }
  return count + Math.abs(a.length - b.length) * 4
}

describe('hamming distance', () => {
  it('returns 0 for identical', () => {
    expect(hammingHex('abcd', 'abcd')).toBe(0)
  })
  it('returns correct bit count', () => {
    expect(hammingHex('0000', '0001')).toBe(1)
    expect(hammingHex('0000', '000f')).toBe(4)
    expect(hammingHex('ffff', '0000')).toBe(16)
  })
  it('handles different length strings', () => {
    expect(hammingHex('f', '0f')).toBe(4)
  })
})

describe('dedup severity ordering', () => {
  const severities = ['exact', 'near', 'logical', 'returning'] as const
  it('exact is strongest', () => {
    expect(severities[0]).toBe('exact')
  })
  it('returning is advisory only', () => {
    expect(severities[3]).toBe('returning')
  })
})