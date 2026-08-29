'use client';

import { useState, useTransition } from 'react';
import type { InventoryEntity } from '@/lib/repositories/interfaces/types';
import { updateStockAction } from '@/lib/actions/admin.inventory.actions';
import { adminExportInventoryCSVAction } from '@/lib/actions/admin.export.actions';

interface InventoryTableProps {
  inventoryItems: InventoryEntity[];
}

export function InventoryTable({ inventoryItems }: InventoryTableProps) {
  const [isPending, startTransition] = useTransition();
  const [isExporting, startExportTransition] = useTransition();
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState<number>(0);
  const [editThreshold, setEditThreshold] = useState<number>(5);

  const displayed = filterLowStock
    ? inventoryItems.filter((i) => i.quantity <= i.lowStockThreshold)
    : inventoryItems;

  const handleExportCSV = () => {
    startExportTransition(async () => {
      const res = await adminExportInventoryCSVAction();
      if (!res.success || !res.csvContent) {
        alert(res.error ?? 'Stok CSV dışa aktarma başarısız');
        return;
      }

      const blob = new Blob([res.csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', res.filename || 'stok_raporu.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  };

  const handleStartEdit = (item: InventoryEntity) => {
    setEditingVariantId(item.variantId);
    setEditQty(item.quantity);
    setEditThreshold(item.lowStockThreshold);
  };

  const handleSaveEdit = (variantId: string) => {
    startTransition(async () => {
      const res = await updateStockAction({
        variantId,
        quantity: Number(editQty),
        lowStockThreshold: Number(editThreshold),
      });

      if (!res.success) {
        alert(res.error ?? 'Stok güncellenemedi');
        return;
      }

      setEditingVariantId(null);
    });
  };

  return (
    <div className="space-y-4">
      {/* Controls & CSV Download */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterLowStock(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              !filterLowStock
                ? 'bg-zinc-100 text-zinc-900 font-semibold'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            Tüm Stok ({inventoryItems.length})
          </button>
          <button
            onClick={() => setFilterLowStock(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
              filterLowStock
                ? 'bg-red-500/20 text-red-300 border border-red-500/40 font-semibold'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            <span>⚠️ Kritik Stok Eşiği</span>
            <span className="px-1.5 py-0.2 rounded bg-red-950 text-red-400 font-mono text-[11px]">
              {inventoryItems.filter((i) => i.quantity <= i.lowStockThreshold).length}
            </span>
          </button>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={isExporting}
          className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg border border-zinc-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <span>📥</span>
          <span>{isExporting ? 'Aktarılıyor...' : 'Stok Raporu CSV İndir'}</span>
        </button>
      </div>


      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Ürün & Varyant</th>
                <th className="px-6 py-3.5">SKU</th>
                <th className="px-6 py-3.5">Mevcut Stok</th>
                <th className="px-6 py-3.5">Kritik Eşik</th>
                <th className="px-6 py-3.5">Durum</th>
                <th className="px-6 py-3.5 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {displayed.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    {filterLowStock ? 'Kritik seviyede ürün yok.' : 'Envanter kaydı bulunamadı.'}
                  </td>
                </tr>
              ) : (
                displayed.map((item) => {
                  const isLow = item.quantity <= item.lowStockThreshold;
                  const isEditing = editingVariantId === item.variantId;

                  return (
                    <tr key={item.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-zinc-100">
                          {item.variant?.product?.name ?? 'Ürün'}
                        </div>
                        <div className="text-xs text-zinc-400">
                          Renk: <span className="text-zinc-200">{item.variant?.color}</span> |{' '}
                          Beden: <span className="text-zinc-200">{item.variant?.size}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-zinc-300">
                        {item.variant?.sku ?? '-'}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editQty}
                            onChange={(e) => setEditQty(parseInt(e.target.value) || 0)}
                            className="w-20 px-2 py-1 bg-zinc-950 border border-orange-500 rounded text-xs text-zinc-100 font-mono"
                          />
                        ) : (
                          <span
                            className={`font-mono text-sm font-semibold ${
                              isLow ? 'text-red-400' : 'text-zinc-200'
                            }`}
                          >
                            {item.quantity} adet
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editThreshold}
                            onChange={(e) => setEditThreshold(parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 bg-zinc-950 border border-zinc-700 rounded text-xs text-zinc-100 font-mono"
                          />
                        ) : (
                          <span className="font-mono text-xs text-zinc-400">
                            {item.lowStockThreshold}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {item.quantity === 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/80 text-red-300 border border-red-800">
                            Tükendi
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-950/80 text-amber-300 border border-amber-800">
                            Kritik Stok
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950/60 text-emerald-300 border border-emerald-800">
                            Yeterli
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleSaveEdit(item.variantId)}
                              disabled={isPending}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-orange-600 hover:bg-orange-500 rounded transition-colors disabled:opacity-50"
                            >
                              Kaydet
                            </button>
                            <button
                              onClick={() => setEditingVariantId(null)}
                              className="px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-800 rounded"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700 transition-colors"
                          >
                            Stok Güncelle
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
