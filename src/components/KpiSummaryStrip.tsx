import React from 'react';
import {
  Coins,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ComputedMetrics } from '../types';
import { formatILS } from '../utils/calculations';
import { InfoTooltip } from './InfoTooltip';

interface KpiSummaryStripProps {
  metrics: ComputedMetrics;
  totalGuests: number;
}

export const KpiSummaryStrip: React.FC<KpiSummaryStripProps> = ({
  metrics,
  totalGuests,
}) => {
  const isProfit = metrics.netProfitLoss >= 0;

  return (
    <section
      aria-label="סיכום תקציב בזמן אמת"
      className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4"
    >
      {/* 1. Total Expected Income */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-3.5 sm:p-5 shadow-xs transition-shadow hover:shadow-sm print-shadow-none print-break-inside-avoid">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 leading-tight">
            סה״כ הכנסות צפויות
          </span>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6F8A72]/12 text-[#557058]">
            <Coins className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-slate-900">
          {formatILS(metrics.totalIncome)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-snug">
          {totalGuests.toLocaleString('he-IL')} מוזמנים •{' '}
          {metrics.envelopesCount.toLocaleString('he-IL')} מעטפות
        </p>
      </div>

      {/* 2. Total Expenses */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-3.5 sm:p-5 shadow-xs transition-shadow hover:shadow-sm print-shadow-none print-break-inside-avoid">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 leading-tight">
            סה״כ הוצאות
          </span>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B8956A]/15 text-[#8C6D46]">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-slate-900">
          {formatILS(metrics.totalExpenses)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-snug">
          לאורח:{' '}
          <span className="font-bold text-slate-700">
            {formatILS(metrics.avgCostPerGuest)}
          </span>
        </p>
      </div>

      {/* 3. Net Profit / Loss */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-5 shadow-xs transition-all hover:shadow-sm print-shadow-none print-break-inside-avoid ${
          isProfit
            ? 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/75 to-white'
            : 'border-rose-200/80 bg-gradient-to-br from-rose-50/75 to-white'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className={`text-[11px] sm:text-xs font-bold leading-tight ${
              isProfit ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {isProfit ? 'רווח צפוי' : 'השלמה נדרשת'}
          </span>
          <div
            className={`hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isProfit
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isProfit ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
          </div>
        </div>
        <div
          className={`mt-2 sm:mt-3 text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight ${
            isProfit ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {isProfit && metrics.netProfitLoss > 0 ? '+' : ''}
          {formatILS(metrics.netProfitLoss)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-600 leading-snug">
          כיסוי צפוי:{' '}
          <span className="font-bold">
            {Math.round(metrics.coveragePercent)}%
          </span>
        </p>
      </div>

      {/* 4. Break-Even with Friendly Tooltip */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-3.5 sm:p-5 shadow-xs transition-shadow hover:shadow-sm print-shadow-none print-break-inside-avoid">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 leading-tight">
              נקודת איזון
            </span>
            <InfoTooltip
              label="מהי נקודת איזון למעטפה?"
              text="כמה כסף כל מעטפה (זוג או בודד) צריכה להכיל בממוצע כדי שהמתנות יכסו 100% מכל הוצאות החתונה."
            />
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Scale className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 space-y-1 sm:space-y-2">
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500">למעטפה:</span>
            <span className="text-base sm:text-lg font-extrabold text-slate-900">
              {formatILS(metrics.breakEvenPerEnvelope)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1 border-t border-slate-100 pt-1 sm:pt-2">
            <span className="text-[11px] sm:text-xs text-slate-500">לאורח:</span>
            <span className="text-xs sm:text-sm font-bold text-[#8C6D46]">
              {formatILS(metrics.breakEvenPerGuest)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
