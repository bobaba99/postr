/**
 * Terms of Service — public, plain-language.
 *
 * The owner's decisions of 2026-10-06 (record
 * docs/fixes/24-legal-canada-law25.md): Resila Technologies Inc. is
 * incorporated in Quebec; prices are before tax (Stripe Managed Payments
 * adds tax at checkout); cancelling takes effect at the end of the paid
 * period, except that an unused term is refundable in full within 14 days
 * of the charge and then ends at once (apps/api/src/billing.ts,
 * TERM_REFUND_WINDOW_DAYS and termRefundEligible); the pack rule is
 * packRefund.ts's; the editable export is PowerPoint only (LaTeX is
 * hidden); Quebec law governs, and the Montréal-courts clause keeps a
 * Quebec consumer's right under the Consumer Protection Act to sue where
 * they live (no arbitration clause, no class-action waiver). Each clause
 * that may not apply to a Quebec consumer (indemnification §5.5, the
 * disclaimer §10, the limitation of liability §11, "continued use means you
 * accept" §13) is immediately preceded by a prominent statement saying so,
 * as Consumer Protection Act s. 19.1 asks (record 24, review round 2;
 * which clauses need it is counsel's call).
 * pages/__tests__/legalPagesContent.test.tsx checks these, in English and
 * French. Counsel has not reviewed this text.
 *
 * The "Your content" section is deliberately strict to cover the
 * public gallery feature: users represent that they are the rightful
 * owners, they grant Postr a limited display license, and they
 * indemnify Postr against third-party copyright claims.
 */
import { Link } from 'react-router';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { STATIC_ROUTE_META } from '@/seo/siteMeta';
import { useDocumentMeta } from '@/seo/useDocumentMeta';

const LAST_UPDATED = 'December 24, 2026';
const CONTACT_EMAIL = 'support@resila.ai';

