import {
  Activity,
  BarChart3,
  Calendar,
  Camera,
  ExternalLink,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useId, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IpoRecord } from '@/types/ipo';
import {
  buildScenarioPreviews,
  calculateIpoMetrics,
  calculateValuationSignal,
  formatInr,
  formatPct,
  formatShortDate,
} from '@/utils/calculations';

interface IpoDetailPanelProps {
  ipo: IpoRecord | null;
  onLogSnapshot: (ipo: IpoRecord) => void;
  onEdit: (ipo: IpoRecord) => void;
}

function formatChartTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function IpoDetailPanel({
  ipo,
  onLogSnapshot,
  onEdit,
}: IpoDetailPanelProps) {
  const [simulatedGmp, setSimulatedGmp] = useState<number>(
    () => ipo?.currentGmp ?? 0,
  );
  const sliderId = useId();

  if (!ipo) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <BarChart3 className="mx-auto h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-base font-semibold text-slate-800">
          Select an IPO to inspect details
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          View issue dates, peer P/B valuation gaps, subscription multiples, What-If GMP slider, and trend history.
        </p>
      </section>
    );
  }

  const hasPrice = ipo.issuePrice > 0;
  const hasLot = ipo.lotSize > 0;

  const baseMetrics = calculateIpoMetrics(
    ipo.issuePrice,
    ipo.lotSize,
    ipo.currentGmp,
  );
  const simMetrics = calculateIpoMetrics(
    ipo.issuePrice,
    ipo.lotSize,
    simulatedGmp,
  );
  const valuationSignal = calculateValuationSignal(ipo.valuation);
  const scenarios = buildScenarioPreviews(
    ipo.issuePrice,
    ipo.lotSize,
    ipo.currentGmp,
  );

  const sliderBound = Math.max(
    50,
    Math.ceil(Math.max(Math.abs(ipo.currentGmp) * 2, ipo.issuePrice * 0.6)),
  );
  const minSlider = -sliderBound;
  const maxSlider = sliderBound;

  const chartData = ipo.gmpHistory.map((snap, idx) => ({
    index: idx + 1,
    label: formatChartTime(snap.timestamp),
    gmp: snap.gmp,
    gainPct:
      ipo.issuePrice > 0
        ? Number(((snap.gmp / ipo.issuePrice) * 100).toFixed(2))
        : 0,
    source: snap.source,
  }));

  const maxPB = Math.max(
    ipo.valuation.postIssuePB ?? 0,
    ipo.valuation.peerAvgPB ?? 0,
    1,
  );

  const subEntries = [
    { label: 'QIB', value: ipo.subscription?.qib },
    { label: 'NII / HNI', value: ipo.subscription?.nii },
    { label: 'Retail', value: ipo.subscription?.retail },
    { label: 'Total', value: ipo.subscription?.total },
  ];
  const maxSub = Math.max(1, ...subEntries.map((item) => item.value ?? 0));

  return (
    <section
      aria-labelledby="detail-panel-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="detail-panel-title"
              className="text-xl font-bold text-slate-900"
            >
              {ipo.name}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {ipo.category}
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {ipo.status}
            </span>
            {ipo.allotmentUrl ? (
              <a
                href={ipo.allotmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                Check Allotment{ipo.registrarName ? ` (${ipo.registrarName})` : ''}
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
            {ipo.rhpUrl ? (
              <a
                href={ipo.rhpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
              >
                Official RHP
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Last synced: {formatChartTime(ipo.lastUpdated)}
            {ipo.gmpUpdatedLabel ? ` · Source GMP time: ${ipo.gmpUpdatedLabel}` : ''} ·{' '}
            <span className="font-medium text-slate-700">{ipo.source}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onLogSnapshot(ipo)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Camera className="h-3.5 w-3.5" />
            Log New GMP Snapshot
          </button>
          <button
            type="button"
            onClick={() => onEdit(ipo)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Fundamentals
          </button>
        </div>
      </div>

      {/* IPO Dates & Size Strip */}
      {ipo.dates || ipo.ipoSize || ipo.peRatio !== undefined ? (
        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-6">
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <Calendar className="h-3 w-3" /> Open Date
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900">
              {formatShortDate(ipo.dates?.openDate)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Close Date
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900">
              {formatShortDate(ipo.dates?.closeDate)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Allotment
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900">
              {formatShortDate(ipo.dates?.allotmentDate)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Listing Date
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900">
              {formatShortDate(ipo.dates?.listingDate)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Issue Size
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900">
              {ipo.ipoSize ?? '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              P/E Multiple
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums">
              {ipo.peRatio !== undefined ? `${ipo.peRatio.toFixed(2)}x` : '—'}
            </div>
          </div>
        </div>
      ) : null}

      {/* Top Metrics Row */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Est. Listing Price
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
            {hasPrice
              ? formatInr(baseMetrics.estimatedListingPrice, { decimals: 2 })
              : 'Price TBA'}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {hasPrice
              ? ipo.currentGmp === 0
                ? `Issue ${formatInr(ipo.issuePrice)} · GMP: No Quote Yet`
                : `Issue ${formatInr(ipo.issuePrice)} + GMP ${formatInr(ipo.currentGmp, { signed: true })}`
              : ipo.currentGmp === 0
                ? 'GMP: No Quote Yet'
                : `Current GMP: ${formatInr(ipo.currentGmp, { signed: true })}`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Expected Gain
          </div>
          <div
            className={`mt-1 text-lg font-bold tabular-nums ${
              !hasPrice
                ? 'text-slate-500'
                : baseMetrics.expectedListingGainPct > 0
                  ? 'text-emerald-700'
                  : baseMetrics.expectedListingGainPct < 0
                    ? 'text-rose-700'
                    : 'text-slate-800'
            }`}
          >
            {hasPrice
              ? formatPct(baseMetrics.expectedListingGainPct, { signed: true })
              : 'TBA'}
          </div>
          <div className="text-xs text-slate-500">Based on current GMP</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Est. Profit / Lot
          </div>
          <div
            className={`mt-1 text-lg font-bold tabular-nums ${
              !hasLot
                ? 'text-slate-500'
                : baseMetrics.estimatedProfitPerLot > 0
                  ? 'text-emerald-700'
                  : baseMetrics.estimatedProfitPerLot < 0
                    ? 'text-rose-700'
                    : 'text-slate-800'
            }`}
          >
            {hasLot
              ? formatInr(baseMetrics.estimatedProfitPerLot, { signed: true })
              : 'Lot TBA'}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {hasLot ? `1 Lot = ${ipo.lotSize} shares` : 'Lot size pending'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Min Investment
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
            {hasPrice && hasLot ? formatInr(baseMetrics.minInvestment) : 'TBA'}
          </div>
          <div className="text-xs text-slate-500">Retail 1-lot application</div>
        </div>
      </div>

      {/* Main Inspector Grid */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Left: Valuation & Subscription */}
        <div className="space-y-5 lg:col-span-5">
          {/* Valuation vs Peers */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Valuation vs Peers
                </h3>
              </div>
              {valuationSignal ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    valuationSignal.label === 'Discount to Peers'
                      ? 'bg-emerald-100 text-emerald-800'
                      : valuationSignal.label === 'Premium / Stretched'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {valuationSignal.label} (
                  {formatPct(valuationSignal.diffPct, { signed: true, decimals: 1 })})
                </span>
              ) : null}
            </div>

            {valuationSignal ? (
              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-slate-600">Post-Issue P/B</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {valuationSignal.postIssuePB.toFixed(2)}x
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{
                        width: `${Math.min(
                          100,
                          (valuationSignal.postIssuePB / maxPB) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-slate-600">Peer Avg P/B</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {valuationSignal.peerAvgPB.toFixed(2)}x
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (valuationSignal.peerAvgPB / maxPB) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                {ipo.valuation.postIssuePB !== undefined
                  ? `Post-Issue P/B is ${ipo.valuation.postIssuePB.toFixed(2)}x. Add Peer Avg P/B via "Edit Fundamentals" to compare.`
                  : 'Add Post-Issue P/B and Peer Avg P/B in "Edit Fundamentals" to view peer valuation gap.'}
              </p>
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
              <div>
                <dt className="text-slate-500">Book Value</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {ipo.valuation.bookValue !== undefined
                    ? formatInr(ipo.valuation.bookValue, { decimals: 2 })
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">ROE</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {ipo.valuation.roe !== undefined
                    ? `${ipo.valuation.roe.toFixed(2)}%`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">GNPA</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {ipo.valuation.gnpa !== undefined
                    ? `${ipo.valuation.gnpa.toFixed(2)}%`
                    : '—'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Subscription Breakdown */}
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Subscription Breakdown (x)
            </h3>
            <div className="mt-3 space-y-2.5">
              {subEntries.map((item) => {
                const val = item.value ?? 0;
                const widthPct = item.value !== undefined ? (val / maxSub) * 100 : 0;
                return (
                  <div key={item.label}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-600">{item.label}</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {item.value !== undefined ? `${item.value.toFixed(2)}x` : '—'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          item.label === 'Total' ? 'bg-emerald-600' : 'bg-slate-700'
                        }`}
                        style={{ width: `${Math.min(100, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: What-If Slider + GMP History Chart */}
        <div className="space-y-5 lg:col-span-7">
          {/* Interactive What-If Scenario Simulator */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Interactive GMP What-If Simulator
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimulatedGmp(ipo.currentGmp)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({formatInr(ipo.currentGmp, { signed: true })})
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <label htmlFor={sliderId} className="sr-only">
                  Simulated GMP in Rupees
                </label>
                <input
                  id={sliderId}
                  type="range"
                  min={minSlider}
                  max={maxSlider}
                  step={0.5}
                  value={Math.max(minSlider, Math.min(maxSlider, simulatedGmp))}
                  onChange={(e) => setSimulatedGmp(Number.parseFloat(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-indigo-600"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>{formatInr(minSlider)}</span>
                  <span>₹0</span>
                  <span>{formatInr(maxSlider, { signed: true })}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Sim GMP:</span>
                <input
                  type="number"
                  aria-label="Simulated GMP numeric value"
                  step="0.5"
                  value={simulatedGmp}
                  onChange={(e) => {
                    const v = Number.parseFloat(e.target.value);
                    setSimulatedGmp(Number.isFinite(v) ? v : 0);
                  }}
                  className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Sim Listing Price</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {hasPrice
                    ? formatInr(simMetrics.estimatedListingPrice, { decimals: 2 })
                    : 'TBA'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Sim Gain %</div>
                <div
                  className={`text-sm font-bold tabular-nums ${
                    !hasPrice
                      ? 'text-slate-500'
                      : simMetrics.expectedListingGainPct > 0
                        ? 'text-emerald-700'
                        : simMetrics.expectedListingGainPct < 0
                          ? 'text-rose-700'
                          : 'text-slate-800'
                  }`}
                >
                  {hasPrice
                    ? formatPct(simMetrics.expectedListingGainPct, { signed: true })
                    : 'TBA'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Sim Profit / Lot</div>
                <div
                  className={`text-sm font-bold tabular-nums ${
                    !hasLot
                      ? 'text-slate-500'
                      : simMetrics.estimatedProfitPerLot > 0
                        ? 'text-emerald-700'
                        : simMetrics.estimatedProfitPerLot < 0
                          ? 'text-rose-700'
                          : 'text-slate-800'
                  }`}
                >
                  {hasLot
                    ? formatInr(simMetrics.estimatedProfitPerLot, { signed: true })
                    : 'TBA'}
                </div>
              </div>
            </div>

            {/* Bear / Base / Bull quick presets */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {scenarios.map((sc) => {
                const active = simulatedGmp === sc.gmp;
                return (
                  <button
                    key={sc.key}
                    type="button"
                    onClick={() => setSimulatedGmp(sc.gmp)}
                    className={`rounded-lg border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {sc.label}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-900 tabular-nums">
                      GMP {formatInr(sc.gmp, { signed: true })}
                      {hasPrice
                        ? ` (${formatPct(sc.metrics.expectedListingGainPct, {
                            signed: true,
                            decimals: 1,
                          })})`
                        : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* GMP History Trend Chart */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  GMP History Trend ({chartData.length} snapshot
                  {chartData.length === 1 ? '' : 's'})
                </h3>
              </div>
              <span className="text-xs text-slate-500">₹ per share</span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gmpGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="4 4" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '0.75rem',
                      borderColor: '#cbd5e1',
                      fontSize: '12px',
                    }}
                    formatter={(value) => {
                      const numeric = typeof value === 'number' ? value : Number(value);
                      return [
                        hasPrice
                          ? `${formatInr(numeric, { signed: true })} (${formatPct(
                              (numeric / ipo.issuePrice) * 100,
                              { signed: true },
                            )})`
                          : formatInr(numeric, { signed: true }),
                        'GMP',
                      ];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="gmp"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#gmpGradient)"
                    dot={{ r: 4, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
