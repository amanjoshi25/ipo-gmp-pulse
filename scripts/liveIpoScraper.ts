import axios from 'axios';
import * as cheerio from 'cheerio';
import type {
  IpoCategory,
  IpoRecord,
  IpoStatus,
  IpoSubscription,
  LiveSyncResult,
  RecentListingRecord,
} from '../src/types/ipo.ts';

const INVESTORGAIN_LIVE_URL =
  process.env.INVESTORGAIN_LIVE_URL ??
  'https://www.investorgain.com/report/ipo-live/331/all/';
const CHITTORGARH_MAIN_URL =
  'https://www.chittorgarh.com/ipo/ipo_dashboard.asp';
const CHITTORGARH_SME_URL =
  'https://www.chittorgarh.com/ipo/ipo_dashboard.asp?a=sme';

const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-IN,en;q=0.9',
};

const REGISTRAR_PATTERNS: Array<{ test: RegExp; name: string }> = [
  { test: /mpms\.mufg\.com|linkintime\.co\.in/i, name: 'MUFG Intime (Link Intime)' },
  { test: /kfintech\.com/i, name: 'KFin Technologies' },
  { test: /bigshareonline\.com/i, name: 'Bigshare Services' },
  { test: /cameoindia\.com/i, name: 'Cameo Corporate Services' },
  { test: /skylinerta\.com/i, name: 'Skyline Financial Services' },
  { test: /maashitla\.com/i, name: 'Maashitla Securities' },
  { test: /purvashare\.com/i, name: 'Purva Sharegistry' },
  { test: /integratedregistry\.in/i, name: 'Integrated Registry' },
  { test: /beetalfinancial\.com/i, name: 'Beetal Financial' },
  { test: /alankit\.com/i, name: 'Alankit Assignments' },
];

interface RawInvestorGainRow {
  Name?: string;
  '~id'?: number;
  '~ipo_name'?: string;
  '~ipo_status1'?: string;
  '~ipo_category1'?: string;
  'Price (₹)'?: string;
  Lot?: string;
  'IPO Size'?: string;
  Sub?: string;
  '~P/E'?: string;
  '~Srt_Open'?: string;
  '~Srt_Close'?: string;
  '~Srt_BoA_Dt'?: string;
  '~Str_Listing'?: string;
  'Updated-On'?: string;
  '~urlrewrite_folder_name'?: string;
  '~gmp_percent_calc'?: string;
}

interface InternalDetailLink {
  name: string;
  url: string;
}

interface EnrichedDetails {
  exactGmp?: number;
  bookValue?: number;
  postIssuePB?: number;
  roe?: number;
  registrarName?: string;
  allotmentUrl?: string;
  rhpUrl?: string;
  subscription?: IpoSubscription;
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(ipo|ltd|limited|india|private|pvt|invit|reit|bse|nse|sme)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function parseNumber(raw?: string): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[₹,\s%x]/gi, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '--') return undefined;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#8377;/g, '₹')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapStatus(rawCode?: string): IpoStatus {
  const code = (rawCode ?? '').toUpperCase();
  if (code === 'O' || code === 'CT') return 'Open';
  if (code === 'C' || code === 'LT') return 'Closed';
  if (code === 'L' || code === 'LP' || code === 'LN') return 'Listed';
  return 'Upcoming';
}

function mapCategory(rawCategory?: string): IpoCategory {
  return (rawCategory ?? '').toUpperCase().includes('SME') ? 'SME' : 'Mainboard';
}

function getTodayIstDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function parseInvestorGainRows(html: string): RawInvestorGainRow[] {
  const chunks = [
    ...html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g),
  ];
  for (const match of chunks) {
    try {
      const raw = JSON.parse(`"${match[1]}"`) as string;
      const arrMatch = raw.match(/"reportTableData":(\[\{"~orderby1".*?\}\])/);
      if (arrMatch) {
        const parsed = JSON.parse(arrMatch[1]) as unknown;
        if (Array.isArray(parsed)) {
          return parsed as RawInvestorGainRow[];
        }
      }
    } catch {
      // Ignore unrelated Next.js hydration chunks
    }
  }
  return [];
}

function parseDashboardLinks(
  htmlList: string[],
): Map<string, InternalDetailLink> {
  const map = new Map<string, InternalDetailLink>();
  for (const html of htmlList) {
    const $ = cheerio.load(html);
    $('table')
      .first()
      .find('tbody tr')
      .each((_idx, tr) => {
        const anchor = $(tr).find('td').first().find('a');
        const name = anchor.text().trim();
        const href = anchor.attr('href');
        if (name && href) {
          const fullUrl = href.startsWith('http')
            ? href
            : `https://www.chittorgarh.com${href}`;
          map.set(normalizeName(name), { name, url: fullUrl });
        }
      });
  }
  return map;
}

