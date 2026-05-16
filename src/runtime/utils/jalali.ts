/**
 * Jalali ↔ Gregorian calendar conversion.
 *
 * Implementation of the standard astronomical / Birashk algorithm. The
 * reference implementation is widely reproduced in the public domain;
 * this version is adapted from "jalaali-js" (MIT, by Behrang Noruzi
 * Niya) reduced to the four functions we actually need.
 *
 * All inputs are integer year / month / day in CIVIL (proleptic) form.
 * No time-of-day handling, no timezone math, no Date objects.
 */

export interface YearMonthDay {
  year: number
  month: number
  day: number
}

/** Is the given Jalali year a leap year (366 days)? */
export function jalaliIsLeapYear(year: number): boolean {
  return jalCal(year).leap === 0
}

/** Days in the given Jalali month (1-12). */
export function jalaliDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) {
    throw new RangeError(`Jalali month out of range: ${month}`)
  }
  if (month <= 6) return 31
  if (month <= 11) return 30
  return jalaliIsLeapYear(year) ? 30 : 29
}

/** Convert Gregorian Y/M/D → Jalali Y/M/D. */
export function gregorianToJalali(g: YearMonthDay): YearMonthDay {
  return d2j(g2d(g.year, g.month, g.day))
}

/** Convert Jalali Y/M/D → Gregorian Y/M/D. */
export function jalaliToGregorian(j: YearMonthDay): YearMonthDay {
  return d2g(j2d(j.year, j.month, j.day))
}

/* ---------- Internal: Julian-day intermediate representation ---------- */

function div(a: number, b: number): number {
  return ~~(a / b)
}

function mod(a: number, b: number): number {
  return a - ~~(a / b) * b
}

interface JalCalResult {
  leap: number
  gy: number
  march: number
}

function jalCal(jy: number): JalCalResult {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
    1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
  ]
  const bl = breaks.length
  const gy = jy + 621
  let leapJ = -14
  let jp = breaks[0]
  if (jy < jp || jy >= breaks[bl - 1]) {
    throw new RangeError(`Jalali year out of range: ${jy}`)
  }
  let jump = 0
  let jm = 0
  for (let i = 1; i < bl; i += 1) {
    jm = breaks[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4)
    jp = jm
  }
  let n = jy - jp
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4)
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150
  const march = 20 + leapJ - leapG
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33
  let leap = mod(mod(n + 1, 33) - 1, 4)
  if (leap === -1) leap = 4
  return { leap, gy, march }
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy)
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1
}

function d2j(jdn: number): YearMonthDay {
  const gy = d2g(jdn).year
  let jy = gy - 621
  const r = jalCal(jy)
  const jdn1f = g2d(gy, 3, r.march)
  let k = jdn - jdn1f
  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31)
      const jd = mod(k, 31) + 1
      return { year: jy, month: jm, day: jd }
    }
    k -= 186
  }
  else {
    jy -= 1
    k += 179
    if (r.leap === 1) k += 1
  }
  const jm = 7 + div(k, 30)
  const jd = mod(k, 30) + 1
  return { year: jy, month: jm, day: jd }
}

function g2d(gy: number, gm: number, gd: number): number {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5)
    + gd - 34840408
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752
  return d
}

function d2g(jdn: number): YearMonthDay {
  let j = 4 * jdn + 139361631
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = div(mod(j, 1461), 4) * 5 + 308
  const gd = div(mod(i, 153), 5) + 1
  const gm = mod(div(i, 153), 12) + 1
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6)
  return { year: gy, month: gm, day: gd }
}

/* ---------- Convenience helpers ---------- */

/** Parse a `YYYY-MM-DD` Gregorian ISO date into Y/M/D ints. */
export function parseIsoDate(iso: string): YearMonthDay {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) throw new RangeError(`Invalid ISO date: "${iso}"`)
  return {
    year: Number.parseInt(m[1]!, 10),
    month: Number.parseInt(m[2]!, 10),
    day: Number.parseInt(m[3]!, 10),
  }
}

/** Format Y/M/D ints as a Gregorian `YYYY-MM-DD` ISO date string. */
export function formatIsoDate(d: YearMonthDay): string {
  return `${pad4(d.year)}-${pad2(d.month)}-${pad2(d.day)}`
}

/** Format Y/M/D ints as a Jalali `YYYY/MM/DD` display string. */
export function formatJalaliDisplay(d: YearMonthDay): string {
  return `${pad4(d.year)}/${pad2(d.month)}/${pad2(d.day)}`
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

function pad4(n: number): string {
  return n.toString().padStart(4, '0')
}

/** Days in the given Gregorian month (1-12). */
export function gregorianDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) {
    throw new RangeError(`Gregorian month out of range: ${month}`)
  }
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    return leap ? 29 : 28
  }
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]!
}

/** Today's date in the given calendar system, derived from the host clock. */
export function todayIn(calendar: 'gregorian' | 'jalali'): YearMonthDay {
  const now = new Date()
  const g = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  }
  return calendar === 'gregorian' ? g : gregorianToJalali(g)
}
