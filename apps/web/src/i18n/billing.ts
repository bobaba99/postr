/**
 * The checkout result pages' copy (pages/BillingResult.tsx), English and
 * French: where Stripe sends the buyer back (apps/api/src/billing.ts
 * billingUrl; a checkout started from a French page returns to /fr).
 *
 * The success page says only what it knows: Stripe sent the buyer back
 * once checkout completed, and the purchase reaches the account through
 * the webhook. So « Étape de paiement terminée », not « paiement reçu ».
 *
 * `onItsWay` is also what the editor says in place of its prices while a
 * purchase is on its way.
 */
import type { Bilingual } from './lang';

const en = {
  successTitle: 'Checkout complete',
  termActive:
    'Your term is active. Editable PowerPoint exports and PDFs with Glow up are unlocked, with no visible Postr marks.',
  creditsLeft: (n: number) =>
    `You have ${n} export credit${n === 1 ? '' : 's'} to use whenever. One credit unlocks a poster’s PDF with Glow up for good, or saves one PowerPoint file. Credits never expire.`,
  checking: 'Checking your account for the purchase.',
  onItsWay: 'Your purchase is on its way. It shows here as soon as Stripe confirms the payment.',
  notYet:
    'Your purchase hasn’t reached your account yet. It appears once Stripe confirms the payment. Check your profile page to see it.',
  backToPosters: 'Back to your posters',
  backToPoster: 'Back to your poster',
  viewPlans: 'View plans',
  cancelTitle: 'Checkout cancelled',
  cancelBody:
    'No charge was made. Your poster is exactly as you left it — you can keep editing for free, or pick up checkout again anytime.',
  goBack: 'Go back',
  seePlans: 'See plans',
};

export type BillingCopy = typeof en;

const fr: BillingCopy = {
  successTitle: 'Étape de paiement terminée',
  termActive:
    'Votre forfait à terme est actif. Les exportations PowerPoint modifiables et les PDF avec «\u00a0Glow up\u00a0» sont débloqués, sans mention visible de Postr.',
  creditsLeft: (n: number) =>
    `Vous avez ${n}\u00a0crédit${n > 1 ? 's' : ''} d’exportation à utiliser quand vous voulez. Un crédit débloque pour de bon le PDF d’une affiche avec «\u00a0Glow up\u00a0», ou donne un fichier PowerPoint. Les crédits n’expirent jamais.`,
  checking: 'Nous cherchons l’achat dans votre compte.',
  onItsWay: 'Votre achat est en route. Il s’affichera ici dès que Stripe aura confirmé le paiement.',
  notYet:
    'Votre achat n’est pas encore arrivé dans votre compte. Il apparaîtra dès que Stripe aura confirmé le paiement. Consultez votre page de profil pour le voir.',
  backToPosters: 'Retour à vos affiches',
  backToPoster: 'Retour à votre affiche',
  viewPlans: 'Voir les forfaits',
  cancelTitle: 'Paiement annulé',
  cancelBody:
    'Rien ne vous a été facturé. Votre affiche est exactement comme vous l’avez laissée — vous pouvez continuer à la modifier gratuitement, ou reprendre le paiement en tout temps.',
  goBack: 'Revenir en arrière',
  seePlans: 'Consulter les forfaits',
};

export const BILLING_COPY: Bilingual<BillingCopy> = { en, fr };
