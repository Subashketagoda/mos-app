import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Minus,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { StockItem } from '../types/salon';

interface StockViewProps {
  stock: StockItem[];
  isAdmin: boolean;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  onAddStock: (input: Omit<StockItem, 'id' | 'updatedAt'>) => Promise<boolean>;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onUpdateMinLevel: (id: string, minLevel: number) => void;
  onNotifyLowStock: (id: string) => void;
  onDeleteStock: (id: string) => void;
}

const CATEGORIES = ['Hair Color', 'Shampoo & Care', 'Styling', 'Skin & Nails', 'Consumables'];

export const StockView: React.FC<StockViewProps> = ({
  stock,
  isAdmin,
  alertsEnabled,
  onToggleAlerts,
  onAddStock,
  onUpdateQuantity,
  onUpdateMinLevel,
  onNotifyLowStock,
  onDeleteStock,
}) => {
  const [query, setQuery] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editingLimitId, setEditingLimitId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [quantity, setQuantity] = useState(() => (isAdmin ? 5 : 0));
  const [unit, setUnit] = useState('pcs');
  const [minLevel, setMinLevel] = useState(2);

  const lowItems = useMemo(
    () => stock.filter((item) => item.quantity <= item.minLevel),
    [stock]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stock.filter((item) => {
      if (lowOnly && item.quantity > item.minLevel) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [stock, query, lowOnly]);

  const lowCount = lowItems.length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const safeQty = Math.max(0, Number(quantity) || 0);
    const existing = stock.find(
      (item) => item.name.trim().toLowerCase() === cleanName.toLowerCase()
    );

    if (existing && !isAdmin) {
      onUpdateQuantity(existing.id, Math.min(existing.quantity, safeQty));
      onNotifyLowStock(existing.id);
      setName('');
      setQuantity(0);
      setShowAdd(false);
      return;
    }

    const safeMin = isAdmin
      ? Math.max(0, Number(minLevel) || 0)
      : Math.max(2, safeQty);

    const ok = await onAddStock({
      name: cleanName,
      category,
      quantity: safeQty,
      unit: unit.trim() || 'pcs',
      minLevel: safeMin,
    });
    if (ok) {
      setName('');
      setQuantity(isAdmin ? 5 : 0);
      setShowAdd(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#111114] p-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-white">Salon Stock</h2>
            {lowCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                {lowCount} Low
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400">
            {isAdmin
              ? 'View low items reported by staff, restock, or add new items.'
              : 'Tap - / + to update count, or add any low/finished item for Admin.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAlerts}
            title="Toggle automatic low-stock alerts for Staff & Admin"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              alertsEnabled
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'border-zinc-700 bg-[#18181B] text-zinc-400 hover:text-white'
            }`}
          >
            {alertsEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
            <span>{alertsEnabled ? 'Alerts On' : 'Alerts Off'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setQuantity(isAdmin ? 5 : 0);
              setShowAdd((v) => !v);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white ${
              isAdmin
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-amber-600 hover:bg-amber-500'
            }`}
          >
            <Plus className="h-4 w-4" />
            {isAdmin ? 'Add Item' : 'Add Low Item'}
          </button>
        </div>
      </div>

      {/* Add Stock / Report Low Item Form (Staff & Admin) */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-[#111114] p-4"
        >
          <p className="text-xs font-semibold text-zinc-300">
            {isAdmin
              ? 'Add Stock Item'
              : 'Report Low / Out-of-Stock Item (Admin will be notified)'}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Item name * (e.g. L'Oreal 6N Tube)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className={`grid gap-2.5 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                {isAdmin ? 'Qty' : 'Left Qty (0 = Out)'}
              </label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="tabular-nums w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pcs / ml"
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            {isAdmin && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                  Low Alert
                </label>
                <input
                  type="number"
                  min={0}
                  value={minLevel}
                  onChange={(e) => setMinLevel(Number(e.target.value))}
                  className="tabular-nums w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                isAdmin
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-amber-600 hover:bg-amber-500'
              }`}
            >
              {isAdmin ? 'Save Item' : 'Send to Admin'}
            </button>
          </div>
        </form>
      )}

      {/* Low / Short Items Highlight Panel (visible to Admin & Staff) */}
      {lowItems.length > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-amber-200">
                {isAdmin
                  ? `Low / Needed Stock (${lowItems.length})`
                  : `Low Stock Reported (${lowItems.length})`}
              </h3>
            </div>
            <span className="text-[11px] text-amber-300/80">
              {isAdmin ? 'Needs restocking' : 'Visible to Admin'}
            </span>
          </div>
          <div className="divide-y divide-amber-500/20 rounded-xl border border-amber-500/25 bg-[#111114]/90">
            {lowItems.map((item) => (
              <div
                key={`low-${item.id}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{item.name}</p>
                  <p className="text-[11px] text-zinc-400">
                    {item.category} ·{' '}
                    <span className={item.quantity === 0 ? 'font-semibold text-red-300' : 'text-amber-300'}>
                      {item.quantity === 0
                        ? 'Out of stock'
                        : `${item.quantity} ${item.unit} left`}
                    </span>
                  </p>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, item.minLevel + 3)}
                    className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                    title="Mark restocked"
                  >
                    + Restock
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNotifyLowStock(item.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25"
                  >
                    <BellRing className="h-3 w-3" />
                    <span>Ping Admin</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stock item..."
            className="w-full rounded-xl border border-zinc-800 bg-[#111114] py-2 pr-3 pl-9 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setLowOnly((v) => !v)}
          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
            lowOnly
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-zinc-800 bg-[#111114] text-zinc-400 hover:text-white'
          }`}
        >
          Low Stock Only{lowCount > 0 ? ` (${lowCount})` : ''}
        </button>
      </div>

      {/* Stock List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-zinc-800 bg-[#111114] px-6 py-12 text-center">
            <Package className="h-8 w-8 text-zinc-600" />
            <p className="mt-2 text-sm font-semibold text-zinc-200">No stock items</p>
            <p className="mt-1 text-xs text-zinc-400">
              {isAdmin
                ? 'Tap + Add Item above to start tracking salon stock.'
                : 'Tap + Add Low Item above to report low or finished items to Admin.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isLow = item.quantity <= item.minLevel;
            const isOut = item.quantity === 0;
            const isEditingLimit = editingLimitId === item.id;
            return (
              <div
                key={item.id}
                className={`space-y-2.5 rounded-2xl border bg-[#111114] p-4 ${
                  isLow ? 'border-amber-500/40' : 'border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                      {isLow && (
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            isOut
                              ? 'bg-red-500/15 text-red-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {isOut ? 'Out of stock' : 'Low'}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span>{item.category}</span>
                      <span>·</span>
                      <span>
                        Alert ≤ {item.minLevel} {item.unit}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingLimitId((cur) => (cur === item.id ? null : item.id))
                          }
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white"
                          title="Change low stock alert level"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          <span>Alert limit</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isLow && (
                      <button
                        type="button"
                        onClick={() => onNotifyLowStock(item.id)}
                        title="Send low stock alert to Staff & Admin"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25"
                      >
                        <BellRing className="h-3 w-3" />
                        <span>Notify</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-[#18181B] text-zinc-200 hover:bg-zinc-800"
                      title="Decrease 1"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums min-w-[54px] text-center text-sm font-bold text-white">
                      {item.quantity} <span className="text-xs font-normal text-zinc-400">{item.unit}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-[#18181B] text-zinc-200 hover:bg-zinc-800"
                      title="Add 1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteStock(item.id)}
                        className="ml-1 rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                        title="Delete item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isAdmin && isEditingLimit && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#18181B] px-3 py-2 text-xs">
                    <span className="text-zinc-300">
                      Notify Staff & Admin when quantity is at or below:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateMinLevel(item.id, Math.max(0, item.minLevel - 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-700 bg-[#111114] text-zinc-200 hover:bg-zinc-800"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="tabular-nums min-w-[44px] text-center font-semibold text-white">
                        {item.minLevel} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateMinLevel(item.id, item.minLevel + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-700 bg-[#111114] text-zinc-200 hover:bg-zinc-800"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
