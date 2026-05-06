import { describe, it, expect } from 'vitest'
import { parseLegacy, serializeLegacy } from '../src/runtime/schema/legacy'
import { createField } from '../src/runtime/schema/defaults'

describe('parseLegacy', () => {
  it('parses position, label, placeholder, options for a select field', () => {
    const r = parseLegacy(
      'rowIndex:1, colIndex:0, colSpan:6, label:Operator, placeholder:Pick one, options:[A,B,C]',
      'select',
    )
    expect(r.position).toEqual({ rowIndex: 1, colIndex: 0, colSpan: 6 })
    expect(r.label).toBe('Operator')
    expect(r.placeholder).toBe('Pick one')
    expect(r.options).toEqual(['A', 'B', 'C'])
  })

  it('handles empty option lists', () => {
    const r = parseLegacy('label:X, options:[]', 'select')
    expect(r.options).toEqual([])
  })

  it('parses date-specific properties', () => {
    const r = parseLegacy(
      'rowIndex:0, colIndex:0, colSpan:12, label:When, dateType:datetime, dateMode:range, dateColumns:2',
      'date',
    )
    expect(r.dateType).toBe('datetime')
    expect(r.dateMode).toBe('range')
    expect(r.dateColumns).toBe(2)
  })

  it('returns defaults for empty input', () => {
    const r = parseLegacy('')
    expect(r.position).toEqual({ rowIndex: 0, colIndex: 0, colSpan: 12 })
    expect(r.label).toBe('')
    expect(r.options).toEqual([])
    expect(r.dateMode).toBe('single')
    expect(r.dateType).toBe('date')
  })

  it('ignores unknown keys silently', () => {
    const r = parseLegacy('label:X, mystery:42, colSpan:6')
    expect(r.label).toBe('X')
    expect(r.position.colSpan).toBe(6)
  })
})

describe('serializeLegacy', () => {
  it('emits text-field option string', () => {
    const f = createField('text')
    f.label = 'Operator'
    f.placeholder = 'name'
    const s = serializeLegacy({ field: f, position: { rowIndex: 0, colIndex: 0, colSpan: 12 } })
    expect(s).toContain('rowIndex:0')
    expect(s).toContain('colSpan:12')
    expect(s).toContain('label:Operator')
    expect(s).toContain('placeholder:name')
  })

  it('emits select options', () => {
    const f = createField('select') as ReturnType<typeof createField> & { options: string[] }
    f.label = 'Color'
    f.options = ['Red', 'Green', 'Blue']
    const s = serializeLegacy({ field: f, position: { rowIndex: 0, colIndex: 0, colSpan: 6 } })
    expect(s).toContain('options:[Red,Green,Blue]')
  })

  it('emits date properties', () => {
    const f = createField('date') as ReturnType<typeof createField> & {
      dateType: 'datetime'
      dateMode: 'range'
      dateColumns: number
    }
    f.label = 'When'
    f.dateType = 'datetime'
    f.dateMode = 'range'
    f.dateColumns = 2
    const s = serializeLegacy({ field: f, position: { rowIndex: 0, colIndex: 0, colSpan: 12 } })
    expect(s).toContain('dateType:datetime')
    expect(s).toContain('dateMode:range')
    expect(s).toContain('dateColumns:2')
  })
})

describe('legacy round-trip', () => {
  it('round-trips a select field', () => {
    const f = createField('select') as ReturnType<typeof createField> & { options: string[] }
    f.label = 'Color'
    f.options = ['Red', 'Green', 'Blue']
    f.placeholder = 'pick'
    const pos = { rowIndex: 2, colIndex: 1, colSpan: 6 }
    const s = serializeLegacy({ field: f, position: pos })
    const parsed = parseLegacy(s, 'select')
    expect(parsed.position).toEqual(pos)
    expect(parsed.label).toBe('Color')
    expect(parsed.placeholder).toBe('pick')
    expect(parsed.options).toEqual(['Red', 'Green', 'Blue'])
  })

  it('round-trips a date field', () => {
    const f = createField('date') as ReturnType<typeof createField> & {
      dateMode: 'single'
      dateType: 'date'
      dateColumns: number
    }
    f.label = 'Created'
    f.dateMode = 'single'
    f.dateType = 'date'
    f.dateColumns = 1
    const pos = { rowIndex: 0, colIndex: 0, colSpan: 12 }
    const s = serializeLegacy({ field: f, position: pos })
    const parsed = parseLegacy(s, 'date')
    expect(parsed.dateMode).toBe('single')
    expect(parsed.dateType).toBe('date')
    expect(parsed.dateColumns).toBe(1)
    expect(parsed.label).toBe('Created')
    expect(parsed.position).toEqual(pos)
  })
})
