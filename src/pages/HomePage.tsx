import {
  ArrowRight,
  Award,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useIpoStore } from '@/context/ipoStore';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import type {
  IpoCategory,
  IpoRecord,
  IpoStatus,
  RecentListingRecord,
} from '@/types/ipo';
import {
  calculateIpoMetrics,
  formatInr,
  formatPct,
  formatShortDate,
  getTodayIstDateString,
  getUrgencyBadge,
  type UrgencyBadgeKind,
} from '@/utils/calculations';

type SortOption = 'default' | 'gain_desc' | 'gmp_desc' | 'sub_desc';

const STATUS_TABS: Array<IpoStatus | 'All'> = [
  'All',
  'Open',
  'Upcoming',
  'Closed',
];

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

function renderUrgencyPill(kind: UrgencyBadgeKind | null) {
  if (!kind) return null;
  if (kind === 'closing_today') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
        <Clock className="h-2.5 w-2.5" />
        Closing Today · 5 PM UPI
      </span>
    );
  }
  if (kind === 'allotment_today') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
        Allotment Today
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
      Listing Today
    </span>
  );
}

function getScorecardBadge(item: RecentListingRecord): {
  label: string;
  cls: string;
} {
  const diff = item.actualGainPct - item.expectedGainPct;
  if (Math.abs(diff) <= 5) {
    return {
      label: 'Aligned (±5%)',
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    };
  }
  if (diff > 5) {
    return {
      label: 'Beat GMP',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  return {
    label: 'Below GMP',
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
  };
}

export function HomePage() {
  useDocumentMeta({
    title: 'IPO GMP Pulse — Live Mainboard & SME IPO GMP, Dates & Allotment',
    description:
      'Check live Grey Market Premium (GMP), issue dates, listing dates, subscription multiples, and official allotment links for active Mainboard & SME IPOs in India.',
  });

  const navigate = useNavigate();
  const { ipos, recentListings, loading, syncNow, exportJson, importJsonFile } =
    useIpoStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<IpoStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<IpoCategory | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const searchId = useId();
  const tableHeadingId = useId();
  const scorecardHeadingId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const todayIst = getTodayIstDateString();

  const counts = useMemo(() => {
    let open = 0;
    let upcoming = 0;
    let closed = 0;
    let closingToday = 0;
    let topGainer: { ipo: IpoRecord; gainPct: number } | null = null;

    for (const ipo of ipos) {
      if (ipo.status === 'Open') {
        open += 1;
        if (ipo.dates?.closeDate === todayIst) closingToday += 1;
      } else if (ipo.status === 'Upcoming') {
        upcoming += 1;
      } else if (ipo.status === 'Closed') {
        closed += 1;
      }

      if (ipo.issuePrice > 0) {
        const gainPct = (ipo.currentGmp / ipo.issuePrice) * 100;
        if (!topGainer || gainPct > topGainer.gainPct) {
          topGainer = { ipo, gainPct };
        }
      }
    }

    return { open, upcoming, closed, closingToday, topGainer };
  }, [ipos, todayIst]);

  const filteredIpos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = ipos.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'gain_desc') {
        const aGain = a.issuePrice > 0 ? a.currentGmp / a.issuePrice : -Infinity;
        const bGain = b.issuePrice > 0 ? b.currentGmp / b.issuePrice : -Infinity;
        return bGain - aGain;
      }
      if (sortBy === 'gmp_desc') {
        return b.currentGmp - a.currentGmp;
      }
      const aSub = a.subscription?.total ?? -1;
      const bSub = b.subscription?.total ?? -1;
      return bSub - aSub;
    });
  }, [ipos, searchQuery, statusFilter, categoryFilter, sortBy]);

  const scorecardStats = useMemo(() => {
    if (recentListings.length === 0) return null;
    const positiveCount = recentListings.filter((r) => r.actualGainPct > 0).length;
    const avgGain =
      recentListings.reduce((sum, r) => sum + r.actualGainPct, 0) /
      recentListings.length;
    return { positiveCount, avgGain };
  }, [recentListings]);

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await importJsonFile(file);
  };

  return (
    <div className="space-y-6">
      {/* Quick Summary Cards */}
      <section
        aria-label="IPO market snapshot"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === 'Open' ? 'All' : 'Open'))
          }
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Open'
              ? 'border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-300'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Open For Bidding
            </span>
            {counts.closingToday > 0 ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                {counts.closingToday} Closing Today
              </span>
            ) : null}
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.open}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Active Mainboard &amp; SME issues
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Upcoming' ? 'All' : 'Upcoming',
            )
          }
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Upcoming'
              ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-300'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Upcoming IPOs
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700 tabular-nums">
            {counts.upcoming}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Scheduled to open soon
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === 'Closed' ? 'All' : 'Closed'))
          }
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Closed'
              ? 'border-amber-400 bg-amber-50/70 ring-1 ring-amber-300'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Awaiting Listing
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
            {counts.closed}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Allotment &amp; listing pending
          </div>
        </button>

        {counts.topGainer ? (
          <Link
            to={`/ipo/${counts.topGainer.ipo.slug ?? counts.topGainer.ipo.id}`}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/30"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Highest GMP %
            </div>
            <div className="mt-1 truncate text-base font-bold text-slate-900">
              {counts.topGainer.ipo.name}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
              {formatInr(counts.topGainer.ipo.currentGmp, { signed: true })} (
              {formatPct(counts.topGainer.gainPct, { signed: true })}) →
            </div>
          </Link>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Highest GMP %
            </div>
            <div className="mt-2 text-sm text-slate-400">No active data</div>
          </div>
        )}
      </section>

      {/* Main Live IPO Board */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id={tableHeadingId}
              className="text-lg font-bold text-slate-900"
            >
              Active IPOs &amp; Live GMP ({filteredIpos.length})
            </h1>
            <p className="text-xs text-slate-500">
              Click any IPO to open its full analysis, timeline, GMP chart, and allotment links. Listed IPOs are auto-removed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-52 sm:flex-initial">
              <label htmlFor={searchId} className="sr-only">
                Search active IPOs
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id={searchId}
                type="search"
                placeholder="Search IPO..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as IpoCategory | 'All')
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            >
              <option value="All">All Categories</option>
              <option value="Mainboard">Mainboard</option>
              <option value="SME">SME</option>
            </select>

            <select
              aria-label="Sort IPOs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
            >
              <option value="default">Sort: Status &amp; Date</option>
              <option value="gain_desc">Sort: Highest Gain %</option>
              <option value="gmp_desc">Sort: Highest GMP (₹)</option>
              <option value="sub_desc">Sort: Highest Sub (x)</option>
            </select>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
          {STATUS_TABS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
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

        {loading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Loading live IPOs &amp; GMP...
          </div>
        ) : filteredIpos.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No active IPOs match your current filters.
            </p>
            <button
              type="button"
              onClick={() => void syncNow()}
              className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Refresh Live IPOs
            </button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableHeadingId}
            className="ipo-table-wrapper"
          >
            <table className="ipo-table text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-4 py-3">
                    IPO / Type
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Issue &amp; Listing Dates
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Price &amp; Min Lot
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Live GMP &amp; Gain
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Est. Listing / Profit
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Subscription
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIpos.map((ipo) => {
                  const hasPrice = ipo.issuePrice > 0;
                  const hasLot = ipo.lotSize > 0;
                  const hasGmpQuote = ipo.currentGmp !== 0;
                  const urgency = getUrgencyBadge(ipo, todayIst);
                  const metrics = calculateIpoMetrics(
                    ipo.issuePrice,
                    ipo.lotSize,
                    ipo.currentGmp,
                  );
                  const detailHref = `/ipo/${ipo.slug ?? ipo.id}`;

                  return (
                    <tr
                      key={ipo.id}
                      onClick={() => navigate(detailHref)}
                      className={`cursor-pointer transition ${
                        urgency === 'closing_today'
                          ? 'bg-rose-50/35 hover:bg-rose-50/60'
                          : 'hover:bg-indigo-50/40'
                      }`}
                    >
                      <th scope="row" className="px-4 py-3.5 font-normal">
                        <div className="flex flex-col gap-1">
                          <Link
                            to={detailHref}
                            onClick={(e) => e.stopPropagation()}
                            className="font-semibold text-slate-900 hover:text-indigo-700"
                          >
                            {ipo.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                              className={`rounded-full border px-2 py-0.5 font-semibold ${statusBadgeClass(
                                ipo.status,
                              )}`}
                            >
                              {ipo.status}
                            </span>
                            {renderUrgencyPill(urgency)}
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                              {ipo.category}
                            </span>
                            {ipo.ipoSize ? (
                              <span className="text-slate-500">
                                {ipo.ipoSize}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </th>

                      <td data-label="Dates" className="px-3 py-3.5 text-xs">
                        {ipo.dates?.openDate || ipo.dates?.closeDate ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800 whitespace-nowrap">
                              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                              {formatShortDate(ipo.dates?.openDate)} –{' '}
                              {formatShortDate(ipo.dates?.closeDate)}
                            </div>
                            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 whitespace-nowrap">
                              {ipo.dates?.allotmentDate ? (
                                <span>
                                  Allot: {formatShortDate(ipo.dates.allotmentDate)}
                                </span>
                              ) : null}
                              {ipo.dates?.listingDate ? (
                                <span className="font-medium text-slate-700">
                                  List: {formatShortDate(ipo.dates.listingDate)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Dates TBA</span>
                        )}
                      </td>

                      <td
                        data-label="Price & Lot"
                        className="px-3 py-3.5 text-right tabular-nums"
                      >
                        {hasPrice ? (
                          <>
                            <div className="font-semibold text-slate-900">
                              {formatInr(ipo.issuePrice)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {hasLot
                                ? `${ipo.lotSize} sh · ${formatInr(metrics.minInvestment)}`
                                : 'Lot TBA'}
                            </div>
                          </>
                        ) : (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            Price TBA
                          </span>
                        )}
                      </td>

                      <td
                        data-label="Live GMP"
                        className="px-3 py-3.5 text-right tabular-nums"
                      >
                        {hasGmpQuote ? (
                          <>
                            <div
                              className={`text-base font-bold ${
                                ipo.currentGmp > 0
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {formatInr(ipo.currentGmp, { signed: true })}
                            </div>
                            <div className="text-[11px] font-semibold">
                              {hasPrice ? (
                                <span
                                  className={
                                    metrics.expectedListingGainPct > 0
                                      ? 'text-emerald-700'
                                      : 'text-rose-700'
                                  }
                                >
                                  {formatPct(metrics.expectedListingGainPct, {
                                    signed: true,
                                  })}
                                </span>
                              ) : (
                                <span className="text-slate-400">
                                  {ipo.gmpUpdatedLabel ?? 'Live'}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-sm font-semibold text-slate-500">
                              ₹0
                            </div>
                            <div className="text-[11px] text-slate-400">
                              No Quote Yet
                            </div>
                          </>
                        )}
                      </td>

                      <td
                        data-label="Est. Listing / Profit"
                        className="px-3 py-3.5 text-right tabular-nums"
                      >
                        {hasPrice ? (
                          hasGmpQuote ? (
                            <>
                              <div className="font-semibold text-slate-900">
                                {formatInr(metrics.estimatedListingPrice, {
                                  decimals: 2,
                                })}
                              </div>
                              <div
                                className={`text-[11px] font-semibold ${
                                  metrics.estimatedProfitPerLot > 0
                                    ? 'text-emerald-700'
                                    : 'text-rose-700'
                                }`}
                              >
                                {hasLot
                                  ? `${formatInr(metrics.estimatedProfitPerLot, {
                                      signed: true,
                                    })} / lot`
                                  : 'Lot TBA'}
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Awaiting Quote
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">
                            Price TBA
                          </span>
                        )}
                      </td>

                      <td data-label="Subscription" className="px-3 py-3.5">
                        {ipo.subscription?.total !== undefined ? (
                          <div className="space-y-0.5">
                            <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 tabular-nums">
                              {ipo.subscription.total.toFixed(2)}x
                            </span>
                            {ipo.subscription.retail !== undefined ? (
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                Retail: {ipo.subscription.retail.toFixed(2)}x
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      <td
                        data-label="Inspect"
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {ipo.status === 'Closed' && ipo.allotmentUrl ? (
                            <a
                              href={ipo.allotmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                            >
                              Allotment
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : null}
                          <Link
                            to={detailHref}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
                          >
                            Details
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Subtle Backup Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-500">
          <span>
            Showing {filteredIpos.length} of {ipos.length} active IPO(s) ·
            Saved entries stay in your browser.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void exportJson()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3 w-3" />
              Export JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3 w-3" />
              Import JSON
            </button>
          </div>
        </div>
      </section>

      {/* Recent Listings Scorecard (Accuracy Proof) */}
      {recentListings.length > 0 ? (
        <section
          aria-labelledby={scorecardHeadingId}
          className="rounded-2xl border border-slate-200 bg-white shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id={scorecardHeadingId}
                  className="text-base font-bold text-slate-900"
                >
                  Recent Listings Scorecard (Last {recentListings.length} IPOs)
                </h2>
                <p className="text-xs text-slate-500">
                  Transparency track record comparing pre-listing GMP expectations vs actual NSE/BSE listing gains.
                </p>
              </div>
            </div>

            {scorecardStats ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
                  {scorecardStats.positiveCount}/{recentListings.length} Positive
                  Listings
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 font-semibold text-slate-700 tabular-nums">
                  Avg Listing Gain:{' '}
                  {formatPct(scorecardStats.avgGain, { signed: true })}
                </span>
              </div>
            ) : null}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={scorecardHeadingId}
            className="ipo-table-wrapper"
          >
            <table className="ipo-table text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-4 py-3">
                    Listed IPO
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Listed On
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Issue Price
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Expected GMP %
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Actual Listing
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    GMP vs Actual
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentListings.map((item) => {
                  const badge = getScorecardBadge(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <th scope="row" className="px-4 py-3 font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.name}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {item.category}
                          </span>
                        </div>
                      </th>
                      <td
                        data-label="Listed On"
                        className="px-3 py-3 text-xs text-slate-600"
                      >
                        {formatShortDate(item.listingDate)}
                      </td>
                      <td
                        data-label="Issue Price"
                        className="px-3 py-3 text-right font-medium text-slate-900 tabular-nums"
                      >
                        {formatInr(item.issuePrice)}
                      </td>
                      <td
                        data-label="Expected GMP %"
                        className="px-3 py-3 text-right tabular-nums"
                      >
                        {item.expectedGainPct !== 0 ? (
                          <span className="font-semibold text-slate-700">
                            {formatInr(item.expectedGmp, { signed: true })} (
                            {formatPct(item.expectedGainPct, {
                              signed: true,
                              decimals: 1,
                            })}
                            )
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No Quote (0%)
                          </span>
                        )}
                      </td>
                      <td
                        data-label="Actual Listing"
                        className="px-3 py-3 text-right tabular-nums"
                      >
                        <div className="font-bold text-slate-900">
                          {formatInr(item.actualListingPrice, { decimals: 2 })}
                        </div>
                        <div
                          className={`text-xs font-semibold ${
                            item.actualGainPct > 0
                              ? 'text-emerald-700'
                              : item.actualGainPct < 0
                                ? 'text-rose-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {formatPct(item.actualGainPct, { signed: true })}
                        </div>
                      </td>
                      <td
                        data-label="GMP vs Actual"
                        className="px-4 py-3 text-right"
                      >
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
