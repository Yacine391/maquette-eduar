// ── Règles du mot de passe (partagées par l'API et l'interface) ──────
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 200

export function passwordError(password, confirm) {
  if (typeof password !== 'string' || [...password].length < PASSWORD_MIN) return `Mot de passe trop court : ${PASSWORD_MIN} caractères minimum.`
  if (password.length > PASSWORD_MAX) return `Mot de passe trop long : ${PASSWORD_MAX} caractères maximum.`
  if (password !== confirm) return 'Les deux mots de passe sont différents.'
  return null
}
