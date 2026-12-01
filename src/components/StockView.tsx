import React, { useMemo, useState } from 'react';
import { AlertTriangle, Minus, Package, Plus, Search, Trash2 } from 'lucide-react';
import type { StockItem } from '../types/salon';

interface StockViewProps {
  stock: StockItem[];
  isAdmin: boolean;
  onAddStock: (input: Omit<StockItem, 'id' | 'updatedAt'>) => Promise<boolean>;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onDeleteStock: (id: string) => void;
}

const CATEGORIES = ['Hair Color', 'Shampoo & Care', 'Styling', 'Skin & Nails', 'Consumables'];

export const StockView: React.FC<StockViewProps> = ({
  stock,
  isAdmin,
  onAddStock,
  onUpdateQuantity,
  onDeleteStock,
}) => {
  const [query, setQuery] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [quantity, setQuantity] = useState(5);
  const [unit, setUnit] = useState('pcs');
  const [minLevel, setMinLevel] = useState(2);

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

  const lowCount = useMemo(
    () => stock.filter((item) => item.quantity <= item.minLevel).length,
    [stock]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await onAddStock({
      name: name.trim(),
      category,
      quantity: Math.max(0, Number(quantity) || 0),
      unit: unit.trim() || 'pcs',
      minLevel: Math.max(0, Number(minLevel) || 0),
    });
    if (ok) {
      setName('');
      setQuantity(5);
      setShowAdd(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-4">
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
            Track bottles, color tubes & supplies. Tap - / + to update count.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        )}
      </div>

      {/* Add Stock Form (Admin) */}
      {isAdmin && showAdd && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-[#111114] p-4"
        >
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
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Qty</label>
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
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Save Item
            </button>
          </div>
        </form>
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
          Low Stock Only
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
                : 'Admin has not added stock items yet.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isLow = item.quantity <= item.minLevel;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-[#111114] p-4 ${
                  isLow ? 'border-amber-500/40' : 'border-zinc-800'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                    {isLow && (
                      <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Low
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">{item.category}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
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
            );
          })
        )}
      </div>
    </div>
  );
};
