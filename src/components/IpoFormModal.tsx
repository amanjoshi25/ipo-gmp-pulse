import { Save } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { ModalDialog } from '@/components/ModalDialog';
import type { IpoCategory, IpoRecord, IpoStatus } from '@/types/ipo';
import {
  calculateIpoMetrics,
  calculateValuationSignal,
  formatInr,
  formatPct,
} from '@/utils/calculations';

interface IpoFormModalProps {
  open: boolean;
  editingIpo: IpoRecord | null;
  onClose: () => void;
  onSave: (ipo: IpoRecord) => Promise<void>;
}

interface FormState {
  name: string;
  category: IpoCategory;
  status: IpoStatus;
  issuePrice: string;
  lotSize: string;
  currentGmp: string;
  bookValue: string;
  postIssuePB: string;
  peerAvgPB: string;
  roe: string;
  gnpa: string;
  qib: string;
  nii: string;
  retail: string;
  total: string;
}

function toOptionalNum(val: string): number | undefined {
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildInitialState(ipo: IpoRecord | null): FormState {
  if (!ipo) {
    return {
      name: '',
      category: 'Mainboard',
      status: 'Upcoming',
      issuePrice: '',
      lotSize: '',
      currentGmp: '0',
      bookValue: '',
      postIssuePB: '',
      peerAvgPB: '',
      roe: '',
      gnpa: '',
      qib: '',
      nii: '',
      retail: '',
      total: '',
    };
  }
  return {
    name: ipo.name,
    category: ipo.category,
    status: ipo.status,
    issuePrice: String(ipo.issuePrice),
    lotSize: String(ipo.lotSize),
    currentGmp: String(ipo.currentGmp),
    bookValue: ipo.valuation.bookValue !== undefined ? String(ipo.valuation.bookValue) : '',
    postIssuePB:
      ipo.valuation.postIssuePB !== undefined ? String(ipo.valuation.postIssuePB) : '',
    peerAvgPB: ipo.valuation.peerAvgPB !== undefined ? String(ipo.valuation.peerAvgPB) : '',
    roe: ipo.valuation.roe !== undefined ? String(ipo.valuation.roe) : '',
    gnpa: ipo.valuation.gnpa !== undefined ? String(ipo.valuation.gnpa) : '',
    qib: ipo.subscription?.qib !== undefined ? String(ipo.subscription.qib) : '',
    nii: ipo.subscription?.nii !== undefined ? String(ipo.subscription.nii) : '',
    retail: ipo.subscription?.retail !== undefined ? String(ipo.subscription.retail) : '',
    total: ipo.subscription?.total !== undefined ? String(ipo.subscription.total) : '',
  };
}

export function IpoFormModal({
  open,
  editingIpo,
  onClose,
  onSave,
}: IpoFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editingIpo));
  const [saving, setSaving] = useState(false);
  const idPrefix = useId();

  const issuePriceNum = Number.parseFloat(form.issuePrice) || 0;
  const lotSizeNum = Math.max(0, Math.round(Number.parseFloat(form.lotSize) || 0));
  const gmpNum = Number.parseFloat(form.currentGmp) || 0;

  const metrics = calculateIpoMetrics(issuePriceNum, lotSizeNum, gmpNum);
  const valSignal = calculateValuationSignal({
    postIssuePB: toOptionalNum(form.postIssuePB),
    peerAvgPB: toOptionalNum(form.peerAvgPB),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || issuePriceNum <= 0 || lotSizeNum <= 0) return;

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const baseSlug = form.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const gmpChanged = editingIpo && editingIpo.currentGmp !== gmpNum;
      const history = editingIpo
        ? gmpChanged
          ? [
              ...editingIpo.gmpHistory,
              { timestamp: now, gmp: gmpNum, source: 'manual' as const },
            ]
          : editingIpo.gmpHistory
        : [{ timestamp: now, gmp: gmpNum, source: 'manual' as const }];

      const qib = toOptionalNum(form.qib);
      const nii = toOptionalNum(form.nii);
      const retail = toOptionalNum(form.retail);
      const total = toOptionalNum(form.total);
      const hasSub =
        qib !== undefined ||
        nii !== undefined ||
        retail !== undefined ||
        total !== undefined;

      const record: IpoRecord = {
        id: editingIpo?.id ?? `${baseSlug || 'ipo'}-${Date.now().toString(36)}`,
        slug: editingIpo?.slug ?? (baseSlug || `ipo-${Date.now().toString(36)}`),
        name: form.name.trim(),
        category: form.category,
        status: form.status,
        issuePrice: issuePriceNum,
        lotSize: lotSizeNum,
        currentGmp: gmpNum,
        valuation: {
          bookValue: toOptionalNum(form.bookValue),
          postIssuePB: toOptionalNum(form.postIssuePB),
          peerAvgPB: toOptionalNum(form.peerAvgPB),
          roe: toOptionalNum(form.roe),
          gnpa: toOptionalNum(form.gnpa),
        },
        subscription: hasSub ? { qib, nii, retail, total } : undefined,
        dates: editingIpo?.dates,
        ipoSize: editingIpo?.ipoSize,
        peRatio: editingIpo?.peRatio,
        registrarName: editingIpo?.registrarName,
        allotmentUrl: editingIpo?.allotmentUrl,
        rhpUrl: editingIpo?.rhpUrl,
        gmpUpdatedLabel: editingIpo?.gmpUpdatedLabel,
        source: editingIpo?.source ?? 'manual',
        lastUpdated: now,
        gmpHistory: history,
        isSample: editingIpo?.isSample,
      };

      await onSave(record);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const setField = (key: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      title={editingIpo ? `Edit IPO — ${editingIpo.name}` : 'Add New IPO'}
      subtitle="Enter issue details, valuation multiples, and subscription figures."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Live Preview Strip */}
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Est. Listing Price
            </div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {formatInr(metrics.estimatedListingPrice, { decimals: 2 })}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Expected Gain
            </div>
            <div
              className={`text-base font-bold tabular-nums ${
                metrics.expectedListingGainPct > 0
                  ? 'text-emerald-700'
                  : metrics.expectedListingGainPct < 0
                    ? 'text-rose-700'
                    : 'text-slate-800'
              }`}
            >
              {formatPct(metrics.expectedListingGainPct, { signed: true })}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Profit / Lot
            </div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {formatInr(metrics.estimatedProfitPerLot, { signed: true })}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Peer Valuation
            </div>
            <div className="text-xs font-semibold text-slate-800">
              {valSignal
                ? `${valSignal.label} (${formatPct(valSignal.diffPct, { signed: true, decimals: 1 })})`
                : 'Add P/B multiples'}
            </div>
          </div>
        </div>

        {/* Core Issue Details */}
        <div>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Issue &amp; GMP Details
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label
                htmlFor={`${idPrefix}-name`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                IPO Name *
              </label>
              <input
                id={`${idPrefix}-name`}
                type="text"
                required
                autoFocus
                placeholder="e.g., Svatantra Microfin"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-category`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Category
              </label>
              <select
                id={`${idPrefix}-category`}
                value={form.category}
                onChange={(e) => setField('category', e.target.value as IpoCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              >
                <option value="Mainboard">Mainboard</option>
                <option value="SME">SME</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-status`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id={`${idPrefix}-status`}
                value={form.status}
                onChange={(e) => setField('status', e.target.value as IpoStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
                <option value="Listed">Listed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-gmp`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Current GMP (₹) *
              </label>
              <input
                id={`${idPrefix}-gmp`}
                type="number"
                step="0.5"
                required
                value={form.currentGmp}
                onChange={(e) => setField('currentGmp', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-price`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Issue Price Upper Band (₹) *
              </label>
              <input
                id={`${idPrefix}-price`}
                type="number"
                min="1"
                step="0.05"
                required
                value={form.issuePrice}
                onChange={(e) => setField('issuePrice', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-lot`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Lot Size (Shares) *
              </label>
              <input
                id={`${idPrefix}-lot`}
                type="number"
                min="1"
                step="1"
                required
                value={form.lotSize}
                onChange={(e) => setField('lotSize', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>

            <div className="flex items-end">
              <div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Min Investment:{' '}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatInr(metrics.minInvestment)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Valuation Fundamentals */}
        <div>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Valuation vs Peers (Optional)
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label
                htmlFor={`${idPrefix}-bv`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Book Value (₹)
              </label>
              <input
                id={`${idPrefix}-bv`}
                type="number"
                step="0.01"
                value={form.bookValue}
                onChange={(e) => setField('bookValue', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-pb`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Post-Issue P/B
              </label>
              <input
                id={`${idPrefix}-pb`}
                type="number"
                step="0.01"
                value={form.postIssuePB}
                onChange={(e) => setField('postIssuePB', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-peer-pb`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Peer Avg P/B
              </label>
              <input
                id={`${idPrefix}-peer-pb`}
                type="number"
                step="0.01"
                value={form.peerAvgPB}
                onChange={(e) => setField('peerAvgPB', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-roe`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                ROE (%)
              </label>
              <input
                id={`${idPrefix}-roe`}
                type="number"
                step="0.01"
                value={form.roe}
                onChange={(e) => setField('roe', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-gnpa`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                GNPA (%)
              </label>
              <input
                id={`${idPrefix}-gnpa`}
                type="number"
                step="0.01"
                value={form.gnpa}
                onChange={(e) => setField('gnpa', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
          </div>
        </div>

        {/* Subscription Multiples */}
        <div>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Subscription Multiples in x (Optional)
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label
                htmlFor={`${idPrefix}-qib`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                QIB (x)
              </label>
              <input
                id={`${idPrefix}-qib`}
                type="number"
                min="0"
                step="0.01"
                value={form.qib}
                onChange={(e) => setField('qib', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-nii`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                NII / HNI (x)
              </label>
              <input
                id={`${idPrefix}-nii`}
                type="number"
                min="0"
                step="0.01"
                value={form.nii}
                onChange={(e) => setField('nii', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-retail`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Retail (x)
              </label>
              <input
                id={`${idPrefix}-retail`}
                type="number"
                min="0"
                step="0.01"
                value={form.retail}
                onChange={(e) => setField('retail', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-total`}
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Total (x)
              </label>
              <input
                id={`${idPrefix}-total`}
                type="number"
                min="0"
                step="0.01"
                value={form.total}
                onChange={(e) => setField('total', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !form.name.trim() || issuePriceNum <= 0 || lotSizeNum <= 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : editingIpo ? 'Update IPO' : 'Add IPO'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
