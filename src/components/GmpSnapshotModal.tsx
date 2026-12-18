import { Camera } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { ModalDialog } from '@/components/ModalDialog';
import type { IpoRecord } from '@/types/ipo';
import { calculateIpoMetrics, formatInr, formatPct } from '@/utils/calculations';

interface GmpSnapshotModalProps {
  ipo: IpoRecord | null;
  onClose: () => void;
  onSubmit: (ipoId: string, newGmp: number) => Promise<void>;
}

function SnapshotForm({
  ipo,
  onClose,
  onSubmit,
}: {
  ipo: IpoRecord;
  onClose: () => void;
  onSubmit: (ipoId: string, newGmp: number) => Promise<void>;
}) {
  const [gmpValue, setGmpValue] = useState(() => String(ipo.currentGmp));
  const [saving, setSaving] = useState(false);
  const inputId = useId();

  const parsedGmp = Number.parseFloat(gmpValue);
  const validGmp = Number.isFinite(parsedGmp) ? parsedGmp : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsedGmp)) return;
    setSaving(true);
    try {
      await onSubmit(ipo.id, parsedGmp);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const preview = calculateIpoMetrics(ipo.issuePrice, ipo.lotSize, validGmp);
  const delta = validGmp - ipo.currentGmp;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <div className="flex items-center justify-between">
          <span>Previous GMP</span>
          <span className="font-semibold text-slate-900 tabular-nums">
            {formatInr(ipo.currentGmp, { signed: true })}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span>Issue Price × Lot Size</span>
          <span className="font-medium text-slate-800 tabular-nums">
            {formatInr(ipo.issuePrice)} × {ipo.lotSize} shares
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          New GMP Value (₹ per share)
        </label>
        <input
          id={inputId}
          type="number"
          step="0.5"
          required
          autoFocus
          value={gmpValue}
          onChange={(e) => setGmpValue(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
        />
        <p className="mt-1 text-xs text-slate-500">
          Supports negative, zero, or positive values.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-center">
        <div>
          <div className="text-[11px] font-medium text-slate-500">Change</div>
          <div className="text-sm font-bold text-slate-900 tabular-nums">
            {formatInr(delta, { signed: true })}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500">Gain %</div>
          <div className="text-sm font-bold text-indigo-700 tabular-nums">
            {formatPct(preview.expectedListingGainPct, { signed: true })}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500">Profit/Lot</div>
          <div className="text-sm font-bold text-slate-900 tabular-nums">
            {formatInr(preview.estimatedProfitPerLot, { signed: true })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || !Number.isFinite(parsedGmp)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Camera className="h-4 w-4" />
          {saving ? 'Logging...' : 'Save Snapshot'}
        </button>
      </div>
    </form>
  );
}

export function GmpSnapshotModal({
  ipo,
  onClose,
  onSubmit,
}: GmpSnapshotModalProps) {
  return (
    <ModalDialog
      open={ipo !== null}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title="Log New GMP Snapshot"
      subtitle={
        ipo
          ? `Append a timestamped manual GMP reading for ${ipo.name}`
          : undefined
      }
    >
      {ipo ? (
        <SnapshotForm
          key={`${ipo.id}-${ipo.currentGmp}-${ipo.lastUpdated}`}
          ipo={ipo}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </ModalDialog>
  );
}
