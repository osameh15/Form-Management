/**
 * Legacy "colon-string" format helper.
 *
 * This is an opt-in compatibility layer for backends that store form
 * field metadata as a single string of the form
 *
 *     "rowIndex:0, colIndex:0, colSpan:12, label:My Label,
 *      placeholder:..., options:[A,B,C], dateType:date,
 *      dateColumns:1, dateMode:single"
 *
 * The DataGenCloud platform is the canonical example. This module's
 * canonical schema is plain JSON — these helpers exist solely so a
 * consumer can map a legacy column ↔ JSON without having to write the
 * fragile parser themselves.
 *
 * Importable as `nuxt-form-management/legacy`.
 */

import type { FormField, FieldType } from '../types'

export interface LegacyPosition {
  rowIndex: number
  colIndex: number
  colSpan: number
}

export interface LegacyParsedField {
  position: LegacyPosition
  label: string
  placeholder?: string
  options: string[]
  dateMode: 'single' | 'range' | 'multi'
  dateType: 'date' | 'datetime' | 'time'
  dateColumns: number
}

const DEFAULT_PARSED: LegacyParsedField = {
  position: { rowIndex: 0, colIndex: 0, colSpan: 12 },
  label: '',
  placeholder: undefined,
  options: [],
  dateMode: 'single',
  dateType: 'date',
  dateColumns: 1,
}

/**
 * Parse a legacy option string. The `fieldType` argument disambiguates
 * date-only properties from generic ones.
 *
 * The split is `,` outside square brackets so an `options:[A,B,C]` value
 * survives intact. Whitespace around keys / values is trimmed.
 */
export function parseLegacy(optionString: string, _fieldType?: FieldType | string): LegacyParsedField {
  const result: LegacyParsedField = {
    ...DEFAULT_PARSED,
    options: [],
    position: { ...DEFAULT_PARSED.position },
  }

  if (!optionString || typeof optionString !== 'string') {
    return result
  }

  // Split on commas not inside [...].
  const pairs = optionString.split(/,\s*(?![^[]*])/)

  for (const pair of pairs) {
    const colon = pair.indexOf(':')
    if (colon === -1) continue
    const key = pair.slice(0, colon).trim()
    const value = pair.slice(colon + 1).trim()

    switch (key) {
      case 'rowIndex':
        result.position.rowIndex = parseInt(value, 10) || 0
        break
      case 'colIndex':
        result.position.colIndex = parseInt(value, 10) || 0
        break
      case 'colSpan':
        result.position.colSpan = parseInt(value, 10) || 12
        break
      case 'label':
        result.label = value
        break
      case 'placeholder':
        result.placeholder = value
        break
      case 'options':
        if (value.startsWith('[') && value.endsWith(']')) {
          const inner = value.slice(1, -1)
          result.options = inner
            ? inner.split(',').map(s => s.trim()).filter(Boolean)
            : []
        }
        break
      case 'dateType':
        if (value === 'date' || value === 'datetime' || value === 'time') {
          result.dateType = value
        }
        break
      case 'dateMode':
        if (value === 'single' || value === 'range' || value === 'multi') {
          result.dateMode = value
        }
        break
      case 'dateColumns':
        result.dateColumns = parseInt(value, 10) || 1
        break
      default:
        // Unknown legacy key — silently ignored, forward-compat.
        break
    }
  }

  return result
}

export interface SerializeLegacyInput {
  field: FormField
  position: LegacyPosition
}

/**
 * Build a legacy option string from a field plus its (rowIndex, colIndex,
 * colSpan) triple. Only properties present on the field type are emitted.
 */
export function serializeLegacy({ field, position }: SerializeLegacyInput): string {
  const parts: string[] = []
  parts.push(`rowIndex:${position.rowIndex}`)
  parts.push(`colIndex:${position.colIndex}`)
  parts.push(`colSpan:${position.colSpan}`)
  parts.push(`label:${field.label ?? ''}`)
  if (field.placeholder) {
    parts.push(`placeholder:${field.placeholder}`)
  }
  if (field.type === 'select') {
    const options = (field as { options?: string[] }).options ?? []
    parts.push(`options:[${options.join(',')}]`)
  }
  if (field.type === 'date') {
    const f = field as {
      dateType?: 'date' | 'datetime' | 'time'
      dateMode?: 'single' | 'range' | 'multi'
      dateColumns?: number
    }
    parts.push(`dateType:${f.dateType ?? 'date'}`)
    parts.push(`dateMode:${f.dateMode ?? 'single'}`)
    parts.push(`dateColumns:${f.dateColumns ?? 1}`)
  }
  return parts.join(', ')
}
