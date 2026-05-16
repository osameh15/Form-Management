import type { FieldType, FormColumn, FormField, FormRow } from '../types'
import { createColumn, createField, createRow } from '../schema/defaults'

/**
 * Distribute a 12-column row evenly across its columns. Rounds up the
 * remainder so the total always sums to exactly 12. With 1 column → 12,
 * 2 columns → 6/6, 3 columns → 4/4/4. The function mutates `row.columns`
 * in place.
 */
export function rebalanceRow(row: FormRow): FormRow {
  const n = row.columns.length
  if (n === 0) return row
  const base = Math.floor(12 / n)
  let remainder = 12 - base * n
  for (const col of row.columns) {
    col.colSpan = base + (remainder > 0 ? 1 : 0)
    if (remainder > 0) remainder -= 1
  }
  return row
}

export function insertRowAt(rows: FormRow[], index: number, newRow: FormRow): FormRow[] {
  const clamped = Math.max(0, Math.min(index, rows.length))
  return [...rows.slice(0, clamped), newRow, ...rows.slice(clamped)]
}

export function newRowFromPalette(type: FieldType): FormRow {
  const field = createField(type)
  const col = createColumn(field, 12)
  return createRow([col])
}

export function newColumnFromPalette(type: FieldType): FormColumn {
  const field = createField(type)
  return createColumn(field, 12)
}

/** Add a column to a row at the given index. Rebalances `colSpan`. */
export function insertColumnAt(row: FormRow, index: number, column: FormColumn): FormRow {
  const clamped = Math.max(0, Math.min(index, row.columns.length))
  row.columns = [...row.columns.slice(0, clamped), column, ...row.columns.slice(clamped)]
  return rebalanceRow(row)
}

/** Remove a column by index. Rebalances `colSpan`. Returns the removed column or null. */
export function removeColumnAt(row: FormRow, index: number): FormColumn | null {
  if (index < 0 || index >= row.columns.length) return null
  const removed = row.columns.splice(index, 1)[0]
  rebalanceRow(row)
  return removed ?? null
}

/** Remove rows that have zero columns. Returns the new array. */
export function pruneEmptyRows(rows: FormRow[]): FormRow[] {
  return rows.filter(r => r.columns.length > 0)
}

/**
 * Auto-generate a unique field `name` (the parameter key) as
 * `<type>_<counter>` — e.g. `text_1`, `number_2`, `select_1`. Scans
 * every existing field name across all rows and bumps the counter until
 * the candidate is free. This mirrors the original DataGenCloud builder:
 * the name is derived from the field *type*, NOT a slug of the label,
 * and the label is left for the designer to fill in.
 */
export function generateUniqueFieldName(type: FieldType, rows: FormRow[]): string {
  const existing = new Set<string>()
  for (const row of rows) {
    for (const col of row.columns) {
      const n = col.field?.name
      if (n) existing.add(n)
    }
  }
  let counter = 1
  let candidate = `${type}_${counter}`
  while (existing.has(candidate)) {
    counter += 1
    candidate = `${type}_${counter}`
  }
  return candidate
}

/** Reverse-find the (row, column) indices for a given field id. */
export function findFieldPosition(rows: FormRow[], fieldId: string): { rowIndex: number, colIndex: number } | null {
  for (let r = 0; r < rows.length; r++) {
    const cols = rows[r].columns
    for (let c = 0; c < cols.length; c++) {
      if (cols[c].field.id === fieldId) {
        return { rowIndex: r, colIndex: c }
      }
    }
  }
  return null
}

/** Walk every field in row order. */
export function eachField(rows: FormRow[], fn: (field: FormField, ri: number, ci: number) => void) {
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].columns.length; c++) {
      fn(rows[r].columns[c].field, r, c)
    }
  }
}
