import { CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIpoStore } from '@/context/ipoStore';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { formatInr, formatShortDate, getTodayIstDateString } from '@/utils/calculations';

const MAJOR_REGISTRARS = [
  {
    name: 'MUFG Intime (formerly Link Intime)',
    url: 'https://in.mpms.mufg.com/Initial_Offer/public-issues.html',
    note: 'Handles majority of Mainboard & SME IPOs in India.',
  },
  {
    name: 'KFin Technologies (KFintech)',
    url: 'https://ipostatus.kfintech.com/',
    note: 'Check via Application No., Demat Account, or PAN.',
  },
  {
    name: 'Bigshare Services',
    url: 'https://ipo.bigshareonline.com/IPO_Status.html',
    note: 'Popular registrar for SME & Mainboard public issues.',
  },
  {
    name: 'Skyline Financial Services',
    url: 'https://www.skylinerta.com/ipo.php',
    note: 'Direct PAN / DP-Client ID allotment lookup.',
  },
  {
    name: 'Cameo Corporate Services',
    url: 'https://ipo.cameoindia.com/',
    note: 'South India & national SME/Mainboard issues.',
  },
  {
    name: 'Maashitla Securities',
    url: 'https://maashitla.com/allotment-status/public-issues',
    note: 'SME IPO public issue allotment portal.',
  },
];

export function AllotmentPage() {
  useDocumentMeta({
    title: 'IPO Allotment Status Hub — Official Registrar Links | IPO GMP Pulse',
    description:
      'Check live IPO allotment status on official registrar portals (MUFG Intime, KFintech, Bigshare, Skyline, Cameo, Maashitla) with allotment and listing dates.',
  });

  const { ipos } = useIpoStore();

  const awaitingAllotment = ipos.filter((i) => i.status === 'Closed');
  const openSoon = ipos.filter((i) => i.status === 'Open');
  const todayIst = getTodayIstDateString();

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              IPO Allotment Status Hub
            </h1>
            <p className="text-xs text-slate-500">
              Direct official registrar links for closed IPOs awaiting allotment &amp; listing.
            </p>
          </div>
        </div>
      </header>

      {/* Closed / Allotment-stage IPOs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Awaiting Allotment / Listing ({awaitingAllotment.length})
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Allotment results typically go live late evening on the Allotment Date.
        </p>

        {awaitingAllotment.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            No closed IPOs are currently awaiting allotment.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {awaitingAllotment.map((ipo) => (
              <div
                key={ipo.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/ipo/${ipo.slug ?? ipo.id}`}
                      className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {ipo.name}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      {ipo.dates?.allotmentDate === todayIst ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Allotment Today
                        </span>
                      ) : null}
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {ipo.category}
                      </span>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-500">Allotment Date</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatShortDate(ipo.dates?.allotmentDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Listing Date</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatShortDate(ipo.dates?.listingDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Total Sub</dt>
                      <dd className="font-semibold text-indigo-700 tabular-nums">
                        {ipo.subscription?.total !== undefined
                          ? `${ipo.subscription.total.toFixed(2)}x`
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Latest GMP</dt>
                      <dd className="font-semibold text-emerald-700 tabular-nums">
                        {formatInr(ipo.currentGmp, { signed: true })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-3">
                  {ipo.allotmentUrl ? (
                    <a
                      href={ipo.allotmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Check on {ipo.registrarName ?? 'Registrar'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="flex-1 text-center text-xs text-slate-400">
                      Registrar link pending
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Currently Open IPOs upcoming allotment */}
      {openSoon.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Currently Open Issues ({openSoon.length})
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {openSoon.map((ipo) => (
              <Link
                key={ipo.id}
                to={`/ipo/${ipo.slug ?? ipo.id}`}
                className="rounded-xl border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div className="text-sm font-semibold text-slate-900">
                  {ipo.name}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Closes: {formatShortDate(ipo.dates?.closeDate)} · Allot:{' '}
                  {formatShortDate(ipo.dates?.allotmentDate)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Official Registrars Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Official IPO Registrars Directory
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Keep your 10-digit PAN, Application Number, or DP/Client ID ready before checking.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAJOR_REGISTRARS.map((reg) => (
            <a
              key={reg.name}
              href={reg.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>{reg.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                </div>
                <p className="mt-1 text-xs text-slate-500">{reg.note}</p>
              </div>
              <span className="mt-3 text-[11px] font-semibold text-indigo-600">
                Open Official Portal →
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
