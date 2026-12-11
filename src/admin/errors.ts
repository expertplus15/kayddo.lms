import type { Text } from '@/i18n/I18nProvider'

/** Codes d'erreur renvoyés par les fonctions de la base, traduits pour l'écran. */
const known: Record<string, Text> = {
  QUOTA_MAX_USERS: { fr: 'Le nombre d\'utilisateurs prévu par votre plan est atteint.', en: 'Your plan\'s user limit has been reached.', ar: 'تم بلوغ الحد الأقصى للمستخدمين في خطتك.' },
  ALREADY_MEMBER: { fr: 'Cette personne a déjà ce rôle.', en: 'This person already has this role.', ar: 'هذا الشخص لديه هذا الدور بالفعل.' },
  INVALID_EMAIL: { fr: 'Adresse e-mail invalide.', en: 'Invalid email address.', ar: 'عنوان بريد إلكتروني غير صالح.' },
  LAST_ADMIN: { fr: 'L\'espace doit garder au moins un administrateur actif.', en: 'The workspace must keep at least one active administrator.', ar: 'يجب أن تحتفظ المساحة بمسؤول نشط واحد على الأقل.' },
  INVALID_DOMAIN: { fr: 'Adresse web invalide.', en: 'Invalid web address.', ar: 'عنوان ويب غير صالح.' },
  RESERVED_DOMAIN: { fr: 'Les adresses en kayddo.com sont attribuées par Kayddo.', en: 'kayddo.com addresses are assigned by Kayddo.', ar: 'عناوين kayddo.com تخصصها Kayddo.' },
  INVITATION_INVALID: { fr: 'Cette invitation est invalide ou a expiré.', en: 'This invitation is invalid or has expired.', ar: 'هذه الدعوة غير صالحة أو منتهية.' },
  INVITATION_EMAIL_MISMATCH: { fr: 'Cette invitation a été envoyée à une autre adresse e-mail.', en: 'This invitation was sent to another email address.', ar: 'أُرسلت هذه الدعوة إلى عنوان بريد آخر.' },
  EMAIL_UNCONFIRMED: { fr: 'Confirmez d\'abord votre adresse e-mail.', en: 'Please confirm your email address first.', ar: 'يرجى تأكيد عنوان بريدك أولاً.' },
  'duplicate key': { fr: 'Cet élément existe déjà.', en: 'This item already exists.', ar: 'هذا العنصر موجود بالفعل.' },
  'row-level security': { fr: 'Action non autorisée.', en: 'Action not allowed.', ar: 'إجراء غير مسموح.' },
  'permission denied': { fr: 'Action non autorisée.', en: 'Action not allowed.', ar: 'إجراء غير مسموح.' },
}

export function errText(message: string, tx: (t: Text) => string) {
  const hit = Object.keys(known).find(k => message.includes(k))
  return hit ? tx(known[hit]) : message
}
