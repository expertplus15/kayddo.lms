import { MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { errText } from '@/admin/errors'
import { useAuth } from '@/auth/AuthProvider'
import { LangSwitch } from '@/components/LangSwitch'
import { PoweredBy } from '@/components/Wordmark'
import { loc, type Label } from '@/console/ui'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'

type Preview = { tenant_name: string; tenant_slug: string; email: string; role_label: Label | string | null; expired: boolean; accepted: boolean }

/** Page d'une invitation : on voit qui invite, on crée son compte ou on se connecte, puis on rejoint l'établissement. */
export function InvitationPage() {
  const [params] = useSearchParams()
  const token = params.get('t') ?? ''
  const auth = useAuth()
  const tenant = useTenant()
  const { t, tx, lang } = useI18n()
  const navigate = useNavigate()
  const [preview, setPreview] = useState<Preview | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase || !token) { setPreview(null); return }
    void supabase.rpc('invitation_preview', { p_token: token }).then(({ data }) => {
      const row = (data as Preview[] | null)?.[0]
      setPreview(row ?? null)
    })
  }, [token])

  const here = `/invitation?t=${encodeURIComponent(token)}`
  const myEmail = auth.session?.user.email?.toLowerCase()

  async function accept() {
    setBusy(true); setError('')
    const { data, error } = await supabase!.rpc('accept_invitation', { p_token: token })
    if (error) { setBusy(false); setError(errText(error.message, tx)); return }
    await auth.refreshAccess()
    tenant.setActive(data as string)
    navigate('/', { replace: true })
  }

  const role = preview ? (typeof preview.role_label === 'string' ? preview.role_label : loc(preview.role_label, lang)) : ''

  let body
  if (preview === undefined) body = <p className="text-sm text-muted">…</p>
  else if (!preview || preview.expired) {
    body = <p className="text-sm text-ink-2">{tx({ fr: 'Cette invitation est invalide ou a expiré. Demandez-en une nouvelle à votre établissement.', en: 'This invitation is invalid or has expired. Ask your institution for a new one.', ar: 'هذه الدعوة غير صالحة أو منتهية. اطلب دعوة جديدة من مؤسستك.' })}</p>
  } else if (preview.accepted) {
    body = (
      <>
        <p className="text-sm text-ink-2">{tx({ fr: 'Cette invitation a déjà été acceptée.', en: 'This invitation has already been accepted.', ar: 'تم قبول هذه الدعوة بالفعل.' })}</p>
        <button onClick={() => navigate(auth.session ? '/' : '/connexion')} className="mt-5 w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-white">{tx({ fr: 'Continuer', en: 'Continue', ar: 'متابعة' })}</button>
      </>
    )
  } else {
    body = (
      <>
        <p className="text-sm text-ink-2">
          {tx({ fr: 'Vous êtes invité à rejoindre', en: 'You are invited to join', ar: 'أنت مدعو للانضمام إلى' })} <strong className="text-ink">{preview.tenant_name}</strong>
          {role && <> {tx({ fr: 'comme', en: 'as', ar: 'بصفة' })} <strong className="text-ink">{role}</strong></>}.
        </p>
        <p className="mt-2 text-xs text-muted">{tx({ fr: 'Adresse invitée', en: 'Invited address', ar: 'العنوان المدعو' })} : {preview.email}</p>
        {error && <p className="mt-4 rounded-xl bg-[#FDE8E8] px-3 py-2 text-sm text-[#B42318]">{error}</p>}
        {!auth.session ? (
          <div className="mt-6 space-y-2">
            <button onClick={() => navigate('/connexion', { state: { from: here, email: preview.email, mode: 'signup' } })} className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-white">
              {tx({ fr: 'Créer mon compte', en: 'Create my account', ar: 'إنشاء حسابي' })}
            </button>
            <button onClick={() => navigate('/connexion', { state: { from: here, email: preview.email, mode: 'signin' } })} className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-ink ring-1 ring-line">
              {tx({ fr: 'J\'ai déjà un compte', en: 'I already have an account', ar: 'لدي حساب بالفعل' })}
            </button>
          </div>
        ) : myEmail !== preview.email ? (
          <div className="mt-6 space-y-3">
            <p className="rounded-xl bg-[#FFF4DE] px-3 py-2 text-sm text-[#9A6200]">{tx({ fr: `Vous êtes connecté avec ${myEmail}. Connectez-vous avec l'adresse invitée pour accepter.`, en: `You are signed in as ${myEmail}. Sign in with the invited address to accept.`, ar: `أنت متصل بـ ${myEmail}. سجّل الدخول بالعنوان المدعو للقبول.` })}</p>
            <button onClick={() => void auth.signOut()} className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-ink ring-1 ring-line">{tx({ fr: 'Changer de compte', en: 'Switch account', ar: 'تغيير الحساب' })}</button>
          </div>
        ) : (
          <button onClick={() => void accept()} disabled={busy} className="mt-6 w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {tx({ fr: 'Rejoindre l\'établissement', en: 'Join the institution', ar: 'الانضمام إلى المؤسسة' })}
          </button>
        )}
      </>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="absolute end-4 top-4"><LangSwitch /></div>
      <div className="glass w-full max-w-md rounded-3xl p-8">
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-kgreen/15 text-kgreen-deep"><MailCheck size={24} /></span>
        <h1 className="mb-3 font-display text-2xl font-bold text-ink">{tx({ fr: 'Invitation', en: 'Invitation', ar: 'دعوة' })}</h1>
        {body}
      </div>
      <div className="mt-6"><PoweredBy label={t('common.poweredBy')} /></div>
    </div>
  )
}
