import { describe, it, expect } from 'vitest'
import {
  createField,
  createColumn,
  createRow,
  createSchema,
  generateId,
  isSupportedFieldType,
} from '../src/runtime/schema/defaults'

describe('createField', () => {
  it('produces a number field with empty unit', () => {
    const f = createField('number') as ReturnType<typeof createField> & { unit?: string }
    expect(f.type).toBe('number')
    expect(f.unit).toBe('')
  })

  it('produces a select field with empty options', () => {
    const f = createField('select') as ReturnType<typeof createField> & { options?: string[] }
    expect(f.type).toBe('select')
    expect(f.options).toEqual([])
  })

  it('produces a date field with single/date defaults', () => {
    const f = createField('date') as ReturnType<typeof createField> & {
      dateMode: string
      dateType: string
      dateColumns: number
    }
    expect(f.dateMode).toBe('single')
    expect(f.dateType).toBe('date')
    expect(f.dateColumns).toBe(1)
  })

  it('throws TypeError naming the unknown type and listing supported', () => {
    // @ts-expect-error — testing runtime guard
    expect(() => createField('color')).toThrow(TypeError)
    try {
      // @ts-expect-error — intentional
      createField('color')
    }
    catch (e) {
      expect((e as Error).message).toMatch(/Unknown field type "color"/)
      expect((e as Error).message).toMatch(/text, number, select, checkbox, textarea, date/)
    }
  })
})

describe('factories return unique IDs', () => {
  it('creates unique field/column/row/schema IDs', () => {
    const ids = new Set<string>()
    for (let i = 0; i < 50; i++) {
      ids.add(createField('text').id)
      ids.add(createColumn(createField('text')).id)
      ids.add(createRow().id)
      ids.add(createSchema().formId)
    }
    expect(ids.size).toBe(200)
  })

  it('generateId honors the prefix', () => {
    expect(generateId('row')).toMatch(/^row-/)
    expect(generateId('field')).toMatch(/^field-/)
  })
})

describe('isSupportedFieldType', () => {
  it('accepts all v1 types', () => {
    for (const t of ['text', 'number', 'select', 'checkbox', 'textarea', 'date']) {
      expect(isSupportedFieldType(t)).toBe(true)
    }
  })
  it('rejects unknown types', () => {
    expect(isSupportedFieldType('color')).toBe(false)
    expect(isSupportedFieldType('')).toBe(false)
  })
})
