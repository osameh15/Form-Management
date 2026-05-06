import { describe, it, expect, vi } from 'vitest'
import {
  createField,
  createColumn,
  createRow,
  createSchema,
} from '../src/runtime/schema/defaults'
import { serialize, parse } from '../src/runtime/schema/serialize'
import type { FieldType, FormField, FormSchema } from '../src/runtime/types'

const ALL_TYPES: FieldType[] = [
  'text',
  'number',
  'select',
  'checkbox',
  'textarea',
  'date',
]

function buildAllTypesSchema(): FormSchema {
  const rows = ALL_TYPES.map((type) => {
    const f = createField(type)
    f.name = type
    f.label = type[0].toUpperCase() + type.slice(1)
    f.required = type === 'text'
    if (type === 'number') {
      ;(f as Extract<FormField, { type: 'number' }>).unit = 'kg'
    }
    if (type === 'select') {
      ;(f as Extract<FormField, { type: 'select' }>).options = ['A', 'B', 'C']
    }
    if (type === 'date') {
      const d = f as Extract<FormField, { type: 'date' }>
      d.dateMode = 'range'
      d.dateType = 'datetime'
      d.dateColumns = 2
    }
    return createRow([createColumn(f, 12)])
  })
  return createSchema({
    formName: 'All-Types Form',
    rows,
    metadata: { ownerId: 'tester', tags: ['unit', 'roundtrip'] },
  })
}

describe('schema serialize/parse round-trip', () => {
  it('preserves every field type through JSON round-trip', () => {
    const original = buildAllTypesSchema()
    const json = serialize(original)
    const parsed = parse(json)
    expect(parsed).toEqual(original)
  })

  it('preserves metadata and timestamps', () => {
    const original = createSchema({
      formName: 'Meta',
      rows: [createRow([createColumn(createField('text'), 12)])],
      metadata: { complex: 'X', plant: 'Y' },
    })
    original.createdAt = '2026-01-01T00:00:00Z'
    original.updatedAt = '2026-01-02T00:00:00Z'

    const parsed = parse(serialize(original))
    expect(parsed.metadata).toEqual({ complex: 'X', plant: 'Y' })
    expect(parsed.createdAt).toBe('2026-01-01T00:00:00Z')
    expect(parsed.updatedAt).toBe('2026-01-02T00:00:00Z')
  })

  it('pretty-prints when requested', () => {
    const s = createSchema({
      formName: 'Pretty',
      rows: [createRow([createColumn(createField('text'), 12)])],
    })
    const pretty = serialize(s, true)
    expect(pretty).toMatch(/\n {2}"schemaVersion"/)
  })

  it('rejects non-object JSON input', () => {
    expect(() => parse('null')).toThrow(/must be a JSON object/)
    expect(() => parse('[]')).toThrow(/must be a JSON object/)
    expect(() => parse('"x"')).toThrow(/must be a JSON object/)
  })

  it('rejects malformed JSON with a clear message', () => {
    expect(() => parse('{not json')).toThrow(/Could not parse FormSchema JSON/)
  })

  it('warns but parses when schemaVersion is newer than supported', () => {
    const original = buildAllTypesSchema()
    const cloned = JSON.parse(JSON.stringify(original))
    cloned.schemaVersion = 99
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const parsed = parse(JSON.stringify(cloned))
    expect(parsed.schemaVersion).toBe(99)
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Parsing schema with version 99'),
    )
    warn.mockRestore()
  })
})
