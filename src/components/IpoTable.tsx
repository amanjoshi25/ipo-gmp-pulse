import { Calendar, Camera, Pencil, Search, Trash2 } from 'lucide-react';
import { useId } from 'react';
import type { IpoCategory, IpoRecord, IpoStatus } from '@/types/ipo';
import {
  calculateIpoMetrics,
  calculateValuationSignal,
  formatInr,
  formatPct,
  formatShortDate,
} from '@/utils/calculations';

interface IpoTableProps {
  ipos: IpoRecord[];
  selectedId: string | null;
  searchQuery: string;
  statusFilter: IpoStatus | 'All';
  categoryFilter: IpoCategory | 'All';
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: IpoStatus | 'All') => void;
  onCategoryFilterChange: (val: IpoCategory | 'All') => void;
  onSelect: (ipo: IpoRecord) => void;
  onLogSnapshot: (ipo: IpoRecord) => void;
  onEdit: (ipo: IpoRecord) => void;
  onDelete: (ipo: IpoRecord) => void;
  onSyncNow: () => void;
}

const STATUS_OPTIONS: Array<IpoStatus | 'All'> = [
  'All',
  'Open',
  'Upcoming',
  'Closed',
  'Listed',
];

const CATEGORY_OPTIONS: Array<IpoCategory | 'All'> = ['All', 'Mainboard', 'SME'];

function statusBadgeClass(status: IpoStatus): string {
  switch (status) {
    case 'Open':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Upcoming':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Closed':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Listed':
      return 'bg-slate-200 text-slate-800 border-slate-300';
  }
}

