import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useIpoStore } from '@/context/ipoStore';

function formatIstTime(iso: string | null): string {
  if (!iso) return 'Pending';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Pending';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const NAV_ITEMS = [
  { to: '/', label: 'Live IPOs', icon: LayoutGrid, end: true },
  { to: '/allotment', label: 'Allotment', icon: CheckCircle2, end: false },
  { to: '/calculator', label: 'Calculator', icon: Calculator, end: false },
  { to: '/guides', label: 'IPO Guides', icon: BookOpen, end: false },
];

export function Layout() {
  const {
    syncing,
    lastSyncAt,
    nextSlotLabel,
    notice,
    dismissNotice,
    syncNow,
    openAddModal,
  } = useIpoStore();

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <div className="text-base font-bold tracking-tight text-slate-900">
                  IPO GMP Pulse
                </div>
                <div className="hidden items-center gap-1 text-[11px] text-slate-500 sm:flex">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>Updated {formatIstTime(lastSyncAt)} IST</span>
                  <span>·</span>
                  <span>Next: {nextSlotLabel}</span>
                </div>
              </div>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncNow()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
              />
              {syncing ? 'Syncing...' : 'Refresh Live'}
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Custom IPO</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Mobile Sub-Nav */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* Compact Investor Disclaimer */}
        <div
          role="note"
          aria-label="Disclaimer"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs leading-relaxed text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong className="font-semibold">Disclaimer:</strong> Grey Market
            Premium (GMP) is an unofficial, unregulated indicator and is not
            endorsed by SEBI or stock exchanges. Data is aggregated for
            educational purposes only with no guarantee of accuracy or listing
            gains. Verify official RHP/DRHP filings before investing.{' '}
            <Link to="/disclaimer" className="font-semibold underline">
              Read full disclaimer
            </Link>
            .
          </p>
        </div>

        {notice ? (
          <div
            role="status"
            className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={dismissNotice}
              className="ml-4 font-semibold underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="max-w-md space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              IPO GMP Pulse
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Track active Mainboard &amp; SME IPOs with live dates, expected
              listing gains, valuation ratios, subscription multiples, and
              official registrar allotment portals. Educational &amp;
              informational tool only — not SEBI-registered investment advice.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs">
            <div className="space-y-2">
              <div className="font-semibold uppercase tracking-wider text-slate-900">
                Tools
              </div>
              <ul className="space-y-1.5 text-slate-600">
                <li>
                  <Link to="/" className="hover:text-indigo-600">
                    Live IPO Board
                  </Link>
                </li>
                <li>
                  <Link to="/allotment" className="hover:text-indigo-600">
                    Allotment Status Hub
                  </Link>
                </li>
                <li>
                  <Link to="/calculator" className="hover:text-indigo-600">
                    GMP &amp; Lot Calculator
                  </Link>
                </li>
                <li>
                  <Link to="/guides" className="hover:text-indigo-600">
                    IPO Investor Guides
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-semibold uppercase tracking-wider text-slate-900">
                Information
              </div>
              <ul className="space-y-1.5 text-slate-600">
                <li>
                  <Link to="/about" className="hover:text-indigo-600">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/disclaimer" className="hover:text-indigo-600">
                    Disclaimer
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-indigo-600">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