async function fetchSingleEnrichment(
  igPath?: string,
  detailPageUrl?: string,
): Promise<EnrichedDetails> {
  const result: EnrichedDetails = {};
  const tasks: Promise<void>[] = [];

  if (igPath) {
    const gmpUrl = igPath.startsWith('http')
      ? igPath
      : `https://www.investorgain.com${igPath}`;
    tasks.push(
      axios
        .get<string>(gmpUrl, { headers: REQUEST_HEADERS, timeout: 8_000 })
        .then((res) => {
          const $ = cheerio.load(res.data);
          const desc = $('meta[name="description"]').attr('content') ?? '';
          const match = desc.match(
            /Latest GMP Today is\s*₹?\s*([-+]?\d+(?:\.\d+)?)/i,
          );
          if (match) {
            const val = Number.parseFloat(match[1]);
            if (Number.isFinite(val)) {
              result.exactGmp = val;
            }
          }
        })
        .catch(() => {
          // Graceful fallback to percentage-derived GMP
        }),
    );
  }

  if (detailPageUrl) {
    tasks.push(
      axios
        .get<string>(detailPageUrl, { headers: REQUEST_HEADERS, timeout: 8_000 })
        .then((res) => {
          const $ = cheerio.load(res.data);

          // 1. Extract Registrar & Official RHP/DRHP links
          $('a').each((_i, a) => {
            const href = $(a).attr('href')?.trim() ?? '';
            const text = $(a).text().trim();
            if (!href) return;

            if (!result.allotmentUrl) {
              for (const reg of REGISTRAR_PATTERNS) {
                if (reg.test.test(href)) {
                  result.registrarName = reg.name;
                  result.allotmentUrl = href;
                  break;
                }
              }
            }

            if (
              !result.rhpUrl &&
              /(bseindia|nseindia|sebi\.gov\.in)/i.test(href) &&
              /(rhp|drhp|prospectus|offer)/i.test(text + href)
            ) {
              result.rhpUrl = href;
            }
          });

          // 2. Extract KPIs (ROE, NAV, P/B) & Live Subscription Breakup (QIB, NII, Retail, Total)
          $('table').each((_i, tbl) => {
            const tableText = $(tbl).text();

            if (
              tableText.includes('KPI') &&
              (tableText.includes('ROE') ||
                tableText.includes('P/B') ||
                tableText.includes('NAV'))
            ) {
              $(tbl)
                .find('tbody tr')
                .each((_r, tr) => {
                  const cells = $(tr)
                    .find('td,th')
                    .map((_c, cell) => $(cell).text().trim())
                    .get();
                  if (cells.length < 2) return;
                  const label = cells[0].toLowerCase();
                  const firstVal = cells.slice(1).find((v) => v.length > 0);
                  if (!firstVal) return;

                  if (label.includes('roe')) {
                    result.roe = parseNumber(firstVal);
                  } else if (label.includes('nav')) {
                    result.bookValue = parseNumber(firstVal);
                  } else if (label.includes('p/b')) {
                    result.postIssuePB = parseNumber(firstVal);
                  }
                });
            }

            if (
              /Subscription/i.test(tableText) &&
              /QIB/i.test(tableText) &&
              /Shares Offered/i.test(tableText)
            ) {
              const sub: IpoSubscription = {};
              $(tbl)
                .find('tbody tr')
                .each((_r, tr) => {
                  const cells = $(tr)
                    .find('td,th')
                    .map((_c, cell) => $(cell).text().trim())
                    .get();
                  if (cells.length < 2) return;
                  const cat = cells[0].toLowerCase();
                  const mult = parseNumber(cells[1]);
                  if (mult === undefined) return;

                  if (cat.startsWith('qib')) {
                    sub.qib = mult;
                  } else if (cat.startsWith('nii')) {
                    sub.nii = mult;
                  } else if (
                    cat.includes('retail') ||
                    cat.includes('individual')
                  ) {
                    sub.retail = mult;
                  } else if (cat.startsWith('total')) {
                    sub.total = mult;
                  }
                });

              if (
                sub.qib !== undefined ||
                sub.nii !== undefined ||
                sub.retail !== undefined ||
                sub.total !== undefined
              ) {
                result.subscription = sub;
              }
            }
          });
        })
        .catch(() => {
          // Graceful fallback without detail enrichment
        }),
    );
  }

  await Promise.all(tasks);
  return result;
}