export function IpoTable({
  ipos,
  selectedId,
  searchQuery,
  statusFilter,
  categoryFilter,
  onSearchChange,
  onStatusFilterChange,
  onCategoryFilterChange,
  onSelect,
  onLogSnapshot,
  onEdit,
  onDelete,
  onSyncNow,
}: IpoTableProps) {
  const searchId = useId();
  const headingId = useId();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id={headingId} className="text-base font-semibold text-slate-900">
            Active IPOs &amp; Live GMP ({ipos.length})
          </h2>
          <p className="text-xs text-slate-500">
            Shows Upcoming, Open &amp; Closed IPOs with dates &amp; live GMP. Listed IPOs are auto-removed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <label htmlFor={searchId} className="sr-only">
              Search tracked IPOs
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id={searchId}
              type="search"
              placeholder="Search IPO name..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) =>
              onCategoryFilterChange(e.target.value as IpoCategory | 'All')
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
        {STATUS_OPTIONS.map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusFilterChange(status)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {/* Table or Empty State */}
      {ipos.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            No IPOs match your current filters.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Sync live Upcoming &amp; Open IPOs from Chittorgarh or add an IPO manually.
          </p>
          <button
            type="button"
            onClick={onSyncNow}
            className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Fetch Live IPOs Now
          </button>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={headingId}
          className="ipo-table-wrapper max-h-[560px]"
        >
          <table className="ipo-table text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="px-4 py-3">
                  IPO / Status
                </th>
                <th scope="col" className="px-3 py-3">
                  Issue Dates
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Issue Price
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Current GMP
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Est. Listing
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Profit / Lot
                </th>
                <th scope="col" className="px-3 py-3">
                  Valuation / Sub
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ipos.map((ipo) => {
                const hasPrice = ipo.issuePrice > 0;
                const hasLot = ipo.lotSize > 0;
                const metrics = calculateIpoMetrics(
                  ipo.issuePrice,
                  ipo.lotSize,
                  ipo.currentGmp,
                );
                const valSignal = calculateValuationSignal(ipo.valuation);
                const isSelected = ipo.id === selectedId;

                return (
                  <tr
                    key={ipo.id}
                    onClick={() => onSelect(ipo)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-indigo-50/70 hover:bg-indigo-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <th scope="row" className="px-4 py-3 font-normal">
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {ipo.name}
                          </span>
                          {ipo.isSample ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                              Sample
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-medium ${statusBadgeClass(
                              ipo.status,
                            )}`}
                          >
                            {ipo.status}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                            {ipo.category}
                          </span>
                          {ipo.ipoSize ? (
                            <span className="text-slate-500">{ipo.ipoSize}</span>
                          ) : null}
                        </div>
                      </div>
                    </th>

                    <td data-label="Issue Dates" className="px-3 py-3 text-xs">
                      {ipo.dates?.openDate || ipo.dates?.closeDate ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 font-medium text-slate-800 whitespace-nowrap">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            {formatShortDate(ipo.dates?.openDate)} –{' '}
                            {formatShortDate(ipo.dates?.closeDate)}
                          </div>
                          {ipo.dates?.listingDate ? (
                            <div className="text-[11px] text-slate-500 whitespace-nowrap">
                              List: {formatShortDate(ipo.dates.listingDate)}
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-slate-400">TBA</span>
                      )}
                    </td>

                    <td
                      data-label="Issue Price"
                      className="px-3 py-3 text-right tabular-nums"
                    >
                      {hasPrice ? (
                        <>
                          <div className="font-semibold text-slate-900">
                            {formatInr(ipo.issuePrice)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {hasLot ? `${ipo.lotSize} sh · ${formatInr(metrics.minInvestment)}` : 'Lot TBA'}
                          </div>
                        </>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          TBA
                        </span>
                      )}
                    </td>

                    <td
                      data-label="Current GMP"
                      className="px-3 py-3 text-right tabular-nums"
                    >
                      <div
                        className={`font-bold ${
                          ipo.currentGmp > 0
                            ? 'text-emerald-700'
                            : ipo.currentGmp < 0
                              ? 'text-rose-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {formatInr(ipo.currentGmp, { signed: true })}
                      </div>
                      <div className="text-[11px] text-slate-400 whitespace-nowrap">
                        {ipo.gmpUpdatedLabel ?? ipo.source}
                      </div>
                    </td>

                    <td
                      data-label="Est. Listing"
                      className="px-3 py-3 text-right tabular-nums"
                    >
                      {hasPrice ? (
                        <>
                          <div className="font-semibold text-slate-900">
                            {formatInr(metrics.estimatedListingPrice, { decimals: 2 })}
                          </div>
                          <div
                            className={`text-xs font-semibold ${
                              metrics.expectedListingGainPct > 0
                                ? 'text-emerald-700'
                                : metrics.expectedListingGainPct < 0
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {formatPct(metrics.expectedListingGainPct, { signed: true })}
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">TBA</span>
                      )}
                    </td>

                    <td
                      data-label="Profit / Lot"
                      className={`px-3 py-3 text-right font-semibold tabular-nums ${
                        !hasLot
                          ? 'text-slate-400'
                          : metrics.estimatedProfitPerLot > 0
                            ? 'text-emerald-700'
                            : metrics.estimatedProfitPerLot < 0
                              ? 'text-rose-700'
                              : 'text-slate-700'
                      }`}
                    >
                      {hasLot
                        ? formatInr(metrics.estimatedProfitPerLot, { signed: true })
                        : 'TBA'}
                    </td>

                    <td data-label="Valuation / Sub" className="px-3 py-3">
                      <div className="space-y-1">
                        {ipo.subscription?.total !== undefined ? (
                          <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 tabular-nums">
                            Sub: {ipo.subscription.total.toFixed(2)}x
                          </span>
                        ) : null}
                        {valSignal ? (
                          <div className="text-[11px] font-medium text-slate-700">
                            {valSignal.label} (
                            {formatPct(valSignal.diffPct, {
                              signed: true,
                              decimals: 0,
                            })}
                            )
                          </div>
                        ) : ipo.valuation.postIssuePB !== undefined ? (
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            P/B: {ipo.valuation.postIssuePB.toFixed(2)}x
                            {ipo.valuation.roe !== undefined
                              ? ` · ROE ${ipo.valuation.roe.toFixed(1)}%`
                              : ''}
                          </div>
                        ) : ipo.valuation.roe !== undefined ? (
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            ROE: {ipo.valuation.roe.toFixed(1)}%
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>

                    <td
                      data-label="Actions"
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLogSnapshot(ipo)}
                          title="Log New GMP Snapshot"
                          aria-label={`Log GMP snapshot for ${ipo.name}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Log GMP</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(ipo)}
                          title="Edit IPO"
                          aria-label={`Edit ${ipo.name}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(ipo)}
                          title="Delete IPO"
                          aria-label={`Delete ${ipo.name}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
