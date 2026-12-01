import React, { useState } from 'react';
import { CalendarOff, Check, Clock, Plus, Trash2, Wallet, X } from 'lucide-react';
import type { RequestStatus, RequestType, StaffRequest } from '../types/salon';
import { formatReadableDate, getTodayISO } from '../utils/time';

interface RequestsViewProps {
  requests: StaffRequest[];
  isAdmin: boolean;
  staffViewerName: string | null;
  currencySymbol: string;
  onAddRequest: (
    input: Omit<StaffRequest, 'id' | 'status' | 'createdAt'>
  ) => Promise<boolean>;
  onUpdateStatus: (id: string, status: RequestStatus) => void;
  onDeleteRequest: (id: string) => void;
}

const STATUS_STYLE: Record<RequestStatus, string> = {
  pending: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  approved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  rejected: 'border-red-500/30 bg-red-500/15 text-red-300',
};

export const RequestsView: React.FC<RequestsViewProps> = ({
  requests,
  isAdmin,
  staffViewerName,
  currencySymbol,
  onAddRequest,
  onUpdateStatus,
  onDeleteRequest,
}) => {
  const [showForm, setShowForm] = useState(!isAdmin);
  const [staffName, setStaffName] = useState(staffViewerName ?? '');
  const [type, setType] = useState<RequestType>('day_off');
  const [requestDate, setRequestDate] = useState(getTodayISO);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleRequests = isAdmin
    ? requests
    : staffViewerName
      ? requests.filter(
          (r) => r.staffName.trim().toLowerCase() === staffViewerName.trim().toLowerCase()
        )
      : requests;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = (staffViewerName || staffName).trim();
    if (!cleanName) return;

    setSubmitting(true);
    const ok = await onAddRequest({
      staffName: cleanName,
      type,
      requestDate,
      amount: type === 'advance' && amount ? Number(amount) : undefined,
      reason: reason.trim(),
    });
    setSubmitting(false);
    if (ok) {
      setAmount('');
      setReason('');
      if (isAdmin) setShowForm(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-4">
        <div>
          <h2 className="text-base font-semibold text-white">Day Off & Advance Requests</h2>
          <p className="text-xs text-zinc-400">
            {isAdmin
              ? 'Approve or reject staff leave and salary advance requests.'
              : 'Request a day off or salary advance from Admin.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          New Request
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-zinc-800 bg-[#111114] p-4"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('day_off')}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                type === 'day_off'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-[#18181B] text-zinc-400'
              }`}
            >
              <CalendarOff className="h-4 w-4" />
              Day Off
            </button>
            <button
              type="button"
              onClick={() => setType('advance')}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                type === 'advance'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-[#18181B] text-zinc-400'
              }`}
            >
              <Wallet className="h-4 w-4" />
              Salary Advance
            </button>
          </div>

          {!staffViewerName && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-400">
                Staff Name *
              </label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Enter staff name"
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-zinc-400">
                {type === 'day_off' ? 'Day Off Date *' : 'Needed Date *'}
              </label>
              <input
                type="date"
                required
                value={requestDate}
                onChange={(e) => setRequestDate(e.target.value)}
                className="tabular-nums block w-full min-w-0 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {type === 'advance' && (
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-400">
                  Amount ({currencySymbol.trim()}) *
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  step={100}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  className="tabular-nums block w-full min-w-0 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-400">
              Reason / Note (optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Family function / urgent personal"
              className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Submit Request'}
            </button>
          </div>
        </form>
      )}

      {/* Request List */}
      <div className="space-y-2.5">
        {visibleRequests.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] px-6 py-12 text-center text-sm text-zinc-400">
            No requests yet.
          </div>
        ) : (
          visibleRequests.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-zinc-800 bg-[#111114] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{req.staffName}</span>
                    <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-300">
                      {req.type === 'day_off' ? 'Day Off' : 'Advance'}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{formatReadableDate(req.requestDate)}</span>
                    {req.type === 'advance' && req.amount !== undefined && (
                      <span className="tabular-nums font-semibold text-emerald-400">
                        · {currencySymbol}
                        {req.amount.toLocaleString()}
                      </span>
                    )}
                  </p>
                  {req.reason && (
                    <p className="mt-1 text-xs text-zinc-300">{req.reason}</p>
                  )}
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLE[req.status]}`}
                >
                  {req.status}
                </span>
              </div>

              {isAdmin && (
                <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5">
                  <div className="flex gap-2">
                    {req.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(req.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}
                    {req.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(req.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest(req.id)}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                    title="Delete request"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
