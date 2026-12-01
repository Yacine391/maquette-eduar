// ── Configuration EmailJS — compte du client CDG TRANSFERT VTC ──────
// Identifiants publics uniquement (la clé publique est faite pour être
// exposée côté navigateur ; aucune clé privée ici). Domaines autorisés
// dans le compte EmailJS : cdgtransfertvtc.fr et www.cdgtransfertvtc.fr.
// Destinataires et contenu des modèles : tableau de bord EmailJS.

export const EMAILJS_CONFIG = {
  SERVICE_ID:         'service_cdgvtc',
  ADMIN_TEMPLATE_ID:  'template_admin',   // notification reçue par CDG TRANSFERT VTC
  CLIENT_TEMPLATE_ID: 'template_client',  // récapitulatif envoyé au client (sans téléphone)
  PUBLIC_KEY:         'PHe3snTsNP8heLIKJ',
}
