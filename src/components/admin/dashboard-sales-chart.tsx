'use client';

import { useState } from 'react';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface DashboardSalesChartProps {
  orders: OrderEntity[];
}

export function DashboardSalesChart({ orders }: DashboardSalesChartProps) {
  const [hoveredDay, setHoveredDay] = useState<{ label: string; amount: number; count: number } | null>(null);

  // Generate last 7 days buckets
  const days: { key: string; label: string; date: Date; amount: number; count: number }[] = [];
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toISOString().split('T')[0]!;
    const label = d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
    days.push({ key, label, date: d, amount: 0, count: 0 });
  }

  // Populate buckets
  for (const order of orders) {
    const orderDate = new Date(order.createdAt).toISOString().split('T')[0]!;
    const bucket = days.find((b) => b.key === orderDate);
    if (bucket) {
      bucket.amount += order.totalAmount;
      bucket.count += 1;
    }
  }

  const maxAmount = Math.max(...days.map((d) => d.amount), 10000); // at least 100 TL for scaling

  const total7DayRevenue = days.reduce((sum, d) => sum + d.amount, 0);
  const formatted7DayRevenue = (total7DayRevenue / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
            Satış Trendi
          </span>
          <h2 className="text-base font-bold text-zinc-100">Son 7 Günlük Ciro Performansı</h2>
        </div>

        <div className="text-right">
          <span className="text-xs text-zinc-400">7 Günlük Hacim:</span>
          <span className="font-mono text-base font-bold text-emerald-400 ml-2">
            {formatted7DayRevenue}
          </span>
        </div>
      </div>

      {/* Bar Chart Area */}
      <div className="relative pt-4">
        <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 px-2">
          {days.map((day) => {
            const heightPercent = Math.max(8, Math.round((day.amount / maxAmount) * 100));


            return (
              <div
                key={day.key}
                className="flex-1 flex flex-col items-center gap-2 group cursor-pointer"
                onMouseEnter={() => setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
              >
                {/* Bar */}
                <div className="w-full max-w-[48px] bg-zinc-800 rounded-t-lg overflow-hidden flex items-end transition-all h-full group-hover:bg-zinc-700/80">
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full bg-gradient-to-t from-orange-600 to-amber-400 rounded-t-md transition-all duration-500 group-hover:from-orange-500 group-hover:to-amber-300"
                  />
                </div>

                {/* Day Label */}
                <span className="text-[10px] text-zinc-400 font-medium whitespace-nowrap group-hover:text-zinc-100">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Hover Tooltip Overlay */}
        {hoveredDay && (
          <div className="absolute top-0 right-4 bg-zinc-950 border border-zinc-700 rounded-xl p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150 text-xs space-y-1 pointer-events-none">
            <div className="text-zinc-400 font-semibold">{hoveredDay.label}</div>
            <div className="font-mono font-bold text-emerald-400 text-sm">
              {(hoveredDay.amount / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}
            </div>
            <div className="text-[11px] text-zinc-500">{hoveredDay.count} Sipariş</div>
          </div>
        )}
      </div>
    </div>
  );
}
