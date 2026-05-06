import {
  SCHEMA_VERSION,
  type FormSchema,
  type FormSubmission,
  type FormValues,
  type SchemaError,
  type SchemaValidationResult,
  type SubmissionError,
  type SubmissionValidationResult,
} from '../types'
import { isSupportedFieldType } from './defaults'

const NAME_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/

/**
 * Validate a complete `FormSchema`. Returns every problem found rather
 * than short-circuiting on the first error, so the UI can surface a full
 * list to the form designer.
 */
export function validateSchema(schema: FormSchema): SchemaValidationResult {
  const errors: SchemaError[] = []

  if (typeof schema?.schemaVersion !== 'number') {
    errors.push({
      code: 'schema-version-missing',
      message: 'schemaVersion is missing or not a number',
    })
  }
  else if (schema.schemaVersion > SCHEMA_VERSION) {
    errors.push({
      code: 'schema-version-unknown',
      message:
        `schemaVersion ${schema.schemaVersion} is newer than this module's supported version (${SCHEMA_VERSION}). `
        + 'Unknown fields will be skipped.',
    })
  }

  if (!schema?.formName || typeof schema.formName !== 'string' || !schema.formName.trim()) {
    errors.push({
      code: 'form-name-missing',
      message: 'formName is required',
    })
  }

  const rows = Array.isArray(schema?.rows) ? schema.rows : []
  if (rows.length === 0 || rows.every(r => (r.columns?.length ?? 0) === 0)) {
    errors.push({
      code: 'no-fields',
      message: 'The form must contain at least one field',
    })
  }

  // Track field names for duplicate detection across the whole schema.
  const seenNames = new Map<string, { fieldId: string, rowId: string }>()

  for (const row of rows) {
    const cols = row.columns ?? []

    if (cols.length > 3) {
      errors.push({
        code: 'row-too-many-columns',
        message: `Row contains ${cols.length} columns; maximum is 3`,
        rowId: row.id,
      })
    }

    if (cols.length > 0) {
      const total = cols.reduce((s, c) => s + (Number(c?.colSpan) || 0), 0)
      if (total !== 12) {
        errors.push({
          code: 'row-colspan-mismatch',
          message: `Row colSpan total is ${total}; must equal 12`,
          rowId: row.id,
        })
      }
    }

    for (const col of cols) {
      const f = col?.field
      if (!f) continue

      if (!f.label || !String(f.label).trim()) {
        errors.push({
          code: 'field-label-missing',
          message: 'Field label is required',
          rowId: row.id,
          columnId: col.id,
          fieldId: f.id,
        })
      }

      const name = typeof f.name === 'string' ? f.name : ''
      if (!name) {
        errors.push({
          code: 'field-name-missing',
          message: 'Field name is required',
          rowId: row.id,
          columnId: col.id,
          fieldId: f.id,
        })
      }
      else if (!NAME_PATTERN.test(name)) {
        errors.push({
          code: 'field-name-invalid',
          message: `Field name "${name}" must match ${NAME_PATTERN.source}`,
          rowId: row.id,
          columnId: col.id,
          fieldId: f.id,
          fieldName: name,
        })
      }
      else {
        const seen = seenNames.get(name)
        if (seen) {
          errors.push({
            code: 'field-name-duplicate',
            message: `Duplicate field name "${name}" (also used by field ${seen.fieldId})`,
            rowId: row.id,
            columnId: col.id,
            fieldId: f.id,
            fieldName: name,
          })
        }
        else {
          seenNames.set(name, { fieldId: f.id, rowId: row.id })
        }
      }

      if (typeof f.type !== 'string' || !f.type) {
        errors.push({
          code: 'field-type-unknown',
          message: 'Field type is required',
          rowId: row.id,
          columnId: col.id,
          fieldId: f.id,
        })
      }
      else if (!isSupportedFieldType(f.type)) {
        // Forward-compat: not a hard error, but reported so the UI can
        // surface it. The renderer will still skip these fields safely.
        errors.push({
          code: 'field-type-unknown',
          message: `Field type "${f.type}" is not recognized by this version of nuxt-form-management`,
          rowId: row.id,
          columnId: col.id,
          fieldId: f.id,
          fieldName: name || undefined,
        })
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Validate a submission against a schema. Currently only required-field
 * presence is checked — type coercion is the renderer's responsibility.
 */
export function validateSubmission(
  schema: FormSchema,
  submission: FormSubmission | FormValues,
): SubmissionValidationResult {
  const errors: SubmissionError[] = []
  const values: FormValues
    = (submission as FormSubmission)?.values ?? (submission as FormValues) ?? {}

  for (const row of schema.rows ?? []) {
    for (const col of row.columns ?? []) {
      const f = col?.field
      if (!f || !f.required) continue
      const v = values[f.name]
      const isEmpty = v === null || v === undefined || v === ''
      if (isEmpty) {
        errors.push({
          fieldId: f.id,
          fieldName: f.name,
          fieldLabel: f.label || f.name,
          reason: 'required-missing',
        })
      }
    }
  }

  return { valid: errors.length === 0, errors }
}
