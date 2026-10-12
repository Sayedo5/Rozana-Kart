'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type {
  AdminAction,
  AdminMutationResponse,
  AdminResponseMap,
  AdminSection,
} from '@/lib/commerce/types'
import { AdminApiError, errorMessage, getSection, mutate } from './api'

export interface Notice {
  id: number
  message: string
  kind: 'success' | 'error'
}
interface AdminContextValue {
  revision: number
  busy: boolean
  mutationError: string | null
  clearMutationError: () => void
  perform: (action: AdminAction, success: string) => Promise<AdminMutationResponse | null>
  notify: (message: string, kind?: Notice['kind']) => void
  handleError: (error: unknown) => void
}
export const AdminContext = createContext<AdminContextValue | null>(null)
export function useAdmin() {
  const context = useContext(AdminContext)
  if (!context) throw new Error('Admin context is unavailable')
  return context
}

export function useAdminActions(onAccessLost: (status: number) => void) {
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const clearMutationError = useCallback(() => setMutationError(null), [])
  const [notices, setNotices] = useState<Notice[]>([])
  const mutationLock = useRef(false)
  const noticeId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const dismiss = useCallback((id: number) => {
    setNotices((current) => current.filter((item) => item.id !== id))
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
  }, [])
  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach(clearTimeout)
      pending.clear()
    }
  }, [])
  const notify = useCallback(
    (message: string, kind: Notice['kind'] = 'success') => {
      const id = ++noticeId.current
      setNotices((current) => [...current.slice(-2), { id, message, kind }])
      if (kind === 'success')
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), 5000),
        )
    },
    [dismiss],
  )
  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof AdminApiError && (error.status === 401 || error.status === 403))
        onAccessLost(error.status)
      else notify(errorMessage(error), 'error')
    },
    [notify, onAccessLost],
  )
  const perform = useCallback(
    async (action: AdminAction, success: string) => {
      if (mutationLock.current) return null
      mutationLock.current = true
      setBusy(true)
      setMutationError(null)
      try {
        const result = await mutate(action)
        setRevision((value) => value + 1)
        notify(success)
        return result
      } catch (error) {
        setMutationError(errorMessage(error))
        handleError(error)
        return null
      } finally {
        mutationLock.current = false
        setBusy(false)
      }
    },
    [handleError, notify],
  )
  return {
    value: { revision, busy, mutationError, clearMutationError, perform, notify, handleError },
    notices,
    dismiss,
  }
}

export function useSection<S extends AdminSection>(section: S) {
  const { revision, handleError } = useAdmin()
  const [result, setResult] = useState<{
    key: string | null
    data: AdminResponseMap[S] | null
    error: string | null
  }>({ key: null, data: null, error: null })
  const [reload, setReload] = useState(0)
  const key = `${section}:${revision}:${reload}`
  useEffect(() => {
    const controller = new AbortController()
    getSection(section, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setResult({ key, data: result, error: null })
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        setResult((current) => ({ key, data: current.data, error: errorMessage(failure) }))
        if (failure instanceof AdminApiError && (failure.status === 401 || failure.status === 403))
          handleError(failure)
      })
    return () => controller.abort()
  }, [section, key, handleError])
  return {
    data: result.data,
    loading: result.key !== key,
    error: result.key === key ? result.error : null,
    refresh: () => setReload((value) => value + 1),
  }
}
