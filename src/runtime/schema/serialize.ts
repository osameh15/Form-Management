import type { FormSchema, FormSubmission } from '../types'
import { SCHEMA_VERSION } from '../types'

/**
 * Canonical JSON serialization. The schema is already plain JSON, so
 * `serialize` is just `JSON.stringify` — exposed as a named function so
 * consumers can import a single helper alongside `parse`.
 *
 * Use the `pretty` option to produce indented JSON (handy for debugging
 * and for backends that store schemas in human-editable files).
 */
export function serialize(schema: FormSchema, pretty = false): string {
  return JSON.stringify(schema, null, pretty ? 2 : 0)
}

export function parse(json: string): FormSchema {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  }
  catch (cause) {
    throw new SyntaxError(
      `[nuxt-form-management] Could not parse FormSchema JSON: ${(cause as Error).message}`,
    )
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('[nuxt-form-management] FormSchema must be a JSON object')
  }

  const obj = parsed as Partial<FormSchema>
  if (typeof obj.schemaVersion !== 'number') {
    throw new TypeError('[nuxt-form-management] FormSchema.schemaVersion is required')
  }

  if (obj.schemaVersion > SCHEMA_VERSION) {
    // Forward-compat: parse anyway. Renderers will skip unknown fields.
    // The warning is intentional — surfaces the gap to the consumer.
    if (typeof console !== 'undefined') {
      console.warn(
        `[nuxt-form-management] Parsing schema with version ${obj.schemaVersion} `
        + `but this module supports up to ${SCHEMA_VERSION}. Unknown fields will be skipped at render.`,
      )
    }
  }

  return obj as FormSchema
}

export function serializeSubmission(submission: FormSubmission, pretty = false): string {
  return JSON.stringify(submission, null, pretty ? 2 : 0)
}

export function parseSubmission(json: string): FormSubmission {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  }
  catch (cause) {
    throw new SyntaxError(
      `[nuxt-form-management] Could not parse FormSubmission JSON: ${(cause as Error).message}`,
    )
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('[nuxt-form-management] FormSubmission must be a JSON object')
  }

  return parsed as FormSubmission
}