export default function Terms() {
  useDocumentMeta(STATIC_ROUTE_META['/terms'] ?? null);

  return (
    <main className="min-h-screen w-screen bg-[#0a0a12] text-[#c8cad0]">
      <PublicHeader />

      <article className="mx-auto max-w-3xl px-8 py-16">
        <div className="mb-4 flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#7c6aed]">
            Legal
          </div>
          <Link to="/terms/fr" className="text-[13px] text-[#7c6aed] underline">
            Français
          </Link>
        </div>
        <h1 className="text-4xl font-bold leading-tight text-white">Terms of Service</h1>
        <p className="mt-4 text-sm text-[#8b8f99]">Last updated: {LAST_UPDATED}</p>

        <SectionHeading n="1" title="Agreement" />
        <Body>
          These Terms of Service (“Terms”) form a legal agreement between you and
          Postr (“we”, “us”), operated by{' '}
          <strong className="text-[#e2e2e8]">Resila Technologies Inc.</strong>, a
          corporation incorporated in Quebec, Canada. By creating an
          account, signing in, or otherwise using Postr, including using the
          editor without signing up, you agree to these Terms. Our{' '}
          <Link to="/privacy" className="text-[#7c6aed] underline">
            Privacy Policy
          </Link>{' '}
          explains how we handle your personal information. If you do not agree to
          these Terms, do not use the service.
        </Body>

        <SectionHeading n="2" title="What Postr is" />
        <Body>
          Postr is an academic poster editor. It lets you create posters at
          standard conference sizes, store drafts, export your posters to PDF or
          PowerPoint, and submit feedback.
        </Body>
        <CalloutBox>
          <strong className="text-[#e2e2e8]">
            Postr hosts your content. It is not a publisher.
          </strong>
          <br />
          We host and display the content you upload. We do not review it for accuracy,
          originality, or lawful use. You are solely responsible for what you
          upload; see Section 5 below.
        </CalloutBox>

        <SectionHeading n="3" title="Accounts" />
        <List
          items={[
            'You may start using Postr with an anonymous session and convert it to a new permanent account later. All progress migrates across. Signing in to an account you already have does not bring the anonymous session’s work with it.',
            'You must provide accurate sign-up information and keep your login credentials confidential.',
            'You must be at least 16 years old (or the minimum age of digital consent in your country) to create a permanent account.',
            'You are responsible for everything that happens under your account.',
            'You can delete your account at any time from your Profile page. Deletion is permanent and immediate. It also ends a paid term straight away, without a refund for the rest of the period, and removes any unused export credits and the Glow up unlocks on your posters.',
          ]}
        />

        <SectionHeading n="4" title="Acceptable use" />
        <Body>You agree not to use Postr to:</Body>
        <List
          items={[
            'Upload, publish, or share content that infringes copyright, trademark, patent, trade-secret, privacy, publicity, or any other third-party right.',
            'Upload, publish, or share content that is defamatory, harassing, threatening, discriminatory, or promotes violence.',
            'Upload, publish, or share content that contains unlawful material, malware, or links to malware.',
            'Impersonate any person or entity or misrepresent your affiliation with one.',
            'Attempt to probe, scan, or test the vulnerability of the service, bypass authentication, or disrupt other users.',
            'Abuse the feedback system, rate-limit workarounds, or automated scraping beyond what a normal user would do.',
            'Use Postr to train machine-learning models on other users’ content.',
          ]}
        />
        <Body>
          We may suspend or terminate accounts — and remove content — that violate
          these rules, with or without notice, at our sole discretion.
        </Body>

        <SectionHeading n="5" title="Your content" />
        <Body>
          You keep full ownership of the posters, figures, images, text, and any
          other material you create or upload on Postr (“Your Content”). Nothing in
          these Terms transfers intellectual-property rights from you to us.
        </Body>

        <SubHeading>5.1 Your warranties</SubHeading>
        <Body>
          By uploading or creating anything on Postr, you{' '}
          <strong>represent and warrant</strong> that:
        </Body>
        <List
          items={[
            'You are the rightful owner of Your Content, or you have obtained every licence, permission, and release necessary to use it — including for figures copied from your own published papers, images of co-authors, institutional logos, and third-party datasets.',
            'Your Content does not infringe any copyright, trademark, patent, trade secret, privacy right, publicity right, or other right of any third party.',
            'Your Content complies with all applicable laws, including research-ethics and data-protection rules of your institution and jurisdiction.',
            'If Your Content contains personal data about anyone other than yourself (co-authors, study participants, etc.), you have a lawful basis and the necessary consents to display it on Postr.',
          ]}
        />

        <SubHeading>5.2 Licence you grant to us</SubHeading>
        <Body>
          Solely to operate the service, you grant Postr a{' '}
          <strong>
            worldwide, royalty-free, non-exclusive, limited licence to host, store,
            reproduce, display, and transmit Your Content
          </strong>{' '}
          as necessary to provide the features you use, for example saving your
          drafts, generating previews, reading the PDFs and images you import, and
          producing the files you export.
        </Body>
        <Body>
          This licence ends when you delete your account, and for a poster when you
          delete that poster, except (a) for the images you uploaded to a poster and
          its preview image, which stay stored after you delete the poster and are
          deleted when you delete your account, but stay stored, along with the
          guest’s other uploaded files, when our weekly clean-up deletes a guest
          account; (b) for copies that normal technical
          caches and backups retain after deletion; and (c) for content that third
          parties may have already viewed or downloaded while it was public.
        </Body>

        <SubHeading>5.3 Sharing and the public gallery</SubHeading>
        <Body>
          Share links and the public gallery are switched off. The app has no
          control that publishes a poster or creates a link for someone else to
          open it. If you published a poster to the gallery before it closed, you
          can retract it from the “Gallery submissions” section of your Profile
          page. We cannot recall copies that third parties may already have made.
        </Body>

        <SubHeading>5.4 Copyright and DMCA-style takedowns</SubHeading>
        <Body>
          If you believe content on Postr infringes your copyright, email{' '}
          <a className="text-[#7c6aed] underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{' '}
          with: a description of the work you own, a URL to the allegedly infringing
          content on Postr, your contact information, and a statement that you have a
          good-faith belief the use is not authorised. We will review and respond
          within a reasonable time and may remove or disable the content while we
          investigate. Repeat infringers will have their accounts terminated.
        </Body>

        <SubHeading>5.5 Indemnification</SubHeading>
        <QuebecNotice />
        <Body>
          You agree to defend, indemnify, and hold Postr and its operator harmless
          from any claim, demand, loss, damage, cost, or expense (including
          reasonable legal fees) arising out of or related to Your Content — in
          particular claims that Your Content infringes intellectual-property rights,
          privacy rights, or publicity rights of any third party. To the extent
          applicable law caps or restricts this indemnity, it is limited accordingly.
        </Body>

        <SectionHeading n="6" title="Postr’s content and trademarks" />
        <Body>
          The Postr software, branding, logo, palette, the built-in templates and
          the Glow up artwork are owned by us (or used under licence). The fonts in
          the font menu are third-party typefaces under their own licences. You may
          use our assets only as necessary to create, export, and share posters you
          make on Postr; you may print, present and publish a poster that has Glow
          up on it. You may not reuse our brand assets or the Glow up artwork for
          other products or services without written permission.
        </Body>

        <SectionHeading n="7" title="Fees, subscriptions, and refunds" />
        <Body>
          Building and editing posters, trying Glow up (our one-click design by
          topic) on your posters, and saving a plain print-ready PDF are free. The
          plain PDF carries small Postr marks, with or without a paid plan. Saving a
          PDF with Glow up and exporting to PowerPoint are paid. Prices are in
          Canadian dollars (CAD) and before tax: applicable taxes are added at
          checkout.
        </Body>
        <List
          items={[
            'Term — CA$18.99 plus applicable taxes, billed every 4 months. A recurring subscription that unlocks, while it is active, unlimited PDFs with Glow up and unlimited PowerPoint export, with no visible Postr marks. It renews automatically every 4 months until you cancel.',
            'Export pack — CA$9.99 plus applicable taxes, one time, for 3 export credits. One credit unlocks one poster’s PDF with Glow up for good: you can save it as often as you like, with no visible Postr marks. A copy of the poster is a new poster and takes its own credit, and a credit stays used if you delete the poster. Each PowerPoint export uses one credit, also for a poster whose PDF is unlocked, and the file includes the poster’s Glow up. Credits never expire.',
          ]}
        />
        <Body>
          The total, with tax, is shown at checkout before you pay. Prices may change
          from time to time; a price change never affects a purchase you have already
          made. Payments are processed by our payment provider, Stripe, through its
          merchant-of-record service, which bills you, issues your receipts, and
          calculates and collects the tax.
        </Body>

        <SubHeading>7.1 Cancelling your subscription</SubHeading>
        <Body>
          You can cancel the term at any time through Stripe, which handles billing
          for Postr. The “Manage subscription” button on your Profile page takes you
          there. Cancellation takes effect at the end of the period you already paid
          for: it stops the next renewal, and your term stays active until the end of
          the paid period. There is no fee to cancel, and cancelling is not a refund.
          The one exception is an unused term: if you have not taken a paid export
          (a PDF saved with Glow up or a PowerPoint file) since the charge,
          you can ask for a full refund within 14 days of that charge, and the term
          then ends at once (Section 7.2).
        </Body>

        <SubHeading id="refunds">7.2 Refunds</SubHeading>
        <CalloutBox>
          <strong className="text-[#e2e2e8]">Term — 14-day money-back guarantee.</strong>
          <br />
          If you change your mind, we will refund your most recent term charge in
          full within 14 days of that charge, as long as you have not taken a paid
          export since that charge. A paid export is a PowerPoint file or a PDF saved
          with Glow up, which counts when its print window opens; a plain PDF never
          counts. The refund ends the term straight away, and with it its PDFs with
          Glow up and its PowerPoint exports. Taking a paid export uses the product
          you paid for, so the guarantee ends there. After 14 days, or once you have
          taken a paid export, the guarantee no longer covers that charge. You can
          still cancel at any time to stop future renewals.
        </CalloutBox>
        <CalloutBox>
          <strong className="text-[#e2e2e8]">Export pack — refundable in full until you use a credit.</strong>
          <br />
          If you change your mind, we will refund the full amount you paid for your
          most recent pack (CA$9.99 plus the tax charged), as long as none of your
          export credits has been used, from that pack or an earlier one. Each credit
          pays for one PowerPoint export or unlocks one poster’s PDF with Glow up, so once any
          credit has been used the pack is no longer refundable, not even in part.
          Refunding a pack removes its 3 credits from your account. If one of them
          had unlocked Glow up on a poster, that poster is locked again.
        </CalloutBox>
        <Body>
          You can request a refund from the Subscription section of your Profile page,
          or by emailing{' '}
          <a className="text-[#7c6aed] underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          . While a term is active, that section offers the term refund only.
          Refunds are returned to your original payment method and may take a few
          business days to appear.
        </Body>
        <Body>
          <strong className="text-[#c8cad0]">If you are in the EU, the EEA, or the UK:</strong>{' '}
          you have a statutory 14-day right to withdraw from a distance purchase. When
          you buy in the editor, from the export prompt or from the window that saves
          a poster with Glow up, you are asked to confirm that you want access
          immediately and that you understand you lose this 14-day
          withdrawal right once you take a paid export (for the term) or use a credit
          (for the pack). A purchase started from the Pricing page does not ask for
          this confirmation. Where that confirmation was not obtained, your statutory
          14-day right
          applies regardless of use. Nothing in this section limits any refund or
          cancellation right you have under the mandatory consumer-protection law of
          your country of residence.
        </Body>

        <SectionHeading n="8" title="Feedback" />
        <Body>
          If you submit feedback, bug reports, or feature requests through the
          in-app feedback tool, you grant us the right to use that feedback to
          improve the service, without obligation to you or payment. Do not include
          confidential material in feedback messages.
        </Body>

        <SectionHeading n="9" title="Availability, changes, and termination" />
        <List
          items={[
            'We may change, suspend, or discontinue any part of Postr at any time, with or without notice.',
            'We do not guarantee uninterrupted availability. Planned maintenance, emergency fixes, and third-party outages will happen.',
            'You can stop using Postr at any time. We can terminate your account for material breach of these Terms. A guest account that is never converted to a permanent account may be deleted once 14 days have passed since its last sign-in, as the Privacy Policy explains.',
            'Sections that by their nature should survive termination (for example, Your warranties, indemnification, disclaimers, and limitation of liability) will survive.',
          ]}
        />

        <SectionHeading n="10" title="Disclaimers" />
        <QuebecNotice />
        <CalloutBox>
          <strong className="text-[#e2e2e8]">“As is” and “as available”.</strong>
          <br />
          Postr is provided without warranties of any kind, express or implied,
          including (to the maximum extent permitted by law) warranties of
          merchantability, fitness for a particular purpose, non-infringement, and
          uninterrupted or error-free operation. The figure-readability feature is a
          helpful guide, not a guarantee that your poster will print correctly.
        </CalloutBox>

        <SectionHeading n="11" title="Limitation of liability" />
        <QuebecNotice />
        <Body>
          To the maximum extent permitted by applicable law, Postr and its operator
          will not be liable for any indirect, incidental, special, consequential,
          or punitive damages, or any loss of profits, revenue, data, or goodwill,
          arising from or relating to your use of the service — whether based on
          contract, tort (including negligence), statute, or any other legal theory,
          and whether or not we were advised of the possibility of such damages.
        </Body>
        <Body>
          Nothing in these Terms limits liability for death or personal injury
          caused by our negligence, fraud or fraudulent misrepresentation, or any
          other liability that cannot be limited or excluded under applicable law.
          If you are a consumer, nothing in these Terms takes away a right that
          Quebec’s Consumer Protection Act, or the consumer-protection law of the
          place where you live, gives you and that cannot be waived.
        </Body>

        <SectionHeading n="12" title="Governing law and disputes" />
        <Body>
          These Terms are governed by the laws of the Province of Quebec and the
          federal laws of Canada applicable therein, without regard to
          conflict-of-laws rules. Any dispute arising from these Terms or your use
          of Postr will be brought before the courts sitting in the judicial
          district of Montréal, Quebec, subject to the exceptions below.
        </Body>
        <Body>
          If you are a consumer in Quebec, you keep your right under the Consumer
          Protection Act to bring proceedings before the court of the district where
          you live. These Terms do not require arbitration, and they do not stop you
          from bringing or taking part in a class action. If you are a consumer
          elsewhere, you also keep any right the mandatory consumer-protection law of
          the place where you live gives you to bring proceedings there.
        </Body>

        <SectionHeading n="13" title="Changes to these Terms" />
        <Body>
          We may update these Terms as the product evolves or the law changes. The
          “Last updated” date at the top always reflects the current version. If a
          change materially affects your rights, we will tell signed-in users in the
          app or by email before it takes effect.
        </Body>
        <QuebecNotice />
        <Body>
          Continued use of Postr after the effective date means you accept the
          updated Terms.
        </Body>

        <SectionHeading n="14" title="Contact" />
        <Body>
          Questions, notices, or legal requests:{' '}
          <a className="text-[#7c6aed] underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </Body>
      </article>

      <PublicFooter />
    </main>
  );
}

