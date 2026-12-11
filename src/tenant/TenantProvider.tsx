import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { client as fallback } from '@/config/client'
import type { Lang } from '@/i18n/dict'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'

/** Domaine racine des espaces clients : <client>.lms.kayddo.com */
export const ROOT_DOMAIN = 'lms.kayddo.com'
export const CONSOLE_HOST = `console.${ROOT_DOMAIN}`

type Label = Partial<Record<Lang, string>>

/** Image publique d'un client, lisible avant la connexion. */
export type PublicTenant = {
  slug: string
  name: string
  short_name: string | null
  default_locale: Lang
  formation_enabled: boolean
  academic_enabled: boolean
  logo_url: string | null
  accent_color: string
  login_photo_url: string | null
  login_tagline: Label
}

/** Contexte d'un client pour un utilisateur connecté (fonction tenant_context de la base). */
export type TenantContext = {
  tenant: {
    id: string; slug: string; name: string; short_name: string | null; status: string
    default_locale: Lang; formation_enabled: boolean; academic_enabled: boolean
  }
  branding: { logo_url: string | null; accent_color: string; login_photo_url: string | null; login_tagline: Label }
  plan: { id: string; key: string; mode: string; label: Label } | null
  modules: string[]
  roles: string[]
  permissions: string[]
  is_admin: boolean
  subscription?: { id: string; status: string; trial_ends_at: string | null; current_period_end: string | null; grace_ends_at: string | null } | null
  limits?: Record<string, number | null>
  usage?: Record<string, number>
  pending_invitations?: number
}

type State = {
  /** 'console' : console.lms.kayddo.com ; 'tenant' : adresse d'un client ; 'generic' : autre (local, aperçu). */
  hostKind: 'console' | 'tenant' | 'generic'
  resolving: boolean
  publicTenant: PublicTenant | null
  /** Clients que l'utilisateur peut ouvrir (adhésions actives, ou client suivi en impersonation). */
  choices: { tenant_id: string; slug: string; name: string }[]
  activeId: string | null
  ctx: TenantContext | null
  ctxLoading: boolean
  ctxError: string | null
  /** L'adresse ouverte est celle d'un client dont la personne connectée n'est pas membre. */
  denied: boolean
  setActive: (id: string) => void
  reload: () => Promise<void>
  /** Module inclus dans le plan du client (toujours vrai en mode démonstration). */
  moduleAllowed: (moduleId: string) => boolean
  can: (permission: string) => boolean
  /** Nom à afficher pour l'établissement. */
  name: string
  shortName: string
}

const Ctx = createContext<State | null>(null)

const SESSION_CLIENT = 'kayddo.client'
const ACTIVE_TENANT = 'kayddo.tenant'
export const MANUAL_LANG = 'kayddo.lang.manual'

