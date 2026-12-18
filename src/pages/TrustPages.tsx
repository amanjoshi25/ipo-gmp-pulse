import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export function AboutPage() {
  useDocumentMeta({
    title: 'About Us — IPO GMP Pulse',
    description:
      'About IPO GMP Pulse: a clean Indian IPO dashboard for tracking dates, Grey Market Premium (GMP), valuation ratios, and registrar allotment links.',
  });

  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900">About IPO GMP Pulse</h1>
      <p className="text-sm leading-relaxed text-slate-600">
        <strong>IPO GMP Pulse</strong> is an independent, educational web
        application built for Indian retail and HNI investors to track active
        Mainboard and SME IPOs in one clean, distraction-free interface.
      </p>
      <p className="text-sm leading-relaxed text-slate-600">
        Instead of cluttering screens with noisy popups, we focus on essential
        decision inputs: issue open/close dates, allotment and listing dates,
        price bands, lot sizes, indicative Grey Market Premium (GMP) trends,
        subscription multiples, valuation ratios (P/B, P/E, ROE), and direct
        links to official SEBI/Exchange RHP documents and registrar allotment
        portals.
      </p>
      <p className="text-sm leading-relaxed text-slate-600">
        Once an IPO lists on NSE/BSE, it is automatically cleared from the
        active board so your watchlist stays focused exclusively on upcoming,
        open, and allotment-pending opportunities.
      </p>
    </article>
  );
}

export function DisclaimerPage() {
  useDocumentMeta({
    title: 'Disclaimer & Risk Disclosure — IPO GMP Pulse',
    description:
      'Legal disclaimer and risk disclosure for IPO GMP Pulse. Educational and informational purposes only; not SEBI-registered investment advice.',
  });

  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900">
        Disclaimer &amp; Risk Disclosure
      </h1>
      <div className="space-y-3 text-sm leading-relaxed text-slate-600">
        <p>
          <strong>Not SEBI-Registered Investment Advice:</strong> IPO GMP Pulse
          is strictly an informational and educational calculation tool. We are
          not registered with the Securities and Exchange Board of India (SEBI)
          as an investment advisor or research analyst. Nothing on this site
          constitutes a recommendation to apply, buy, hold, or sell any
          security.
        </p>
        <p>
          <strong>Unofficial Nature of GMP:</strong> Grey Market Premium (GMP)
          is an unofficial, unregulated, over-the-counter sentiment indicator
          and is not sanctioned by SEBI, NSE, or BSE. GMP quotes can change
          rapidly or diverge sharply from actual listing-day prices.
        </p>
        <p>
          <strong>No Guarantee of Data Accuracy:</strong> While automated sync
          processes aggregate public IPO dates, valuation figures, and
          subscription numbers twice daily, we make no warranty or guarantee
          regarding completeness, timeliness, or accuracy. Always verify final
          terms in the official Red Herring Prospectus (RHP/DRHP) on{' '}
          <strong>SEBI</strong>, <strong>NSE</strong>, or <strong>BSE</strong>{' '}
          and consult a SEBI-registered financial advisor before investing.
        </p>
        <p>
          <strong>No Liability:</strong> The creators and maintainers of IPO GMP
          Pulse shall not be liable for any financial loss or trading decision
          arising from use of the data, calculators, or scenario tools on this
          website.
        </p>
      </div>
    </article>
  );
}

export function PrivacyPage() {
  useDocumentMeta({
    title: 'Privacy Policy — IPO GMP Pulse',
    description:
      'Privacy Policy for IPO GMP Pulse explaining local browser storage, external links, and user data handling.',
  });

  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900">Privacy Policy</h1>
      <div className="space-y-3 text-sm leading-relaxed text-slate-600">
        <p>
          <strong>Local-First Data Storage:</strong> Custom IPO entries, peer
          valuation inputs, and manual GMP snapshots you create are stored
          locally in your own browser&rsquo;s <code>localStorage</code>. We do
          not collect, sell, or transmit your personal financial entries to
          third-party servers.
        </p>
        <p>
          <strong>External Links:</strong> This site includes direct outbound
          links to official IPO registrars (such as MUFG Intime, KFin
          Technologies, Bigshare Services, etc.) and regulatory filings
          (SEBI/NSE/BSE). Once you leave our domain, their respective privacy
          policies apply.
        </p>
        <p>
          <strong>Analytics &amp; Future Advertising:</strong> Standard web
          hosting logs (such as anonymized page request telemetry) may be
          recorded by our hosting provider. If third-party advertising partners
          (such as Google AdSense) are integrated in the future, this policy
          will be updated with clear cookie and consent disclosures.
        </p>
      </div>
    </article>
  );
}
