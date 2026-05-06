import {
  createField,
  createColumn,
  createRow,
  createSchema,
  generateId,
  isSupportedFieldType,
  SUPPORTED_FIELD_TYPES_LIST,
} from '../schema/defaults'
import { validateSchema, validateSubmission } from '../schema/validate'
import {
  serialize,
  parse,
  serializeSubmission,
  parseSubmission,
} from '../schema/serialize'

/**
 * Composable that exposes every schema-related helper as a single
 * import. Pure — no reactive state, no side effects. Safe to call from
 * the component tree, tests, or server-side code.
 */
export function useFormSchema() {
  return {
    /* factories */
    createField,
    createColumn,
    createRow,
    createSchema,
    generateId,
    /* introspection */
    isSupportedFieldType,
    supportedFieldTypes: SUPPORTED_FIELD_TYPES_LIST,
    /* validation */
    validateSchema,
    validateSubmission,
    /* serialization */
    serialize,
    parse,
    serializeSubmission,
    parseSubmission,
  }
}
