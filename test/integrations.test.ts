import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  notify,
  confirm,
  useFormManagement,
  _registerFormNotify,
  _registerFormConfirm,
  _resetConfirmFallbackWarning,
} from '../src/runtime/composables/useFormManagement'

afterEach(() => {
  _registerFormNotify(null)
  _registerFormConfirm(null)
  _resetConfirmFallbackWarning()
  vi.restoreAllMocks()
})

describe('notify integration', () => {
  it('falls back to console when nothing registered', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    notify('warning', 'Hello', 'World')
    expect(warn).toHaveBeenCalled()
    const arg0 = String(warn.mock.calls[0][0])
    expect(arg0).toMatch(/Hello/)
  })

  it('routes to the registered handler when present', () => {
    const handler = vi.fn()
    useFormManagement().registerNotify(handler)
    notify('success', 'Done', 'OK')
    expect(handler).toHaveBeenCalledWith('success', 'Done', 'OK')
  })

  it('falls back to console if the registered handler throws', () => {
    const handler = vi.fn(() => {
      throw new Error('boom')
    })
    useFormManagement().registerNotify(handler)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    notify('error', 'Title', 'Body')
    // First console.warn is the "handler threw" message; second is the fallback log.
    expect(warn).toHaveBeenCalled()
  })
})

describe('confirm integration', () => {
  it('returns true and warns once when nothing registered', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const a = await confirm({ title: 'Delete?' })
    const b = await confirm({ title: 'Delete?' })
    expect(a).toBe(true)
    expect(b).toBe(true)
    // Warning fires only on the first fallback call.
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toMatch(/No confirm handler/)
  })

  it('routes to the registered handler when present', async () => {
    const handler = vi.fn(async () => false)
    useFormManagement().registerConfirm(handler)
    const got = await confirm({
      type: 'danger',
      title: 'Delete?',
      message: 'sure?',
    })
    expect(got).toBe(false)
    expect(handler).toHaveBeenCalledWith({
      type: 'danger',
      title: 'Delete?',
      message: 'sure?',
    })
  })

  it('returns true and warns when handler throws', async () => {
    const handler = vi.fn(() => {
      throw new Error('boom')
    })
    useFormManagement().registerConfirm(handler)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const got = await confirm({ title: 'Delete?' })
    expect(got).toBe(true)
    expect(warn).toHaveBeenCalled()
  })
})
