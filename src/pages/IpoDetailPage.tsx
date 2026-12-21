import { ArrowLeft, CheckCircle2, Clock, FileText, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IpoDetailPanel } from '@/components/IpoDetailPanel';
import { useIpoStore } from '@/context/ipoStore';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import {
  calculateIpoMetrics,
  formatInr,
  formatPct,
  formatShortDate,
  getUrgencyBadge,
} from '@/utils/calculations';

export function IpoDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    ipos,
    loading,
    openSnapshotModal,
    openEditModal,
    deleteIpo,
  } = useIpoStore();

  const ipo = ipos.find((item) => item.slug === slug || item.id === slug) ?? null;

  useDocumentMeta({
    title: ipo
      ? `${ipo.name} IPO GMP Today, Dates, Allotment & Review — IPO GMP Pulse`
      : 'IPO Details — IPO GMP Pulse',
    description: ipo
      ? `${ipo.name} (${ipo.category}) live GMP is ${formatInr(ipo.currentGmp, {
          signed: true,
        })}. Check open/close dates (${formatShortDate(ipo.dates?.openDate)} – ${formatShortDate(
          ipo.dates?.closeDate,
        )}), listing date, subscription, valuation & allotment link.`
      : 'View IPO GMP, issue dates, valuation multiples, and allotment status.',
  });

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Loading IPO details...
      </div>
    );
  }

  if (!ipo) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <h1 className="text-lg font-bold text-slate-900">IPO Not Found</h1>
        <p className="mt-1 text-xs text-slate-500">
          This IPO may have already been listed and auto-removed, or the link is outdated.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Active IPOs
        </Link>
      </div>
    );
  }

  const metrics = calculateIpoMetrics(
    ipo.issuePrice,
    ipo.lotSize,
    ipo.currentGmp,
  );
  const urgency = getUrgencyBadge(ipo);
  const timelineSteps = [
    { label: 'IPO Open', date: ipo.dates?.openDate, done: ipo.status !== 'Upcoming' },
    { label: 'IPO Close', date: ipo.dates?.closeDate, done: ipo.status === 'Closed' || ipo.status === 'Listed' },
    { label: 'Basis of Allotment', date: ipo.dates?.allotmentDate, done: ipo.status === 'Listed' },
    { label: 'Tentative Listing', date: ipo.dates?.listingDate, done: ipo.status === 'Listed' },
  ];

  const handleDelete = async () => {
    await deleteIpo(ipo);
    navigate('/');
  };

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Active IPOs
        </Link>

        <div className="flex items-center gap-2">
          {urgency === 'closing_today' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
              <Clock className="h-3.5 w-3.5" />
              Closing Today · UPI Cut-off 5:00 PM
            </span>
          ) : urgency === 'allotment_today' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              Allotment Expected Today
            </span>
          ) : urgency === 'listing_today' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              Listing Today
            </span>
          ) : null}

          {ipo.source === 'manual' ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Custom IPO
            </button>
          ) : null}
        </div>
      </div>

      {/* Visual Timeline Progress */}
      <section
        aria-label="IPO schedule timeline"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {timelineSteps.map((step, idx) => (
            <div
              key={step.label}
              className={`rounded-xl border p-3 ${
                step.done
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span>
                  Step {idx + 1} · {step.label}
                </span>
                {step.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : null}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {formatShortDate(step.date)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Deep-Dive Panel */}
      <IpoDetailPanel
        key={`${ipo.id}-${ipo.currentGmp}`}
        ipo={ipo}
        onLogSnapshot={openSnapshotModal}
        onEdit={openEditModal}
      />

      {/* SEO & Beginner Investor FAQ Block */}
      <section
        aria-labelledby="ipo-faq-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="mb-3 flex items-center gap-2">
          <FileText className="h-4 w-4 text-indigo-600" />
          <h2 id="ipo-faq-heading" className="text-base font-bold text-slate-900">
            {ipo.name} IPO — Quick Investor FAQs
          </h2>
        </div>

        <dl className="grid gap-4 text-xs leading-relaxed sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="font-semibold text-slate-900">
              What is the current GMP and expected listing price of {ipo.name}?
            </dt>
            <dd className="mt-1 text-slate-600">
              The latest tracked GMP is{' '}
              <strong>{formatInr(ipo.currentGmp, { signed: true })}</strong>.
              {ipo.issuePrice > 0
                ? ` At an issue price of ${formatInr(
                    ipo.issuePrice,
                  )}, the estimated listing price is ${formatInr(
                    metrics.estimatedListingPrice,
                    { decimals: 2 },
                  )} (${formatPct(metrics.expectedListingGainPct, {
                    signed: true,
                  })}).`
                : ' Issue price band is currently TBA.'}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="font-semibold text-slate-900">
              When are the {ipo.name} IPO allotment and listing dates?
            </dt>
            <dd className="mt-1 text-slate-600">
              Bidding window is{' '}
              <strong>
                {formatShortDate(ipo.dates?.openDate)} –{' '}
                {formatShortDate(ipo.dates?.closeDate)}
              </strong>
              . Basis of allotment is expected on{' '}
              <strong>{formatShortDate(ipo.dates?.allotmentDate)}</strong>, and
              tentative listing is on{' '}
              <strong>{formatShortDate(ipo.dates?.listingDate)}</strong>.
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="font-semibold text-slate-900">
              What is the minimum lot size and investment required?
            </dt>
            <dd className="mt-1 text-slate-600">
              {ipo.lotSize > 0 && ipo.issuePrice > 0
                ? `1 retail lot consists of ${ipo.lotSize} shares, requiring a minimum application of ${formatInr(
                    metrics.minInvestment,
                  )}.`
                : 'Lot size or upper price band details are pending announcement.'}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="font-semibold text-slate-900">
              How do I check {ipo.name} IPO allotment status?
            </dt>
            <dd className="mt-1 text-slate-600">
              {ipo.registrarName
                ? `The official registrar is ${ipo.registrarName}. You can check allotment using your PAN or Application Number directly on their portal once allotment is finalized.`
                : 'Check allotment status on the official registrar portal or NSE/BSE website using your PAN once finalized.'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
