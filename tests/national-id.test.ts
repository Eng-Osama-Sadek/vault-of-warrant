import { describe, expect, it } from 'vitest'
import { isValidNationalId, normalizeDigits, parseNationalId } from '../src/shared/national-id'

describe('normalizeDigits', () => {
  it('converts arabic-indic digits to ascii', () => {
    expect(normalizeDigits('١٢٣٤٥٦٧٨٩٠')).toBe('1234567890')
  })
  it('converts persian digits to ascii', () => {
    expect(normalizeDigits('۱۲۳۴')).toBe('1234')
  })
  it('keeps ascii intact', () => {
    expect(normalizeDigits('2024')).toBe('2024')
  })
})

describe('parseNationalId', () => {
  it('accepts a valid 1900s id', () => {
    // Born 1990-05-12, Cairo (01), male, serial 1234, check any digit
    const id = '29005120112345'
    const r = parseNationalId(id)
    expect(r.ok).toBe(true)
    expect(r.birthDate).toBe('1990-05-12')
    expect(r.governorate).toBe('01')
    expect(r.gender).toBe('female') // last serial digit 4 => even => female
  })

  it('accepts a valid 2000s id', () => {
    const id = '30101011234567' // born 2001-01-01, Cairo
    const r = parseNationalId(id)
    expect(r.ok).toBe(true)
    expect(r.birthDate).toBe('2001-01-01')
  })

  it('rejects invalid length', () => {
    expect(parseNationalId('123').ok).toBe(false)
    expect(parseNationalId('123456789012345').ok).toBe(false)
  })

  it('rejects bad century', () => {
    expect(parseNationalId('19005120112345').ok).toBe(false)
  })

  it('rejects invalid month', () => {
    expect(parseNationalId('29913120112345').ok).toBe(false) // month 13
  })

  it('rejects invalid day for month', () => {
    expect(parseNationalId('29902300112345').ok).toBe(false) // Feb 30
  })

  it('rejects invalid governorate', () => {
    expect(parseNationalId('29905129912345').ok).toBe(false) // governorate 99
  })

  it('accepts normalized arabic digits', () => {
    expect(isValidNationalId('٢٩٠٠٥١٢٠١١٢٣٤٥')).toBe(true)
  })
})