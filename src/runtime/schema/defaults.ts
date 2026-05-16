import {
  SCHEMA_VERSION,
  type FieldType,
  type FormColumn,
  type FormField,
  type FormRow,
  type FormSchema,
  type SelectField,
  type NumberField,
  type DateField,
} from '../types'

const SUPPORTED_FIELD_TYPES: ReadonlyArray<FieldType> = [
  'text',
  'number',
  'select',
  'checkbox',
  'textarea',
  'date',
]

/**
 * Stable IDs for rows / columns / fields and form ids.
 * Uses `crypto.randomUUID()` where available, falls back to a simple
 * timestamp+random string for older browsers and JSDOM environments.
 */
export function generateId(prefix = 'id'): string {
  const randomUuid
    = typeof globalThis !== 'undefined'
      && typeof (globalThis as { crypto?: Crypto }).crypto?.randomUUID === 'function'
      ? (globalThis as { crypto: Crypto }).crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}-${randomUuid}`
}

export function isSupportedFieldType(type: string): type is FieldType {
  return (SUPPORTED_FIELD_TYPES as ReadonlyArray<string>).includes(type)
}

/**
 * Build a default field of the given type. Throws on an unknown type so
 * the builder can not silently create something the renderer does not
 * understand.
 */
export function createField(type: FieldType): FormField {
  const base = {
    id: generateId('field'),
    name: '',
    label: '',
    required: false,
    placeholder: '',
  }

  switch (type) {
    case 'text':
      return { ...base, type: 'text' }
    case 'textarea':
      return { ...base, type: 'textarea' }
    case 'checkbox':
      return { ...base, type: 'checkbox' }
    case 'number':
      return { ...base, type: 'number', unit: '' } satisfies NumberField
    case 'select':
      return { ...base, type: 'select', options: [] } satisfies SelectField
    case 'date':
      return {
        ...base,
        type: 'date',
        dateMode: 'single',
        dateType: 'date',
        calendar: 'gregorian',
        dateColumns: 1,
      } satisfies DateField
    default: {
      const supported = SUPPORTED_FIELD_TYPES.join(', ')
      throw new TypeError(
        `[nuxt-form-management] Unknown field type "${type as string}". Supported: ${supported}.`,
      )
    }
  }
}

export function createColumn(field: FormField, colSpan = 12): FormColumn {
  return {
    id: generateId('col'),
    colSpan,
    field,
  }
}

export function createRow(columns: FormColumn[] = []): FormRow {
  return {
    id: generateId('row'),
    columns,
  }
}

export interface CreateSchemaInit {
  formName?: string
  formId?: string
  metadata?: Record<string, unknown>
  rows?: FormRow[]
}

export function createSchema(init: CreateSchemaInit = {}): FormSchema {
  return {
    schemaVersion: SCHEMA_VERSION,
    formId: init.formId ?? generateId('form'),
    formName: init.formName ?? '',
    rows: init.rows ?? [],
    metadata: init.metadata,
  }
}

export const SUPPORTED_FIELD_TYPES_LIST: ReadonlyArray<FieldType> = SUPPORTED_FIELD_TYPES
