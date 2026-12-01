// ── Empreinte du mot de passe administrateur ─────────────────────────
// Usage : node scripts/admin-password.mjs
// Saisie masquée du mot de passe (12 caractères minimum) ; affiche la
// valeur à copier dans la variable Vercel ADMIN_PASSWORD_HASH. Le mot de
// passe lui-même n'est jamais enregistré.
import { hashPassword } from '../api/_lib/auth.js'
import readline from 'node:readline'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
rl._writeToOutput = (s) => { if (s.includes('Mot de passe')) process.stdout.write(s) }
rl.question('Mot de passe administrateur (12 caractères min.) : ', (pw) => {
  rl.close()
  process.stdout.write('\n')
  if (pw.length < 12) { console.error('Trop court : 12 caractères minimum.'); process.exit(1) }
  console.log(`ADMIN_PASSWORD_HASH=${hashPassword(pw)}`)
})
