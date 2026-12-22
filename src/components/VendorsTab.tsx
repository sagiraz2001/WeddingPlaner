import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
} from 'lucide-react';
import { PAYMENT_TIMING_OPTIONS, VENDOR_STATUS_OPTIONS } from '../data/defaults';
import {
  ExpenseItem,
  PaymentTimingPreset,
  VendorItem,
  VendorStatus,
} from '../types';
import { formatILS } from '../utils/calculations';
import { InfoTooltip } from './InfoTooltip';

interface VendorsTabProps {
  vendors: VendorItem[];
  expenses: ExpenseItem[];
  onVendorsChange: (vendors: VendorItem[]) => void;
  onSyncVendorsToExpenses: () => number;
}

type VendorFilter = 'all' | 'wedding_day' | 'remaining';

export const VendorsTab: React.FC<VendorsTabProps> = ({
  vendors,
  expenses,
  onVendorsChange,
  onSyncVendorsToExpenses,
}) => {
  const [filter, setFilter] = useState<VendorFilter>('all');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalAgreed = 0;
    let totalDeposits = 0;
    let totalRemaining = 0;
    let weddingDayCash = 0;

    for (const v of vendors) {
      const agreed = Math.max(0, v.agreedPrice);
      const deposit = Math.max(0, v.depositPaid);
      const remaining = Math.max(0, agreed - deposit);

      totalAgreed += agreed;
      totalDeposits += deposit;
      totalRemaining += remaining;
      if (v.paymentTiming === 'יום האירוע') {
        weddingDayCash += remaining;
      }
    }

    return { totalAgreed, totalDeposits, totalRemaining, weddingDayCash };
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const remaining = Math.max(0, v.agreedPrice - v.depositPaid);
      if (filter === 'wedding_day') return v.paymentTiming === 'יום האירוע';
      if (filter === 'remaining') return remaining > 0;
      return true;
    });
  }, [vendors, filter]);

  const updateVendor = (id: string, patch: Partial<VendorItem>) => {
    onVendorsChange(
      vendors.map((v) => {
        if (v.id !== id) return v;
        const updated = { ...v, ...patch };
        // Auto-mark "שולם במלואו" if deposit covers agreed price and price > 0
        if (
          ('depositPaid' in patch || 'agreedPrice' in patch) &&
          updated.agreedPrice > 0 &&
          updated.depositPaid >= updated.agreedPrice
        ) {
          updated.status = 'שולם במלואו';
        }
        return updated;
      })
    );
  };

  const addVendor = () => {
    const defaultExp = expenses[1] || expenses[0];
    const newVendor: VendorItem = {
      id: `ven-${Date.now()}`,
      expenseItemId: defaultExp ? defaultExp.id : '',
      expenseLabel: defaultExp ? defaultExp.name : 'כללי',
      vendorName: '',
      agreedPrice: 0,
      depositPaid: 0,
      paymentTiming: 'יום האירוע',
      status: 'בתהליך',
      notes: '',
    };
    onVendorsChange([...vendors, newVendor]);
  };

  const deleteVendor = (id: string) => {
    onVendorsChange(vendors.filter((v) => v.id !== id));
  };

  const handleSync = () => {
    const updatedCount = onSyncVendorsToExpenses();
    setSyncMessage(
      updatedCount > 0
        ? `עודכנו ${updatedCount} סעיפים בטבלת ההוצאות לפי מחירי הספקים`
        : 'כל סעיפי ההוצאות כבר מסונכרנים עם הספקים'
    );
    setTimeout(() => setSyncMessage(null), 4000);
  };

  const getStatusBadgeStyle = (status: VendorStatus) => {
    switch (status) {
      case 'שולם במלואו':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'סגור':
        return 'bg-[#B8956A]/15 text-[#8C6D46] border-[#B8956A]/30';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Cash Flow Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl border border-[#E8E4DC] bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              סה״כ עלות ספקים סגורים
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-slate-900">
            {formatILS(summary.totalAgreed)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            מתוך {vendors.length} ספקים ברשימה
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700">
              סה״כ שולם במקדמות
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-emerald-700">
            {formatILS(summary.totalDeposits)}
          </div>
          <p className="mt-1 text-xs text-emerald-700/75">
            {summary.totalAgreed > 0
              ? `${Math.round((summary.totalDeposits / summary.totalAgreed) * 100)}% מסך עלות הספקים`
              : '0% שולם'}
          </p>
        </div>

        <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/60 to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-orange-700">
              יתרה לתשלום
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-orange-700">
            {formatILS(summary.totalRemaining)}
          </div>
          <p className="mt-1 text-xs text-orange-800/75">
            סך כל היתרות הפתוחות לספקים
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#B8956A]/45 bg-gradient-to-br from-[#FDFBF7] to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#8C6D46]">
                נדרש לתשלום ביום האירוע
              </span>
              <InfoTooltip
                label="מהו תשלום ביום האירוע?"
                text="סך כל היתרות הפתוחות לספקים שמועד התשלום שלהם מוגדר 'יום האירוע' — כך תדעו בדיוק כמה כסף להכין מראש במזומן, במעטפות או להעברה."
              />
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B8956A]/20 text-[#8C6D46]">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-[#7A5C38]">
            {formatILS(summary.weddingDayCash)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            להכין במעטפות / העברה ביום החתונה
          </p>
        </div>
      </div>

      {/* Filters & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: 'הכל' },
              { key: 'wedding_day', label: 'תשלום ביום האירוע' },
              { key: 'remaining', label: 'נותר לתשלום' },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`min-h-[40px] sm:min-h-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                filter === f.key
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white border border-[#E8E4DC] text-slate-600 hover:border-[#B8956A] hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#6F8A72]/40 bg-[#6F8A72]/10 px-3.5 py-2 text-xs font-bold text-[#49634C] transition-all hover:bg-[#6F8A72]/20 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>סנכרן לתקציב</span>
          </button>

          <button
            type="button"
            onClick={addVendor}
            className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#9E7C53] cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>הוסף ספק</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {syncMessage}
        </div>
      )}

      {/* Mobile Vendor Cards (shown on < md screens for effortless iPhone UX) */}
      <div className="md:hidden space-y-3 no-print">
        {filteredVendors.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-8 text-center">
            <div className="text-sm font-bold text-slate-700">
              {vendors.length === 0
                ? 'רשימת הספקים שלכם עדיין ריקה'
                : 'אין ספקים התואמים לסינון שבחרתם'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {vendors.length === 0
                ? 'הוסיפו את הספק הראשון כדי לעקוב אחרי מקדמות, יתרות ומה צריך לשלם ביום האירוע'
                : 'נסו לעבור לסינון "הכל" או הוסיפו ספק חדש לרשימה'}
            </p>
            <button
              type="button"
              onClick={addVendor}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white hover:bg-[#9E7C53] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {vendors.length === 0 ? 'הוסיפו ספק ראשון' : 'הוסיפו ספק חדש'}
            </button>
          </div>
        ) : (
          filteredVendors.map((v) => {
            const remaining = Math.max(0, v.agreedPrice - v.depositPaid);
            const isPaidFull = remaining === 0 && v.agreedPrice > 0;

            return (
              <div
                key={`mobile-${v.id}`}
                className="rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs space-y-3"
              >
                {/* Top row: Vendor Name + Delete */}
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={v.vendorName}
                      placeholder="שם הספק..."
                      onChange={(e) =>
                        updateVendor(v.id, { vendorName: e.target.value })
                      }
                      aria-label="שם ספק"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                    />
                    <select
                      value={v.expenseItemId}
                      aria-label="קטגוריית הוצאה"
                      onChange={(e) => {
                        const exp = expenses.find(
                          (x) => x.id === e.target.value
                        );
                        updateVendor(v.id, {
                          expenseItemId: e.target.value,
                          expenseLabel: exp ? exp.name : 'כללי',
                        });
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 font-medium text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                    >
                      {expenses.map((exp) => (
                        <option key={exp.id} value={exp.id}>
                          {exp.name}
                        </option>
                      ))}
                      <option value="other">אחר / כללי</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteVendor(v.id)}
                    aria-label={`מחיקת ספק ${v.vendorName || v.expenseLabel}`}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Price + Deposit Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      מחיר סגור (₪)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={100}
                      value={v.agreedPrice}
                      onChange={(e) =>
                        updateVendor(v.id, {
                          agreedPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      dir="ltr"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-center font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                      מקדמה ששולמה (₪)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={100}
                      value={v.depositPaid}
                      onChange={(e) =>
                        updateVendor(v.id, {
                          depositPaid: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      dir="ltr"
                      className="w-full min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-center font-bold text-emerald-800 focus:border-emerald-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Remaining Balance Highlight */}
                <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] border border-[#EFECE5] px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-slate-600">
                    יתרה לתשלום:
                  </span>
                  {isPaidFull ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      שולם במלואו
                    </span>
                  ) : (
                    <span
                      className={`text-sm font-extrabold ${
                        remaining > 0 ? 'text-orange-700' : 'text-slate-400'
                      }`}
                    >
                      {formatILS(remaining)}
                    </span>
                  )}
                </div>

                {/* Payment Timing + Status */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      מועד תשלום
                    </label>
                    <select
                      value={v.paymentTiming}
                      onChange={(e) =>
                        updateVendor(v.id, {
                          paymentTiming: e.target.value as PaymentTimingPreset,
                        })
                      }
                      className={`w-full min-h-[44px] rounded-xl border px-2.5 py-2 font-medium focus:outline-none ${
                        v.paymentTiming === 'יום האירוע'
                          ? 'border-[#B8956A]/50 bg-[#FDFBF7] text-[#8C6D46] font-bold'
                          : 'border-slate-200 bg-[#FAF9F6] text-slate-700'
                      }`}
                    >
                      {PAYMENT_TIMING_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      סטטוס
                    </label>
                    <select
                      value={v.status}
                      onChange={(e) =>
                        updateVendor(v.id, {
                          status: e.target.value as VendorStatus,
                        })
                      }
                      className={`w-full min-h-[44px] rounded-xl border px-2.5 py-2 font-bold focus:outline-none ${getStatusBadgeStyle(
                        v.status
                      )}`}
                    >
                      {VENDOR_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {v.paymentTiming === 'מותאם אישית' && (
                  <input
                    type="text"
                    value={v.customTimingNote || ''}
                    placeholder="פרטו מועד תשלום..."
                    onChange={(e) =>
                      updateVendor(v.id, { customTimingNote: e.target.value })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:border-[#B8956A] focus:outline-none"
                  />
                )}

                {/* Notes */}
                <input
                  type="text"
                  value={v.notes}
                  placeholder="הערות (לדוגמה: כולל מע״מ, להכין במזומן)..."
                  onChange={(e) =>
                    updateVendor(v.id, { notes: e.target.value })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200/80 bg-[#FAF9F6] px-3 py-2 text-slate-700 placeholder:text-slate-400 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                />
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Vendors Table */}
      <div className="hidden md:block rounded-2xl border border-[#E8E4DC] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] bg-[#FAF9F6] text-xs font-bold text-slate-500">
                <th className="py-3.5 px-3 min-w-[175px]">קטגוריית הוצאה</th>
                <th className="py-3.5 px-3 min-w-[165px]">שם ספק</th>
                <th className="py-3.5 px-3 w-32 text-center">מחיר סגור (₪)</th>
                <th className="py-3.5 px-3 w-32 text-center">מקדמה ששולמה</th>
                <th className="py-3.5 px-3 w-32 text-center">יתרה לתשלום</th>
                <th className="py-3.5 px-3 min-w-[165px]">מועד תשלום</th>
                <th className="py-3.5 px-3 w-32">סטטוס</th>
                <th className="py-3.5 px-3 min-w-[170px]">הערות</th>
                <th className="py-3.5 px-3 w-12 no-print"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center">
                    <div className="text-sm font-bold text-slate-700">
                      {vendors.length === 0
                        ? 'רשימת הספקים שלכם עדיין ריקה'
                        : 'אין ספקים התואמים לסינון שבחרתם'}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {vendors.length === 0
                        ? 'הוסיפו את הספק הראשון כדי לעקוב אחרי מקדמות, יתרות ומה צריך לשלם ביום האירוע'
                        : 'נסו לעבור לסינון "הכל" או הוסיפו ספק חדש לרשימה'}
                    </p>
                    <button
                      type="button"
                      onClick={addVendor}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white hover:bg-[#9E7C53] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {vendors.length === 0 ? 'הוסיפו ספק ראשון' : 'הוסיפו ספק חדש'}
                    </button>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((v) => {
                  const remaining = Math.max(0, v.agreedPrice - v.depositPaid);
                  const isPaidFull = remaining === 0 && v.agreedPrice > 0;

                  return (
                    <tr
                      key={v.id}
                      className="hover:bg-[#FAF9F6]/60 transition-colors"
                    >
                      {/* Linked Expense Category/Item */}
                      <td className="py-2.5 px-3">
                        <select
                          value={v.expenseItemId}
                          onChange={(e) => {
                            const exp = expenses.find(
                              (x) => x.id === e.target.value
                            );
                            updateVendor(v.id, {
                              expenseItemId: e.target.value,
                              expenseLabel: exp ? exp.name : 'כללי',
                            });
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        >
                          {expenses.map((exp) => (
                            <option key={exp.id} value={exp.id}>
                              {exp.name}
                            </option>
                          ))}
                          <option value="other">אחר / כללי</option>
                        </select>
                      </td>

                      {/* Vendor Name */}
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={v.vendorName}
                          placeholder="הזינו שם ספק..."
                          onChange={(e) =>
                            updateVendor(v.id, { vendorName: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-[#B8956A] focus:outline-none"
                        />
                      </td>

                      {/* Agreed Price */}
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={v.agreedPrice}
                          onChange={(e) =>
                            updateVendor(v.id, {
                              agreedPrice: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-26 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1.5 text-center text-xs font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      </td>

                      {/* Deposit Paid */}
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={v.depositPaid}
                          onChange={(e) =>
                            updateVendor(v.id, {
                              depositPaid: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-26 rounded-lg border border-emerald-200 bg-emerald-50/40 px-2 py-1.5 text-center text-xs font-bold text-emerald-800 focus:border-emerald-400 focus:bg-white focus:outline-none"
                        />
                      </td>

                      {/* Remaining Balance */}
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {isPaidFull ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            שולם במלואו
                          </span>
                        ) : (
                          <span
                            className={`text-xs font-extrabold ${
                              remaining > 0 ? 'text-orange-700' : 'text-slate-400'
                            }`}
                          >
                            {formatILS(remaining)}
                          </span>
                        )}
                      </td>

                      {/* Payment Timing */}
                      <td className="py-2.5 px-3">
                        <div className="space-y-1">
                          <select
                            value={v.paymentTiming}
                            onChange={(e) =>
                              updateVendor(v.id, {
                                paymentTiming: e.target
                                  .value as PaymentTimingPreset,
                              })
                            }
                            className={`w-full rounded-lg border px-2 py-1.5 text-xs font-medium focus:outline-none ${
                              v.paymentTiming === 'יום האירוע'
                                ? 'border-[#B8956A]/50 bg-[#FDFBF7] text-[#8C6D46] font-bold'
                                : 'border-slate-200 bg-[#FAF9F6] text-slate-700'
                            }`}
                          >
                            {PAYMENT_TIMING_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          {v.paymentTiming === 'מותאם אישית' && (
                            <input
                              type="text"
                              value={v.customTimingNote || ''}
                              placeholder="פרטו מועד תשלום..."
                              onChange={(e) =>
                                updateVendor(v.id, {
                                  customTimingNote: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:border-[#B8956A] focus:outline-none"
                            />
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-3">
                        <select
                          value={v.status}
                          onChange={(e) =>
                            updateVendor(v.id, {
                              status: e.target.value as VendorStatus,
                            })
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 text-xs font-bold focus:outline-none ${getStatusBadgeStyle(
                            v.status
                          )}`}
                        >
                          {VENDOR_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Notes */}
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={v.notes}
                          placeholder="כולל מע״מ / מזומן..."
                          onChange={(e) =>
                            updateVendor(v.id, { notes: e.target.value })
                          }
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-600 placeholder:text-slate-400 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      </td>

                      {/* Delete */}
                      <td className="py-2.5 px-3 text-center no-print">
                        <button
                          type="button"
                          onClick={() => deleteVendor(v.id)}
                          title="מחיקת ספק"
                          aria-label={`מחיקת ספק ${v.vendorName || v.expenseLabel}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
};
