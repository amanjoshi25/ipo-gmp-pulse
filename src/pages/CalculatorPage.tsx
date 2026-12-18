import { useNavigate } from 'react-router-dom';
import { QuickCalculator } from '@/components/QuickCalculator';
import { useIpoStore } from '@/context/ipoStore';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export function CalculatorPage() {
  useDocumentMeta({
    title: 'IPO GMP & Lot Profit Calculator — IPO GMP Pulse',
    description:
      'Calculate estimated IPO listing price, percentage listing gain, profit per lot, minimum investment, and peer P/B valuation gap.',
  });

  const navigate = useNavigate();
  const { saveIpo } = useIpoStore();

  return (
    <div className="space-y-6">
      <QuickCalculator
        onSaveAsTracked={async (ipo) => {
          const saved = await saveIpo(ipo);
          navigate(`/ipo/${saved.slug ?? saved.id}`);
        }}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          How IPO Listing Gains Are Calculated
        </h2>
        <div className="mt-3 grid gap-3 text-xs leading-relaxed text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="font-semibold text-slate-900">
              Est. Listing Price
            </div>
            <p className="mt-1">
              <code>Issue Price + Current GMP</code>. Represents the indicative
              opening price implied by grey market quotes.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="font-semibold text-slate-900">Expected Gain %</div>
            <p className="mt-1">
              <code>(GMP / Issue Price) × 100</code>. Helps compare returns
              across differently priced IPOs.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="font-semibold text-slate-900">Profit Per Lot</div>
            <p className="mt-1">
              <code>GMP × Lot Size</code>. Estimated gross rupee gain if you are
              allotted 1 retail lot.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="font-semibold text-slate-900">
              Peer P/B Valuation Gap
            </div>
            <p className="mt-1">
              Compares Post-Issue P/B against listed Peer Avg P/B to spot
              discounts vs stretched pricing.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
