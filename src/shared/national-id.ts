/**
 * Egyptian National ID (14 digits) validation.
 * Layout:
 *   1           century (2 -> 1900s, 3 -> 2000s)
 *   2-7         YYMMDD
 *   8-9         governorate code
 *   10-13       serial (with gender: 13th digit odd = male, even = female)
 *   14          check digit (we validate structurally, no published checksum)
 */

const GOVERNORATES = new Set([
  '01','02','03','04','05','06','07','08','09','10','11','12','13','14',
  '15','16','17','18','19','20','21','22','23','24','25','26','27','28',
  '29','30','31','32','33','34','35','88'
])

export interface NationalIdParseResult {
  ok: boolean
  error?: string
  birthDate?: string // YYYY-MM-DD
  governorate?: string
  gender?: 'male' | 'female'
  normalized?: string
}

export function normalizeDigits(input: string): string {
  const arabic = '٠١٢٣٤٥٦٧٨٩'
  const persian = '۰۱۲۳۴۵۶۷۸۹'
  let out = ''
  for (const ch of input) {
    const iA = arabic.indexOf(ch)
    const iP = persian.indexOf(ch)
    if (iA >= 0) out += String(iA)
    else if (iP >= 0) out += String(iP)
    else out += ch
  }
  return out
}

export function parseNationalId(raw: string): NationalIdParseResult {
  const normalized = normalizeDigits(raw).replace(/[\s-]/g, '')
  if (!/^\d{14}$/.test(normalized)) {
    return { ok: false, error: 'الرقم القومي يجب أن يتكون من 14 رقمًا' }
  }
  const centuryDigit = normalized[0]
  const century = centuryDigit === '2' ? 1900 : centuryDigit === '3' ? 2000 : null
  if (century === null) {
    return { ok: false, error: 'رقم القرن غير صحيح (2 أو 3)' }
  }
  const yy = Number(normalized.slice(1, 3))
  const mm = Number(normalized.slice(3, 5))
  const dd = Number(normalized.slice(5, 7))
  if (mm < 1 || mm > 12) return { ok: false, error: 'شهر الميلاد غير صحيح' }
  if (dd < 1 || dd > 31) return { ok: false, error: 'يوم الميلاد غير صحيح' }
  const year = century + yy
  const date = new Date(Date.UTC(year, mm - 1, dd))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== mm ||
    date.getUTCDate() !== dd
  ) {
    return { ok: false, error: 'تاريخ الميلاد غير صالح' }
  }
  const gov = normalized.slice(7, 9)
  if (!GOVERNORATES.has(gov)) {
    return { ok: false, error: 'كود المحافظة غير صحيح' }
  }
  const serial = normalized.slice(9, 13)
  const genderDigit = Number(serial[3])
  const gender: 'male' | 'female' = genderDigit % 2 === 0 ? 'female' : 'male'
  const birthDate = `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
  return { ok: true, birthDate, governorate: gov, gender, normalized }
}

export function isValidNationalId(raw: string): boolean {
  return parseNationalId(raw).ok
}