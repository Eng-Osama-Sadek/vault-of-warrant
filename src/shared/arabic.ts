/**
 * Arabic normalization:
 *  - unify alef (أ إ آ ٱ) -> ا
 *  - alef maqsurah ى -> ي
 *  - teh marbutah ة -> ه
 *  - hamza forms ؤ ئ -> و / ي  (kept simple: ؤ->و, ئ->ي)
 *  - strip diacritics (tashkeel), tatweel
 *  - convert arabic-indic digits -> ascii
 *  - collapse whitespace
 */
const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const ALEF_RE = /[أإآٱ]/g
const YEH_RE = /ى/g
const TEH_MARBUTAH_RE = /ة/g
const HAMZA_WAW_RE = /ؤ/g
const HAMZA_YEH_RE = /ئ/g
const AR_DIGITS_RE = /[٠-٩]/g
const FA_DIGITS_RE = /[۰-۹]/g

export function normalizeArabic(input: string): string {
  if (!input) return ''
  let out = input.normalize('NFKC')
  out = out.replace(AR_DIGITS_RE, (d) => String(d.charCodeAt(0) - 0x0660))
  out = out.replace(FA_DIGITS_RE, (d) => String(d.charCodeAt(0) - 0x06f0))
  out = out.replace(DIACRITICS_RE, '')
  out = out.replace(ALEF_RE, 'ا')
  out = out.replace(YEH_RE, 'ي')
  out = out.replace(TEH_MARBUTAH_RE, 'ه')
  out = out.replace(HAMZA_WAW_RE, 'و')
  out = out.replace(HAMZA_YEH_RE, 'ي')
  out = out.replace(/\s+/g, ' ').trim()
  return out.toLowerCase()
}

export function toAsciiDigits(input: string): string {
  return input
    .replace(AR_DIGITS_RE, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(FA_DIGITS_RE, (d) => String(d.charCodeAt(0) - 0x06f0))
}