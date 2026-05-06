import type {
  FormSchema,
  FormStorageAdapter,
  FormSubmission,
  ListFormsFilter,
  ListSubmissionsFilter,
} from '../../src/runtime/types'

const FORMS_KEY = 'nuxt-form-management:forms'
const SUBS_KEY = 'nuxt-form-management:submissions'

function readJson<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback
  const raw = localStorage.getItem(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  }
  catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(key, JSON.stringify(value))
}

function matchesFilter(item: Record<string, unknown>, filter?: Record<string, unknown>): boolean {
  if (!filter) return true
  return Object.entries(filter).every(([key, value]) => {
    if (value === undefined || value === null || value === '') return true
    return (item[key] ?? (item.metadata as Record<string, unknown>)?.[key]) === value
  })
}

export function createLocalStorageAdapter(): FormStorageAdapter {
  return {
    async listForms(filter?: ListFormsFilter): Promise<FormSchema[]> {
      const all = readJson<FormSchema[]>(FORMS_KEY, [])
      const f = filter as Record<string, unknown> | undefined
      return all
        .filter(form => matchesFilter(form as unknown as Record<string, unknown>, f))
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    },
    async getForm(formId: string): Promise<FormSchema> {
      const all = readJson<FormSchema[]>(FORMS_KEY, [])
      const found = all.find(f => f.formId === formId)
      if (!found) throw new Error(`Form ${formId} not found`)
      return found
    },
    async saveForm(schema: FormSchema): Promise<void> {
      const all = readJson<FormSchema[]>(FORMS_KEY, [])
      const idx = all.findIndex(f => f.formId === schema.formId)
      if (idx >= 0) all[idx] = schema
      else all.push(schema)
      writeJson(FORMS_KEY, all)
    },
    async deleteForm(formId: string): Promise<void> {
      const all = readJson<FormSchema[]>(FORMS_KEY, [])
      writeJson(FORMS_KEY, all.filter(f => f.formId !== formId))
      // Also drop dependent submissions to keep the demo tidy.
      const subs = readJson<FormSubmission[]>(SUBS_KEY, [])
      writeJson(SUBS_KEY, subs.filter(s => s.formId !== formId))
    },

    async listSubmissions(filter: ListSubmissionsFilter): Promise<FormSubmission[]> {
      const all = readJson<FormSubmission[]>(SUBS_KEY, [])
      return all
        .filter(s => s.formId === filter.formId)
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    },
    async getSubmission(submissionId: string): Promise<FormSubmission> {
      const all = readJson<FormSubmission[]>(SUBS_KEY, [])
      const found = all.find(s => s.id === submissionId)
      if (!found) throw new Error(`Submission ${submissionId} not found`)
      return found
    },
    async saveSubmission(submission: FormSubmission): Promise<void> {
      const all = readJson<FormSubmission[]>(SUBS_KEY, [])
      const idx = all.findIndex(s => s.id === submission.id)
      if (idx >= 0) all[idx] = submission
      else all.push(submission)
      writeJson(SUBS_KEY, all)
    },
    async deleteSubmission(submissionId: string): Promise<void> {
      const all = readJson<FormSubmission[]>(SUBS_KEY, [])
      writeJson(SUBS_KEY, all.filter(s => s.id !== submissionId))
    },
  }
}
