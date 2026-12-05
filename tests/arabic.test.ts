import { describe, expect, it } from 'vitest'
import { normalizeArabic, toAsciiDigits } from '../src/shared/arabic'

describe('normalizeArabic', () => {
  it('unifies alef forms', () => {
    expect(normalizeArabic('أحمد')).toBe('احمد')
    expect(normalizeArabic('إبراهيم')).toBe('ابراهيم')
    expect(normalizeArabic('آدم')).toBe('ادم')
  })

  it('unifies alef maqsurah to yeh', () => {
    expect(normalizeArabic('مصطفى')).toBe('مصطفي')
  })

  it('unifies teh marbutah to heh', () => {
    expect(normalizeArabic('فاطمة')).toBe('فاطمه')
  })

  it('strips tashkeel', () => {
    expect(normalizeArabic('مُحَمَّد')).toBe('محمد')
  })

  it('removes tatweel', () => {
    expect(normalizeArabic('محمـــد')).toBe('محمد')
  })

  it('converts arabic-indic digits', () => {
    expect(normalizeArabic('رقم ١٢٣')).toBe('رقم 123')
  })

  it('collapses whitespace', () => {
    expect(normalizeArabic('  علي   حسن  ')).toBe('علي حسن')
  })

  it('lowercases latin', () => {
    expect(normalizeArabic('Ahmed')).toBe('ahmed')
  })
})

describe('toAsciiDigits', () => {
  it('handles arabic and persian', () => {
    expect(toAsciiDigits('١٢٣۴۵')).toBe('12345')
  })
})