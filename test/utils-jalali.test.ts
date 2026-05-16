import { describe, it, expect } from 'vitest'
import {
  formatIsoDate,
  formatJalaliDisplay,
  gregorianDaysInMonth,
  gregorianToJalali,
  jalaliDaysInMonth,
  jalaliIsLeapYear,
  jalaliToGregorian,
  parseIsoDate,
} from '../src/runtime/utils/jalali'

interface Pair {
  g: { year: number, month: number, day: number }
  j: { year: number, month: number, day: number }
  note?: string
}

/**
 * Reference pairs. Cross-checked against the Iranian Calendar / Wikipedia
 * and the `jalaali-js` test fixtures.
 */
const PAIRS: Pair[] = [
  { g: { year: 1979, month: 2, day: 11 }, j: { year: 1357, month: 11, day: 22 } }, // 22 Bahman 1357
  { g: { year: 1990, month: 3, day: 21 }, j: { year: 1369, month: 1, day: 1 }, note: 'Nowruz' },
  { g: { year: 2000, month: 1, day: 1 }, j: { year: 1378, month: 10, day: 11 } },
  { g: { year: 2024, month: 3, day: 20 }, j: { year: 1403, month: 1, day: 1 } },
  { g: { year: 2024, month: 12, day: 31 }, j: { year: 1403, month: 10, day: 11 } },
  { g: { year: 2025, month: 3, day: 21 }, j: { year: 1404, month: 1, day: 1 } },
  { g: { year: 1995, month: 7, day: 4 }, j: { year: 1374, month: 4, day: 13 } },
  { g: { year: 2016, month: 3, day: 20 }, j: { year: 1395, month: 1, day: 1 } }, // leap-year boundary
  { g: { year: 2017, month: 3, day: 21 }, j: { year: 1396, month: 1, day: 1 } },
  { g: { year: 2020, month: 8, day: 13 }, j: { year: 1399, month: 5, day: 23 } },
]

describe('jalali ↔ gregorian conversion', () => {
  for (const { g, j, note } of PAIRS) {
    const tag = note ? ` (${note})` : ''
    it(`gregorianToJalali ${g.year}-${g.month}-${g.day} → ${j.year}/${j.month}/${j.day}${tag}`, () => {
      expect(gregorianToJalali(g)).toEqual(j)
    })
    it(`jalaliToGregorian ${j.year}/${j.month}/${j.day} → ${g.year}-${g.month}-${g.day}${tag}`, () => {
      expect(jalaliToGregorian(j)).toEqual(g)
    })
  }

  it('round-trips every pair', () => {
    for (const { g } of PAIRS) {
      expect(jalaliToGregorian(gregorianToJalali(g))).toEqual(g)
    }
  })
})

describe('jalali leap-year and month-length', () => {
  it('identifies 1391 (= 2012-2013) as leap', () => {
    expect(jalaliIsLeapYear(1391)).toBe(true)
  })

  it('identifies 1390 as non-leap', () => {
    expect(jalaliIsLeapYear(1390)).toBe(false)
  })

  it('returns 31 days for months 1-6', () => {
    for (let m = 1; m <= 6; m += 1) expect(jalaliDaysInMonth(1400, m)).toBe(31)
  })

  it('returns 30 days for months 7-11', () => {
    for (let m = 7; m <= 11; m += 1) expect(jalaliDaysInMonth(1400, m)).toBe(30)
  })

  it('returns 30 days for Esfand in a leap year, 29 otherwise', () => {
    expect(jalaliDaysInMonth(1391, 12)).toBe(30)
    expect(jalaliDaysInMonth(1390, 12)).toBe(29)
  })

  it('rejects out-of-range months', () => {
    expect(() => jalaliDaysInMonth(1400, 0)).toThrow()
    expect(() => jalaliDaysInMonth(1400, 13)).toThrow()
  })
})

describe('gregorian month-length', () => {
  it('returns 29 days for Feb in a leap year', () => {
    expect(gregorianDaysInMonth(2024, 2)).toBe(29)
  })

  it('returns 28 days for Feb in a non-leap year', () => {
    expect(gregorianDaysInMonth(2023, 2)).toBe(28)
  })

  it('handles century rule (1900 not leap, 2000 leap)', () => {
    expect(gregorianDaysInMonth(1900, 2)).toBe(28)
    expect(gregorianDaysInMonth(2000, 2)).toBe(29)
  })

  it('rejects out-of-range months', () => {
    expect(() => gregorianDaysInMonth(2024, 0)).toThrow()
    expect(() => gregorianDaysInMonth(2024, 13)).toThrow()
  })
})

describe('ISO parse / format helpers', () => {
  it('round-trips an ISO date', () => {
    const iso = '2024-03-20'
    expect(formatIsoDate(parseIsoDate(iso))).toBe(iso)
  })

  it('formats Jalali display with zero-padding', () => {
    expect(formatJalaliDisplay({ year: 1403, month: 1, day: 1 })).toBe('1403/01/01')
  })

  it('rejects an invalid ISO date', () => {
    expect(() => parseIsoDate('not-a-date')).toThrow()
  })
})