async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }
  return results;
}

/**
 * Fetches live Upcoming, Open, and Closed IPOs + GMP + Registrar allotment links,
 * enriches KPI & subscription fundamentals, preserves manual records, and purges Listed IPOs.
 */
export async function syncLiveIposFromSources(
  existingRecords: IpoRecord[] = [],
): Promise<LiveSyncResult> {
  const now = new Date().toISOString();
  const todayIst = getTodayIstDate();

  const [igRes, cgMainRes, cgSmeRes] = await Promise.all([
    axios.get<string>(INVESTORGAIN_LIVE_URL, {
      headers: REQUEST_HEADERS,
      timeout: 15_000,
    }),
    axios
      .get<string>(CHITTORGARH_MAIN_URL, {
        headers: REQUEST_HEADERS,
        timeout: 12_000,
      })
      .catch(() => ({ data: '' })),
    axios
      .get<string>(CHITTORGARH_SME_URL, {
        headers: REQUEST_HEADERS,
        timeout: 12_000,
      })
      .catch(() => ({ data: '' })),
  ]);

  const rawRows = parseInvestorGainRows(igRes.data);
  if (rawRows.length === 0) {
    throw new Error(
      'Unable to parse live IPO feed. Existing records preserved.',
    );
  }

  const detailLinks = parseDashboardLinks([cgMainRes.data, cgSmeRes.data]);
  const existingById = new Map<string, IpoRecord>();
  const existingByNorm = new Map<string, IpoRecord>();
  for (const rec of existingRecords) {
    existingById.set(rec.id, rec);
    existingByNorm.set(normalizeName(rec.name), rec);
  }

  const activeRows: RawInvestorGainRow[] = [];
  const listedNames = new Set<string>();
  const listedIds = new Set<string>();
  const recentListings: RecentListingRecord[] = [];

  for (const row of rawRows) {
    const name = (row['~ipo_name'] ?? '').trim();
    if (!name) continue;
    const status = mapStatus(row['~ipo_status1']);
    const slug = slugify(name);
    const id = `live-${slug}`;
    if (status === 'Listed') {
      listedNames.add(normalizeName(name));
      listedIds.add(id);

      const issuePrice = parseNumber(row['Price (₹)']) ?? 0;
      const gmpPct = parseNumber(row['~gmp_percent_calc']) ?? 0;
      const listMatch = (row.Name ?? '').match(
        /L@([0-9.,]+)\s*\(([-+]?[0-9.]+)%\)/i,
      );
      if (issuePrice > 0 && listMatch) {
        const actualListingPrice = Number.parseFloat(
          listMatch[1].replace(/,/g, ''),
        );
        const actualGainPct = Number.parseFloat(listMatch[2]);
        if (
          Number.isFinite(actualListingPrice) &&
          Number.isFinite(actualGainPct)
        ) {
          recentListings.push({
            id,
            name,
            category: mapCategory(row['~ipo_category1']),
            issuePrice,
            listingDate: row['~Str_Listing'] || undefined,
            expectedGmp: Math.round(((issuePrice * gmpPct) / 100) * 2) / 2,
            expectedGainPct: gmpPct,
            actualListingPrice,
            actualGainPct,
            subscriptionTotal: parseNumber(row.Sub),
          });
        }
      }
    } else {
      activeRows.push(row);
    }
  }

  recentListings.sort((a, b) =>
    (b.listingDate ?? '').localeCompare(a.listingDate ?? ''),
  );
  const topRecentListings = recentListings.slice(0, 10);

  const enrichments = await runInBatches(activeRows, 6, async (row) => {
    const name = (row['~ipo_name'] ?? '').trim();
    const match = detailLinks.get(normalizeName(name));
    return fetchSingleEnrichment(row['~urlrewrite_folder_name'], match?.url);
  });

  const syncedRecords: IpoRecord[] = [];
  const activeIds = new Set<string>();
  const removedListedNames: string[] = [];

  for (let i = 0; i < activeRows.length; i++) {
    const row = activeRows[i];
    const details = enrichments[i];
    const name = (row['~ipo_name'] ?? '').trim();
    const slug = slugify(name);
    const id = `live-${slug}`;
    activeIds.add(id);

    const status = mapStatus(row['~ipo_status1']);
    const category = mapCategory(row['~ipo_category1']);
    const issuePrice = parseNumber(row['Price (₹)']) ?? 0;
    const lotSize = Math.max(0, Math.round(parseNumber(row.Lot) ?? 0));
    const gmpPct = parseNumber(row['~gmp_percent_calc']) ?? 0;
    const derivedGmp =
      issuePrice > 0
        ? Math.round(((issuePrice * gmpPct) / 100) * 2) / 2
        : 0;
    const currentGmp = details.exactGmp ?? derivedGmp;
    const totalSub = details.subscription?.total ?? parseNumber(row.Sub);
    const peRatio = parseNumber(row['~P/E']);
    const ipoSize = row['IPO Size']
      ? decodeHtmlEntities(row['IPO Size'])
      : undefined;
    const gmpUpdatedLabel = row['Updated-On']
      ? decodeHtmlEntities(row['Updated-On'])
      : undefined;

    const existing =
      existingById.get(id) ?? existingByNorm.get(normalizeName(name));

    const prevHistory = existing?.gmpHistory ?? [];
    const lastSnap = prevHistory[prevHistory.length - 1];
    const threeHoursMs = 3 * 60 * 60 * 1000;
    const shouldAppendSnapshot =
      !lastSnap ||
      lastSnap.gmp !== currentGmp ||
      Date.now() - new Date(lastSnap.timestamp).getTime() >= threeHoursMs;

    const gmpHistory = shouldAppendSnapshot
      ? [
          ...prevHistory,
          { timestamp: now, gmp: currentGmp, source: 'scraper' as const },
        ]
      : prevHistory;

    const mergedSubscription: IpoSubscription | undefined =
      details.subscription || totalSub !== undefined
        ? {
            qib: details.subscription?.qib ?? existing?.subscription?.qib,
            nii: details.subscription?.nii ?? existing?.subscription?.nii,
            retail:
              details.subscription?.retail ?? existing?.subscription?.retail,
            total: totalSub ?? existing?.subscription?.total,
          }
        : existing?.subscription;

    syncedRecords.push({
      id,
      slug,
      name,
      category,
      status,
      issuePrice,
      lotSize,
      currentGmp,
      valuation: {
        bookValue: details.bookValue ?? existing?.valuation.bookValue,
        postIssuePB: details.postIssuePB ?? existing?.valuation.postIssuePB,
        peerAvgPB: existing?.valuation.peerAvgPB,
        roe: details.roe ?? existing?.valuation.roe,
        gnpa: existing?.valuation.gnpa,
      },
      subscription: mergedSubscription,
      dates: {
        openDate: row['~Srt_Open'] || existing?.dates?.openDate,
        closeDate: row['~Srt_Close'] || existing?.dates?.closeDate,
        allotmentDate: row['~Srt_BoA_Dt'] || existing?.dates?.allotmentDate,
        listingDate: row['~Str_Listing'] || existing?.dates?.listingDate,
      },
      ipoSize: ipoSize && ipoSize !== '-' ? ipoSize : existing?.ipoSize,
      peRatio: peRatio ?? existing?.peRatio,
      registrarName: details.registrarName ?? existing?.registrarName,
      allotmentUrl: details.allotmentUrl ?? existing?.allotmentUrl,
      rhpUrl: details.rhpUrl ?? existing?.rhpUrl,
      gmpUpdatedLabel,
      source: 'scraper',
      lastUpdated: now,
      gmpHistory,
    });
  }

  const preservedManual: IpoRecord[] = [];
  for (const rec of existingRecords) {
    if (rec.isSample) continue;

    if (rec.source === 'manual') {
      if (!activeIds.has(rec.id)) {
        preservedManual.push(rec);
      }
      continue;
    }

    const norm = normalizeName(rec.name);
    const isListedNow =
      rec.status === 'Listed' ||
      listedIds.has(rec.id) ||
      listedNames.has(norm) ||
      !activeIds.has(rec.id) ||
      (rec.dates?.listingDate !== undefined &&
        rec.dates.listingDate < todayIst &&
        rec.status === 'Closed' &&
        !activeIds.has(rec.id));

    if (isListedNow) {
      removedListedNames.push(rec.name);
    }
  }

  for (const row of rawRows) {
    const name = (row['~ipo_name'] ?? '').trim();
    if (name && mapStatus(row['~ipo_status1']) === 'Listed') {
      if (!removedListedNames.includes(name)) {
        removedListedNames.push(name);
      }
    }
  }

  return {
    syncedAt: now,
    activeCount: syncedRecords.length,
    removedListedNames,
    records: [...syncedRecords, ...preservedManual],
    recentListings: topRecentListings,
  };
}