/** Adresse à chercher : celle du navigateur, ou ?client=<slug> pour essayer un client en local. */
function lookupHost(): { kind: State['hostKind']; host: string | null } {
  const host = window.location.hostname.toLowerCase()
  if (host === CONSOLE_HOST) return { kind: 'console', host: null }
  const param = new URLSearchParams(window.location.search).get('client')
  if (param !== null) {
    if (param) sessionStorage.setItem(SESSION_CLIENT, param.toLowerCase())
    else sessionStorage.removeItem(SESSION_CLIENT)
  }
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')
  const forced = sessionStorage.getItem(SESSION_CLIENT)
  if (forced && (isLocal || !host.endsWith(ROOT_DOMAIN))) return { kind: 'generic', host: `${forced}.${ROOT_DOMAIN}` }
  if (isLocal || host === ROOT_DOMAIN) return { kind: 'generic', host: null }
  return { kind: 'generic', host }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const { configured, session, access } = useAuth()
  const { setLang } = useI18n()
  const [{ kind, host }] = useState(lookupHost)
  const [hostKind, setHostKind] = useState<State['hostKind']>(kind)
  const [publicTenant, setPublicTenant] = useState<PublicTenant | null>(null)
  const [resolving, setResolving] = useState(configured && !!host)
  const [chosen, setChosen] = useState<string | null>(() => localStorage.getItem(ACTIVE_TENANT))
  const [ctx, setCtx] = useState<TenantContext | null>(null)
  const [ctxLoading, setCtxLoading] = useState(false)
  const [ctxError, setCtxError] = useState<string | null>(null)

  // 1. Image publique du client d'après l'adresse (avant connexion)
  useEffect(() => {
    if (!supabase || !host) { setResolving(false); return }
    let alive = true
    void supabase.rpc('resolve_tenant', { p_hostname: host }).then(({ data }) => {
      if (!alive) return
      const row = (Array.isArray(data) ? data[0] : null) as PublicTenant | null
      setPublicTenant(row)
      if (row) setHostKind('tenant')
      setResolving(false)
    })
    return () => { alive = false }
  }, [host])

  // 2. Clients accessibles et client actif
  const choices = useMemo(() => {
    const list: State['choices'] = []
    if (access?.impersonation) {
      list.push({ tenant_id: access.impersonation.tenant_id, slug: access.impersonation.slug, name: access.impersonation.name })
    }
    for (const m of access?.memberships ?? []) {
      if (m.status === 'active' && !list.some(c => c.tenant_id === m.tenant_id)) list.push({ tenant_id: m.tenant_id, slug: m.slug, name: m.name })
    }
    return list
  }, [access])

  const { activeId, denied } = useMemo(() => {
    if (!session || !access) return { activeId: null, denied: false }
    if (access.impersonation) return { activeId: access.impersonation.tenant_id, denied: false }
    if (publicTenant) {
      const match = choices.find(c => c.slug === publicTenant.slug)
      return { activeId: match?.tenant_id ?? null, denied: !match && !access.is_platform_admin }
    }
    const pick = choices.find(c => c.tenant_id === chosen) ?? choices[0]
    return { activeId: pick?.tenant_id ?? null, denied: false }
  }, [session, access, publicTenant, choices, chosen])

  // 3. Contexte du client actif (modules du plan, droits, abonnement pour l'administrateur)
  const reload = useCallback(async () => {
    if (!supabase || !activeId) { setCtx(null); setCtxError(null); return }
    setCtxLoading(true)
    const { data, error } = await supabase.rpc('tenant_context', { p_tenant: activeId })
    setCtx(error ? null : (data as TenantContext))
    setCtxError(error ? error.message : null)
    setCtxLoading(false)
  }, [activeId])
  useEffect(() => { void reload() }, [reload])

  // 4. Couche client : couleur d'accent et titre de l'onglet
  const branding = ctx?.branding ?? (publicTenant ? { accent_color: publicTenant.accent_color } : null)
  const name = ctx?.tenant.name ?? publicTenant?.name ?? (configured ? 'Kayddo LMS' : fallback.name)
  const shortName = ctx?.tenant.short_name ?? publicTenant?.short_name ?? (configured ? name : fallback.shortName)
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', branding?.accent_color ?? fallback.accent)
    document.title = `${shortName} · LMS`
  }, [branding?.accent_color, shortName])

  // 5. Langue : choix de la personne (profil), sinon langue par défaut du client
  const defaultLocale = ctx?.tenant.default_locale ?? publicTenant?.default_locale
  useEffect(() => {
    if (!defaultLocale) return
    let alive = true
    const apply = async () => {
      let lang: Lang | null = null
      if (supabase && session) {
        const { data } = await supabase.from('profiles').select('locale').eq('id', session.user.id).maybeSingle()
        lang = (data?.locale as Lang | null) ?? null
      }
      if (!lang && !localStorage.getItem(MANUAL_LANG)) lang = defaultLocale
      if (alive && lang) setLang(lang)
    }
    void apply()
    return () => { alive = false }
  }, [defaultLocale, session, setLang])

  const value = useMemo<State>(() => ({
    hostKind, resolving, publicTenant, choices, activeId, ctx, ctxLoading, ctxError, denied,
    setActive: id => { localStorage.setItem(ACTIVE_TENANT, id); setChosen(id) },
    reload,
    moduleAllowed: id => !configured || !ctx || ctx.modules.includes(id),
    can: p => !configured || !!ctx?.permissions.includes(p),
    name, shortName,
  }), [hostKind, resolving, publicTenant, choices, activeId, ctx, ctxLoading, ctxError, denied, reload, configured, name, shortName])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTenant() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useTenant doit être utilisé dans TenantProvider')
  return ctx
}

/** Statuts où l'espace reste ouvert à tous ses membres. */
export const OPEN_STATUSES = ['trial', 'active', 'grace']
