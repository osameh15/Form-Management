import { describe, it, expect } from 'vitest'
import { generateUniqueFieldName, newColumnFromPalette } from '../src/runtime/builder/layout'
import { createRow } from '../src/runtime/schema/defaults'
import type { FormRow } from '../src/runtime/types'

function rowWithNames(...names: string[]): FormRow {
  const row = createRow()
  for (const name of names) {
    const col = newColumnFromPalette('text')
    col.field.name = name
    row.columns.push(col)
  }
  return row
}

describe('generateUniqueFieldName', () => {
  it('produces <type>_1 for the first field of a type on an empty schema', () => {
    expect(generateUniqueFieldName('text', [])).toBe('text_1')
    expect(generateUniqueFieldName('number', [])).toBe('number_1')
    expect(generateUniqueFieldName('select', [])).toBe('select_1')
    expect(generateUniqueFieldName('checkbox', [])).toBe('checkbox_1')
    expect(generateUniqueFieldName('textarea', [])).toBe('textarea_1')
    expect(generateUniqueFieldName('date', [])).toBe('date_1')
  })

  it('increments the counter past existing same-type names', () => {
    const rows = [rowWithNames('text_1', 'text_2')]
    expect(generateUniqueFieldName('text', rows)).toBe('text_3')
  })

  it('scans every row, not just the first', () => {
    const rows = [rowWithNames('text_1'), rowWithNames('number_1', 'text_2')]
    expect(generateUniqueFieldName('text', rows)).toBe('text_3')
    expect(generateUniqueFieldName('number', rows)).toBe('number_2')
  })

  it('fills the lowest free slot rather than max+1 only when there is no gap', () => {
    // text_1 taken, text_2 free -> next is text_2 (counter walks from 1)
    const rows = [rowWithNames('text_1', 'text_3')]
    expect(generateUniqueFieldName('text', rows)).toBe('text_2')
  })

  it('is unaffected by other field types sharing counters', () => {
    const rows = [rowWithNames('text_1', 'number_1')]
    expect(generateUniqueFieldName('number', rows)).toBe('number_2')
    expect(generateUniqueFieldName('select', rows)).toBe('select_1')
  })
})
