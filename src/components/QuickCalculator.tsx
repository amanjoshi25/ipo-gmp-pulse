import { Calculator, PlusCircle, RotateCcw } from 'lucide-react';
import { useId, useState } from 'react';
import type { IpoRecord } from '@/types/ipo';
import {
  calculateIpoMetrics,
  calculateValuationSignal,
  formatInr,
  formatPct,
} from '@/utils/calculations';

interface QuickCalculatorProps {
  onSaveAsTracked: (ipo: IpoRecord) => Promise<void>;
}

export function QuickCalculator({ onSaveAsTracked }: QuickCalculatorProps) {
  const [name, setName] = useState('');
  const [issuePrice, setIssuePrice] = useState<string>('110');
  const [lotSize, setLotSize] = useState<string>('136');
  const [currentGmp, setCurrentGmp] = useState<string>('15');
  const [postIssuePB, setPostIssuePB] = useState<string>('1.90');
  const [peerAvgPB, setPeerAvgPB] = useState<string>('1.15');
  const [saving, setSaving] = useState(false);

  const nameId = useId();
  const priceId = useId();
  const lotId = useId();
  const gmpId = useId();
  const pbId = useId();
  const peerPbId = useId();

  const parsedPrice = Number.parseFloat(issuePrice) || 0;
  const parsedLot = Math.max(0, Math.round(Number.parseFloat(lotSize) || 0));
  const parsedGmp = Number.parseFloat(currentGmp) || 0;
  const parsedPB = Number.parseFloat(postIssuePB);
  const parsedPeerPB = Number.parseFloat(peerAvgPB);

  const metrics = calculateIpoMetrics(parsedPrice, parsedLot, parsedGmp);
  const valuationSignal = calculateValuationSignal({
    postIssuePB: Number.isFinite(parsedPB) ? parsedPB : undefined,
    peerAvgPB: Number.isFinite(parsedPeerPB) ? parsedPeerPB : undefined,
  });

  const handleReset = () => {
    setName('');
    setIssuePrice('110');
    setLotSize('136');
    setCurrentGmp('0');
    setPostIssuePB('');
    setPeerAvgPB('');
  };

  const handleSave = async () => {
    if (parsedPrice <= 0 || parsedLot <= 0) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const trimmedName = name.trim() || `Custom IPO (₹${parsedPrice})`;
      const slug = trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await onSaveAsTracked({
        id: `${slug || 'ipo'}-${Date.now().toString(36)}`,
        name: trimmedName,
        category: 'Mainboard',
        status: 'Upcoming',
        issuePrice: parsedPrice,
        lotSize: parsedLot,
        currentGmp: parsedGmp,
        valuation: {
          postIssuePB: Number.isFinite(parsedPB) ? parsedPB : undefined,
          peerAvgPB: Number.isFinite(parsedPeerPB) ? parsedPeerPB : undefined,
        },
        source: 'manual',
        lastUpdated: now,
        gmpHistory: [{ timestamp: now, gmp: parsedGmp, source: 'manual' }],
      });
      setName('');
    } finally {
      setSaving(false);
    }
  };

  const gainTone =
    metrics.expectedListingGainPct > 0
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : metrics.expectedListingGainPct < 0
        ? 'text-rose-700 bg-rose-50 border-rose-200'
        : 'text-slate-700 bg-slate-50 border-slate-200';

  const valTone =
    valuationSignal?.label === 'Discount to Peers'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : valuationSignal?.label === 'Premium / Stretched'
        ? 'text-rose-700 bg-rose-50 border-rose-200'
        : 'text-amber-700 bg-amber-50 border-amber-200';

  return (
    <section
      aria-labelledby="quick-calc-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2
              id="quick-calc-heading"
              className="text-base font-semibold text-slate-900"
            >
              Quick Manual GMP Calculator
            </h2>
            <p className="text-xs text-slate-500">
              Test listing gains &amp; peer P/B valuation instantly, or save to your watchlist.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            disabled={saving || parsedPrice <= 0 || parsedLot <= 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save to Tracker'}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Inputs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
          <div className="col-span-2 sm:col-span-3">
            <label
              htmlFor={nameId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              IPO Name (optional for quick math)
            </label>
            <input
              id={nameId}
              type="text"
              placeholder="e.g., Svatantra Microfin"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor={priceId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Issue Price (₹)
            </label>
            <input
              id={priceId}
              type="number"
              min="0"
              step="0.05"
              value={issuePrice}
              onChange={(e) => setIssuePrice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor={lotId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Lot Size (Shares)
            </label>
            <input
              id={lotId}
              type="number"
              min="1"
              step="1"
              value={lotSize}
              onChange={(e) => setLotSize(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor={gmpId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Current GMP (₹)
            </label>
            <input
              id={gmpId}
              type="number"
              step="0.5"
              value={currentGmp}
              onChange={(e) => setCurrentGmp(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor={pbId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Post-Issue P/B
            </label>
            <input
              id={pbId}
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 1.90"
              value={postIssuePB}
              onChange={(e) => setPostIssuePB(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor={peerPbId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Peer Avg P/B
            </label>
            <input
              id={peerPbId}
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 1.15"
              value={peerAvgPB}
              onChange={(e) => setPeerAvgPB(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>
        </div>

        {/* Live Outputs */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Est. Listing Price
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatInr(metrics.estimatedListingPrice, { decimals: 2 })}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Min Lot: {formatInr(metrics.minInvestment)}
            </div>
          </div>

          <div className={`rounded-xl border p-3 ${gainTone}`}>
            <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
              Expected Gain %
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums">
              {formatPct(metrics.expectedListingGainPct, { signed: true })}
            </div>
            <div className="mt-0.5 text-xs font-medium tabular-nums">
              Profit/Lot: {formatInr(metrics.estimatedProfitPerLot, { signed: true })}
            </div>
          </div>

          <div
            className={`col-span-2 rounded-xl border p-3 ${
              valuationSignal
                ? valTone
                : 'border-slate-200 bg-slate-50/70 text-slate-600'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                  Peer P/B Valuation Gap
                </div>
                <div className="mt-0.5 text-sm font-semibold">
                  {valuationSignal
                    ? valuationSignal.label
                    : 'Enter Post-Issue & Peer Avg P/B'}
                </div>
              </div>
              {valuationSignal ? (
                <div className="text-right tabular-nums">
                  <div className="text-base font-bold">
                    {formatPct(valuationSignal.diffPct, { signed: true, decimals: 1 })}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {valuationSignal.postIssuePB.toFixed(2)}x vs{' '}
                    {valuationSignal.peerAvgPB.toFixed(2)}x peers
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
