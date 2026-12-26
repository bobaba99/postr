/**
 * The pricing page's copy (pages/Pricing.tsx and the tier cards in
 * components/PricingSection.tsx), English and French.
 *
 * Copy rules (fix 25, held in both languages by src/__tests__/
 * copyInventory.test.ts and src/components/__tests__/pricesTax.test.tsx):
 * every price is followed by its tax note, after its billing period
 * ("CA$18.99 every 4 months + applicable taxes"; « 18,99 $ CA tous les
 * 4 mois + taxes applicables »); no LaTeX while the export is hidden. The
 * card prices are printed bare and large, their tax note right under them
 * (`taxNote`): the inventory lists them in BARE_PRICES. French prices as
 * the French legal pages write them: « 18,99 $ CA », no-break spaces.
 *
 * The refund lines come from data/refundCopy.ts (shared with the editor's
 * paywall and /auth).
 */
import type { Bilingual } from './lang';

const en = {
  eyebrow: 'Pricing',
  titleLead: 'Free to build.',
  titleAccent: 'Pay only to take it further.',
  lead: 'Build and print free. Pay to save a PDF with Glow up, our one-click design by topic, or an editable PowerPoint file.',
  sectionTitle: 'Choose your export access',
  recommended: 'Recommended',
  alreadyOwned: 'You already have an active term.',
  manageIt: 'Manage it',
  onItsWay: 'Your purchase is on its way. It appears in your account as soon as Stripe confirms the payment.',
  whatsIncluded: 'What’s included',
  refundLead:
    'A term is refundable in full within 14 days of a charge if you haven’t taken a paid export: a PDF saved with Glow up or a PowerPoint file. A pack is refundable in full until you use an export credit. Full details in the',
  refundLink: 'refund terms',
  refundTail: '.',
  free: {
    name: 'Free',
    price: '$0',
    cadence: 'always',
    cta: 'Start free',
    forWho: 'For posters you print or present.',
    condition: 'The plain PDF carries small “made with postr.sh” marks.',
    features: ['Unlimited editing with every design tool, and Glow up free to try.', 'Plain print-ready PDF, saved from your browser.'] as readonly [
      string,
      string,
    ],
  },
  term: {
    name: 'Term',
    price: 'CA$18.99',
    cadence: 'every 4 months',
    taxNote: '+ applicable taxes',
    cta: 'Get the term',
    forWho: 'For unlimited Glow up PDFs and PowerPoint files while your term runs.',
    condition: 'Renews every four months. Cancel anytime.',
    features: ['PDFs with Glow up for every poster, with no visible Postr marks.', 'Editable PowerPoint files, Glow up included, with no visible Postr marks.'] as readonly [
      string,
      string,
    ],
  },
  pack: {
    name: 'Export pack',
    price: 'CA$9.99',
    cadence: 'one-time · 3 credits',
    taxNote: '+ applicable taxes',
    cta: 'Get the pack',
    forWho: 'For a few posters with no visible Postr marks and no subscription.',
    condition: 'One-time purchase. Credits never expire.',
    features: ['1 credit unlocks one poster’s PDF with Glow up for good.', 'Or 1 credit saves one PowerPoint file, Glow up included.'] as readonly [string, string],
  },
};

export type PricingCopy = typeof en;

const fr: PricingCopy = {
  eyebrow: 'Tarifs',
  titleLead: 'Gratuit pour créer.',
  titleAccent: 'Payez seulement pour aller plus loin.',
  lead: 'Créez et imprimez gratuitement. Payez pour enregistrer un PDF avec «\u00a0Glow up\u00a0», notre habillage en un clic selon le sujet, ou un fichier PowerPoint modifiable.',
  sectionTitle: 'Choisissez votre accès à l’exportation',
  recommended: 'Recommandé',
  alreadyOwned: 'Vous avez déjà un forfait à terme actif.',
  manageIt: 'Le gérer',
  onItsWay: 'Votre achat est en route. Il apparaîtra dans votre compte dès que Stripe aura confirmé le paiement.',
  whatsIncluded: 'Ce qui est inclus',
  refundLead:
    'Un forfait à terme est remboursable intégralement dans les 14\u00a0jours suivant une facturation si vous n’avez fait aucune exportation payante\u00a0: un PDF enregistré avec «\u00a0Glow up\u00a0» ou un fichier PowerPoint. Un lot est remboursable intégralement jusqu’à ce que vous utilisiez un crédit d’exportation. Tous les détails se trouvent dans les',
  refundLink: 'conditions de remboursement',
  refundTail: '.',
  free: {
    name: 'Gratuit',
    price: '0\u00a0$',
    cadence: 'toujours',
    cta: 'Commencer gratuitement',
    forWho: 'Pour les affiches que vous imprimez ou présentez.',
    condition: 'Le PDF simple porte de petites mentions «\u00a0made with postr.sh\u00a0».',
    features: [
      'Modification illimitée avec tous les outils de conception, et «\u00a0Glow up\u00a0» à essayer gratuitement.',
      'PDF simple prêt à imprimer, enregistré depuis votre navigateur.',
    ],
  },
  term: {
    name: 'Forfait à terme',
    price: '18,99\u00a0$\u00a0CA',
    cadence: 'tous les 4\u00a0mois',
    taxNote: '+ taxes applicables',
    cta: 'Obtenir le forfait à terme',
    forWho: 'Pour des PDF avec «\u00a0Glow up\u00a0» et des fichiers PowerPoint illimités pendant votre forfait à terme.',
    condition: 'Se renouvelle tous les quatre mois. Annulable en tout temps.',
    features: [
      'PDF avec «\u00a0Glow up\u00a0» pour toutes vos affiches, sans mention visible de Postr.',
      'Fichiers PowerPoint modifiables, «\u00a0Glow up\u00a0» compris, sans mention visible de Postr.',
    ],
  },
  pack: {
    name: 'Lot d’exportation',
    price: '9,99\u00a0$\u00a0CA',
    cadence: 'achat unique · 3\u00a0crédits',
    taxNote: '+ taxes applicables',
    cta: 'Obtenir le lot',
    forWho: 'Pour quelques affiches sans mention visible de Postr et sans abonnement.',
    condition: 'Achat unique. Les crédits n’expirent jamais.',
    features: ['1\u00a0crédit débloque pour de bon le PDF d’une affiche avec «\u00a0Glow up\u00a0».', 'Ou 1\u00a0crédit donne un fichier PowerPoint, «\u00a0Glow up\u00a0» compris.'],
  },
};

export const PRICING_COPY: Bilingual<PricingCopy> = { en, fr };
