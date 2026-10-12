'use client'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { request } from './client-api'
export type CustomerUser = { id: string; name: string; email: string; role: 'customer' | 'admin' }
type AuthState = {
  user: CustomerUser | null
  loading: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
}
const Context = createContext<AuthState | null>(null)
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null)
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    try {
      const data = await request<{ user: CustomerUser | null }>('/api/auth/me')
      setUser(data.user)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refresh().catch(() => setUser(null))
  }, [refresh])
  const logout = async () => {
    await request('/api/auth/logout', {})
    setUser(null)
  }
  return <Context.Provider value={{ user, loading, refresh, logout }}>{children}</Context.Provider>
}
export function useAuth() {
  const state = useContext(Context)
  if (!state) throw new Error('AuthProvider is required')
  return state
}
