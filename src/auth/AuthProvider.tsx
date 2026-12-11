import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export type Membership = { tenant_id: string; slug: string; name: string; tenant_status?: string; role: string; status: string }
export type Impersonation = { tenant_id: string; slug: string; name: string; reason: string; expires_at: string }
export type Access = { is_platform_admin: boolean; memberships: Membership[]; impersonation?: Impersonation | null }

type AuthCtx = {
  configured: boolean
  loading: boolean
  session: Session | null
  access: Access | null
  signIn: (email: string, password: string) => Promise<{ error?: 'invalid' | 'unconfirmed' }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
  refreshAccess: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [access, setAccess] = useState<Access | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const loadAccess = useCallback(async (s: Session | null) => {
    if (!supabase || !s) { setAccess(null); return }
    // invitations en attente pour cette adresse confirmée : acceptées à la connexion
    await supabase.rpc('accept_my_invitations').then(() => undefined, () => undefined)
    const { data, error } = await supabase.rpc('my_access')
    setAccess(error ? { is_platform_admin: false, memberships: [] } : (data as Access))
  }, [])

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      setSession(data.session)
      await loadAccess(data.session)
      if (alive) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // pas d'appel réseau directement dans ce rappel (recommandation Supabase)
      setTimeout(() => { void loadAccess(s) }, 0)
    })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [loadAccess])

  const value = useMemo<AuthCtx>(() => ({
    configured: isSupabaseConfigured,
    loading,
    session,
    access,
    async signIn(email, password) {
      if (!supabase) return {}
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      if (!error) return {}
      return { error: /confirm/i.test(error.message) ? 'unconfirmed' : 'invalid' }
    },
    async signUp(email, password, fullName) {
      if (!supabase) return {}
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { full_name: fullName.trim() }, emailRedirectTo: `${window.location.origin}/connexion` },
      })
      return error ? { error: error.message } : {}
    },
    async resetPassword(email) {
      if (!supabase) return
      await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/connexion` })
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut()
      setAccess(null)
    },
    refreshAccess: () => loadAccess(session),
  }), [loading, session, access, loadAccess])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}

/** Initiales à afficher dans la pastille du compte. */
export function initialsOf(session: Session | null): string {
  const name = (session?.user.user_metadata?.full_name as string | undefined) || session?.user.email || ''
  const parts = name.split(/[\s@._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'K'
}
