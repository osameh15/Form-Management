import { describe, it, expect } from 'vitest'
import {
  createField,
  createColumn,
  createRow,
  createSchema,
} from '../src/runtime/schema/defaults'
import { validateSchema, validateSubmission } from '../src/runtime/schema/validate'
import type { FormField } from '../src/runtime/types'

function namedField(type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea' | 'date', name: string, label = name): FormField {
  const f = createField(type)
  f.name = name
  f.label = label
  return f
}

describe('validateSchema', () => {
  it('passes a minimal valid schema', () => {
    const schema = createSchema({
      formName: 'Inspection',
      rows: [createRow([createColumn(namedField('text', 'operator', 'Operator'), 12)])],
    })
    expect(validateSchema(schema).valid).toBe(true)
  })

  it('flags a missing schemaVersion', () => {
    const schema = createSchema({
      formName: 'X',
      rows: [createRow([createColumn(namedField('text', 'a', 'A'), 12)])],
    })
    // @ts-expect-error — intentionally invalidating
    delete schema.schemaVersion
    const r = validateSchema(schema)
    expect(r.valid).toBe(false)
    expect(r.errors[0].code).toBe('schema-version-missing')
  })

  it('flags an empty formName', () => {
    const schema = createSchema({
      formName: '',
      rows: [createRow([createColumn(namedField('text', 'a', 'A'), 12)])],
    })
    const r = validateSchema(schema)
    expect(r.valid).toBe(false)
    expect(r.errors.find(e => e.code === 'form-name-missing')).toBeTruthy()
  })

  it('flags zero-field schemas', () => {
    const schema = createSchema({ formName: 'Empty', rows: [] })
    const r = validateSchema(schema)
    expect(r.errors.find(e => e.code === 'no-fields')).toBeTruthy()
  })

  it('flags row colSpan totals other than 12', () => {
    const a = namedField('text', 'a', 'A')
    const b = namedField('text', 'b', 'B')
    const schema = createSchema({
      formName: 'Bad',
      rows: [createRow([createColumn(a, 6), createColumn(b, 4)])],
    })
    const r = validateSchema(schema)
    const e = r.errors.find(x => x.code === 'row-colspan-mismatch')
    expect(e).toBeTruthy()
    expect(e!.message).toMatch(/total is 10/)
  })

  it('flags rows with more than 3 columns', () => {
    const cols = ['a', 'b', 'c', 'd'].map(n => createColumn(namedField('text', n), 3))
    const schema = createSchema({
      formName: 'TooMany',
      rows: [createRow(cols)],
    })
    const r = validateSchema(schema)
    expect(r.errors.find(e => e.code === 'row-too-many-columns')).toBeTruthy()
  })

  it('flags duplicate field names with both IDs', () => {
    const a = namedField('text', 'op', 'A')
    const b = namedField('text', 'op', 'B')
    const schema = createSchema({
      formName: 'Dup',
      rows: [
        createRow([createColumn(a, 12)]),
        createRow([createColumn(b, 12)]),
      ],
    })
    const r = validateSchema(schema)
    const dup = r.errors.find(e => e.code === 'field-name-duplicate')
    expect(dup).toBeTruthy()
    expect(dup!.message).toMatch(a.id)
  })

  it('flags invalid name characters', () => {
    const f = namedField('text', 'has space', 'X')
    const schema = createSchema({
      formName: 'BadName',
      rows: [createRow([createColumn(f, 12)])],
    })
    const r = validateSchema(schema)
    expect(r.errors.find(e => e.code === 'field-name-invalid')).toBeTruthy()
  })

  it('flags missing label', () => {
    const f = namedField('text', 'op', '')
    const schema = createSchema({
      formName: 'NoLabel',
      rows: [createRow([createColumn(f, 12)])],
    })
    const r = validateSchema(schema)
    expect(r.errors.find(e => e.code === 'field-label-missing')).toBeTruthy()
  })

  it('flags unknown field types but does not throw', () => {
    const f = namedField('text', 'x', 'X')
    ;(f as { type: string }).type = 'color'
    const schema = createSchema({
      formName: 'FwdCompat',
      rows: [createRow([createColumn(f, 12)])],
    })
    const r = validateSchema(schema)
    expect(r.errors.find(e => e.code === 'field-type-unknown')).toBeTruthy()
  })
})

describe('validateSubmission', () => {
  const f1 = namedField('text', 'operator', 'Operator')
  f1.required = true
  const f2 = namedField('text', 'notes', 'Notes')
  f2.required = false
  const schema = createSchema({
    formName: 'Inspection',
    rows: [
      createRow([createColumn(f1, 12)]),
      createRow([createColumn(f2, 12)]),
    ],
  })

  it('reports missing required field as required-missing', () => {
    const r = validateSubmission(schema, { values: { operator: '' } })
    expect(r.valid).toBe(false)
    expect(r.errors[0]).toMatchObject({
      fieldName: 'operator',
      reason: 'required-missing',
    })
  })

  it('treats null and undefined as missing', () => {
    expect(validateSubmission(schema, { values: { operator: null } }).valid).toBe(false)
    expect(validateSubmission(schema, { values: {} }).valid).toBe(false)
  })

  it('passes when all required fields present, even with empty optional', () => {
    const r = validateSubmission(schema, { values: { operator: 'Alice', notes: '' } })
    expect(r.valid).toBe(true)
    expect(r.errors).toHaveLength(0)
  })

  it('accepts a bare values object as the submission', () => {
    const r = validateSubmission(schema, { operator: 'Alice' })
    expect(r.valid).toBe(true)
  })
})
