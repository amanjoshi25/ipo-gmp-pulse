import type { IpoRecord, IpoValuation } from '@/types/ipo';

export type ValuationLabel =
  | 'Discount to Peers'
  | 'Fairly Priced'
  | 'Premium / Stretched';

export interface ValuationSignal {
  label: ValuationLabel;
  diffPct: number;
  postIssuePB: number;
  peerAvgPB: number;
}

export interface IpoMetrics {
  estimatedListingPrice: number;
  expectedListingGainPct: number;
  estimatedProfitPerLot: number;
  minInvestment: number;
}

export interface ScenarioPreview {
  key: 'bear' | 'base' | 'bull';
  label: string;
  gmp: number;
  metrics: IpoMetrics;
}

export type UrgencyBadgeKind =
  | 'closing_today'
  | 'allotment_today'
  | 'listing_today';

/**
 * Computes listing price, expected gain %, profit per lot, and minimum investment
 * for a given issue price, lot size, and GMP value.
 */
export function calculateIpoMetrics(
  issuePrice: number,
  lotSize: number,
  gmp: number,
): IpoMetrics {
  const safeIssuePrice = Number.isFinite(issuePrice) ? Math.max(0, issuePrice) : 0;
  const safeLotSize = Number.isFinite(lotSize) ? Math.max(0, lotSize) : 0;
  const safeGmp = Number.isFinite(gmp) ? gmp : 0;

  const estimatedListingPrice = safeIssuePrice + safeGmp;
  const expectedListingGainPct =
    safeIssuePrice > 0 ? (safeGmp / safeIssuePrice) * 100 : 0;
  const estimatedProfitPerLot = safeGmp * safeLotSize;
  const minInvestment = safeIssuePrice * safeLotSize;

  return {
    estimatedListingPrice,
    expectedListingGainPct,
    estimatedProfitPerLot,
    minInvestment,
  };
}

/**
 * Compares post-issue P/B against peer average P/B and returns a signal with % gap.
 * Returns null if either P/B multiple is missing or non-positive.
 */
export function calculateValuationSignal(
  valuation: IpoValuation,
): ValuationSignal | null {
  const { postIssuePB, peerAvgPB } = valuation;
  if (
    postIssuePB === undefined ||
    peerAvgPB === undefined ||
    !Number.isFinite(postIssuePB) ||
    !Number.isFinite(peerAvgPB) ||
    postIssuePB <= 0 ||
    peerAvgPB <= 0
  ) {
    return null;
  }

  const diffPct = ((postIssuePB - peerAvgPB) / peerAvgPB) * 100;

  let label: ValuationLabel = 'Fairly Priced';
  if (diffPct <= -5) {
    label = 'Discount to Peers';
  } else if (diffPct >= 10) {
    label = 'Premium / Stretched';
  }

  return {
    label,
    diffPct,
    postIssuePB,
    peerAvgPB,
  };
}

/**
 * Builds Bear / Base / Bull scenario previews around the current or simulated GMP.
 */
export function buildScenarioPreviews(
  issuePrice: number,
  lotSize: number,
  currentGmp: number,
): ScenarioPreview[] {
  const step = Math.max(5, Math.round(Math.abs(currentGmp) * 0.5));
  const bearGmp = currentGmp - step;
  const bullGmp = currentGmp + step;

  return [
    {
      key: 'bear',
      label: 'Bear Case',
      gmp: bearGmp,
      metrics: calculateIpoMetrics(issuePrice, lotSize, bearGmp),
    },
    {
      key: 'base',
      label: 'Base (Current)',
      gmp: currentGmp,
      metrics: calculateIpoMetrics(issuePrice, lotSize, currentGmp),
    },
    {
      key: 'bull',
      label: 'Bull Case',
      gmp: bullGmp,
      metrics: calculateIpoMetrics(issuePrice, lotSize, bullGmp),
    },
  ];
}

export function getTodayIstDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getUrgencyBadge(
  ipo: Pick<IpoRecord, 'status' | 'dates'>,
  todayIst = getTodayIstDateString(),
): UrgencyBadgeKind | null {
  if (ipo.status === 'Open' && ipo.dates?.closeDate === todayIst) {
    return 'closing_today';
  }
  if (ipo.status === 'Closed' && ipo.dates?.allotmentDate === todayIst) {
    return 'allotment_today';
  }
  if (ipo.status === 'Closed' && ipo.dates?.listingDate === todayIst) {
    return 'listing_today';
  }
  return null;
}

export function formatInr(
  value: number,
  options?: { signed?: boolean; decimals?: number },
): string {
  const decimals = options?.decimals ?? 0;
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);

  if (value < 0) return `-₹${formatted}`;
  if (options?.signed && value > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

export function formatPct(
  value: number,
  options?: { signed?: boolean; decimals?: number },
): string {
  const decimals = options?.decimals ?? 2;
  const fixed = Math.abs(value).toFixed(decimals);
  if (value < 0) return `-${fixed}%`;
  if (options?.signed && value > 0) return `+${fixed}%`;
  return `${fixed}%`;
}

export function formatShortDate(isoDate?: string): string {
  if (!isoDate) return 'TBA';
  const parsed = new Date(
    isoDate.length === 10 ? `${isoDate}T00:00:00+05:30` : isoDate,
  );
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}