// ── Shared building blocks ──────────────────────────────────────────

function SectionHeading({ n, title }: { n: string; title: string }) {
  return (
    <h2 className="mt-12 mb-4 text-xl font-semibold text-[#e2e2e8]">
      <span className="mr-3 font-mono text-[#7c6aed]">{n}.</span>
      {title}
    </h2>
  );
}

function SubHeading({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h3 id={id} className="mt-6 mb-3 scroll-mt-24 text-[15px] font-semibold text-[#c8cad0]">
      {children}
    </h3>
  );
}

/**
 * Consumer Protection Act s. 19.1: a stipulation that is inapplicable in
 * Quebec under a provision that prohibits it "must be immediately preceded
 * by an explicit and prominently presented statement to that effect". Put
 * right before each clause it covers; set in bold, brighter than the body.
 */
function QuebecNotice() {
  return (
    <p className="mb-3 text-[14pt] leading-relaxed text-[#e2e2e8]">
      <strong>
        The following clause does not apply to consumers in Quebec to the extent
        that Quebec’s Consumer Protection Act prohibits it.
      </strong>
    </p>
  );
}

function Body({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 text-[14pt] leading-relaxed text-[#9ca3af]">{children}</p>;
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="mb-4 list-disc space-y-2 pl-6 text-[14pt] leading-relaxed text-[#9ca3af] marker:text-[#7c6aed]">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function CalloutBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 rounded-lg border-l-4 border-[#7c6aed] bg-[#111118] p-5 text-[14pt] leading-relaxed text-[#9ca3af]">
      {children}
    </div>
  );
}
