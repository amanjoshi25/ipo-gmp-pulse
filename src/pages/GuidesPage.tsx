import { BookOpen, CheckCircle2, Layers, Scale, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

const GUIDES = [
  {
    icon: BookOpen,
    title: 'What Is IPO GMP (Grey Market Premium)?',
    summary:
      'GMP is the unofficial over-the-counter premium at which IPO shares trade before official exchange listing.',
    points: [
      'A positive GMP indicates strong informal demand above the upper issue price band; a negative GMP signals potential listing discount.',
      'GMP fluctuates daily based on QIB/NII subscription momentum, overall Nifty/Sensex sentiment, and anchor investor quality.',
      'Because grey market trading is unregulated and not backed by NSE/BSE, GMP is only a sentiment indicator — never a guaranteed listing price.',
    ],
  },
  {
    icon: CheckCircle2,
    title: 'How Retail & HNI IPO Allotment Works in India',
    summary:
      'Understanding subscription rules improves how you plan capital across retail and NII categories.',
    points: [
      'Retail Individual Investor (RII): Up to ₹2,00,000 per PAN. When oversubscribed (>1x), allotment is done by computerized lottery — applying for more than 1 lot does NOT increase your odds.',
      'Small NII (sNII): Bids between ₹2,00,000 and ₹10,00,000. Allotment is also lottery-based for minimum sNII lots.',
      'Big NII (bNII): Bids above ₹10,00,000. Often sees heavy competition from HNI/institutional liquidity on Day 3.',
      'Tip: Applying 1 lot each from separate family PAN accounts (with matching bank/UPI mandates) maximizes retail lottery chances.',
    ],
  },
  {
    icon: Layers,
    title: 'Mainboard vs SME IPOs: Key Differences & Risks',
    summary:
      'SME IPOs often show high percentage GMPs, but carry sharper liquidity and lot-size risks.',
    points: [
      'Minimum Ticket Size: Mainboard retail lots are ~₹14,000–₹15,000, whereas SME IPO minimum applications typically exceed ₹1,00,000–₹1,40,000+.',
      'Post-Listing Liquidity: SME stocks trade in full lots even after listing, making exits harder during lower circuits.',
      'Circuit Limits & Volatility: Sharp post-listing swings are common in SME issues; always inspect fundamentals and promoter track record.',
    ],
  },
  {
    icon: Scale,
    title: 'Reading Valuation Metrics: P/B, P/E, ROE & Book Value',
    summary:
      'Never rely solely on GMP — cross-check whether the company is priced fairly relative to listed peers.',
    points: [
      'P/B (Price-to-Book): Crucial for banks, NBFCs, and microfinance companies. Compare Post-Issue P/B against listed Peer Avg P/B.',
      'P/E (Price-to-Earnings): Useful for profitable consumer, manufacturing, and tech companies with stable earnings.',
      'ROE (Return on Equity): Measures capital efficiency — higher sustainable ROE (e.g., 15%+) often justifies richer valuation multiples.',
      'GNPA (Gross NPA): Key asset-quality check for lenders; rising GNPA can compress listing multiples quickly.',
    ],
  },
];

export function GuidesPage() {
  useDocumentMeta({
    title: 'IPO Investor Guides — GMP, Allotment Rules & Valuation | IPO GMP Pulse',
    description:
      'Learn how IPO GMP works, retail vs HNI allotment lottery rules, Mainboard vs SME differences, and how to evaluate P/B, P/E, and ROE before applying.',
  });

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h1 className="text-lg font-bold text-slate-900">
          IPO Investor Guides &amp; Playbook
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Practical fundamentals for evaluating Mainboard and SME public issues in India.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {GUIDES.map(({ icon: Icon, title, summary, points }) => (
          <article
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">{title}</h2>
                <p className="mt-1 text-xs text-slate-600">{summary}</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-700">
              {points.map((pt) => (
                <li key={pt} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Ready to test an IPO scenario?
            </h2>
            <p className="text-xs text-slate-600">
              Check live active issues on the board or run custom What-If math in the calculator.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            View Live IPOs
          </Link>
          <Link
            to="/calculator"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Open Calculator
          </Link>
        </div>
      </section>
    </div>
  );
}
