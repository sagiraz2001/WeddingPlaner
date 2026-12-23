import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  ChevronDown,
  Info,
  PieChart as PieChartIcon,
  Plus,
  Trash2,
  Wine,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../data/defaults';
import {
  ComputedMetrics,
  ExpenseCategory,
  ExpenseItem,
  VendorItem,
  VenueParams,
} from '../types';
import { formatILS, getExpenseRowTotal } from '../utils/calculations';
import { DualInput } from './DualInput';
import { InfoTooltip } from './InfoTooltip';

interface ExpensesTabProps {
  venue: VenueParams;
  totalGuests: number;
  expenses: ExpenseItem[];
  vendors: VendorItem[];
  metrics: ComputedMetrics;
  onVenueChange: (venue: VenueParams) => void;
  onExpensesChange: (expenses: ExpenseItem[]) => void;
  onOpenAlcoholCalculator: () => void;
}

export const ExpensesTab: React.FC<ExpensesTabProps> = ({
  venue,
  totalGuests,
  expenses,
  vendors,
  metrics,
  onVenueChange,
  onExpensesChange,
  onOpenAlcoholCalculator,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'הכל'>('הכל');
  const [showReserveSettings, setShowReserveSettings] = useState(false);

  // Compute vendor totals mapped by expenseItemId for diff indicator
  const vendorTotalsByExpenseId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of vendors) {
      if (v.expenseItemId) {
        map[v.expenseItemId] = (map[v.expenseItemId] || 0) + v.agreedPrice;
      }
    }
    return map;
  }, [vendors]);

  const filteredExpenses = useMemo(() => {
    if (selectedCategory === 'הכל') return expenses;
    return expenses.filter((e) => e.category === selectedCategory);
  }, [expenses, selectedCategory]);

  const categoryChartData = useMemo(() => {
    const sums: Record<ExpenseCategory, number> = {
      'אולם ואוכל': 0,
      'מוזיקה וצילום': 0,
      'לבוש ויופי': 0,
      'דת ורבנות': 0,
      'לוגיסטיקה ושונות': 0,
    };

    for (const item of expenses) {
      const total = getExpenseRowTotal(item, metrics.venueTotal);
      sums[item.category] = (sums[item.category] || 0) + total;
    }

    return EXPENSE_CATEGORIES.map((cat) => ({
      name: cat,
      value: Math.round(sums[cat]),
      color: CATEGORY_COLORS[cat],
      percent: metrics.totalExpenses > 0 ? (sums[cat] / metrics.totalExpenses) * 100 : 0,
    })).filter((d) => d.value > 0);
  }, [expenses, metrics.venueTotal, metrics.totalExpenses]);

  const updateExpense = (id: string, patch: Partial<ExpenseItem>) => {
    onExpensesChange(
      expenses.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const addExpense = () => {
    const newItem: ExpenseItem = {
      id: `exp-${Date.now()}`,
      name: 'הוצאה חדשה',
      category: selectedCategory === 'הכל' ? 'לוגיסטיקה ושונות' : selectedCategory,
      quantity: 1,
      unitPrice: 0,
      active: true,
    };
    onExpensesChange([...expenses, newItem]);
  };

  const deleteExpense = (id: string) => {
    onExpensesChange(expenses.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Special Highlighted Top Card: Venue / Catering */}
      <div className="rounded-2xl border-2 border-[#B8956A]/35 bg-gradient-to-br from-[#FDFBF7] to-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#EFECE5] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B8956A]/15 text-[#8C6D46]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                אולם ואוכל (מחשבון מנות דינמי)
              </h2>
              <p className="text-xs text-slate-500">
                מתעדכן אוטומטית לפי מספר המוזמנים בסימולטור והתחייבות המינימום באולם
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E8E4DC] px-4 py-2.5 text-left shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500">
              {metrics.effectivePlates.toLocaleString('he-IL')} מנות לחיוב
              {!venue.sameReservePlatePrice && metrics.totalReservePlates > 0
                ? ` (${venue.minVenueGuests} רגילות + ${metrics.totalReservePlates} רזרבה)`
                : ` × ${formatILS(venue.pricePerPlate)}`}
            </div>
            <div className="text-xl font-extrabold text-[#8C6D46]">
              {formatILS(metrics.venueTotal)}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          <DualInput
            label="מחיר למנה"
            subtitle="כולל מע״מ (או לפי הסכם האולם)"
            value={venue.pricePerPlate}
            onChange={(val) => onVenueChange({ ...venue, pricePerPlate: val })}
            min={150}
            max={600}
            step={5}
            unit="₪"
          />

          <DualInput
            label="התחייבות מינימום מנות באולם"
            subtitle="כמות המינימום שעליה התחייבתם בחוזה"
            tooltip="מספר המנות המינימלי שעליו התחייבתם בחוזה מול האולם. גם אם יגיעו פחות אורחים בפועל, התשלום לאולם יחושב לפי כמות המינימום."
            value={venue.minVenueGuests}
            onChange={(val) => onVenueChange({ ...venue, minVenueGuests: val })}
            min={50}
            max={600}
            step={5}
            unit="מנות"
            accentColor="sage"
          />
        </div>

        {/* Tier 1 Warning: Below minimum plates */}
        {metrics.isUnderMinGuests && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              שימו לב: משלמים על{' '}
              <strong>{venue.minVenueGuests.toLocaleString('he-IL')}</strong> מנות
              מינימום למרות שיש{' '}
              <strong>{totalGuests.toLocaleString('he-IL')}</strong> אורחים (פער של{' '}
              {(venue.minVenueGuests - totalGuests).toLocaleString('he-IL')} מנות /{' '}
              {formatILS((venue.minVenueGuests - totalGuests) * venue.pricePerPlate)}).
            </span>
          </div>
        )}

        {/* Tier 2 Info: Inside Personal Reserve Quota */}
        {metrics.venueTier === 'personal_reserve' && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-sky-200/90 bg-sky-50/70 px-4 py-3 text-xs sm:text-sm font-semibold text-sky-900">
            <Info className="h-4 w-4 shrink-0 text-sky-600" />
            <span>
              בתוך מכסת הרזרבה האישית — משלמים על{' '}
              <strong>{metrics.personalReservePlates.toLocaleString('he-IL')}</strong>{' '}
              מנות רזרבה בלבד (ללא פתיחת שולחן מלא).
            </span>
          </div>
        )}

        {/* Tier 3 Warning: Exceeded Personal Reserve -> Extra Full Tables Opened */}
        {metrics.venueTier === 'extra_tables' && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-orange-300/90 bg-orange-50 px-4 py-3 text-xs sm:text-sm font-semibold text-orange-950">
            <AlertTriangle className="h-4 w-4 shrink-0 text-orange-600" />
            <span>
              שימו לב: חרגתם מהרזרבה האישית ב-
              <strong>{metrics.overflowGuests.toLocaleString('he-IL')}</strong>{' '}
              אורחים — נפתחו{' '}
              <strong>{metrics.openedExtraTables.toLocaleString('he-IL')}</strong>{' '}
              שולחנות רזרבה מלאים (
              <strong>{metrics.extraTablePlates.toLocaleString('he-IL')}</strong>{' '}
              מנות, תוספת של{' '}
              <strong>{formatILS(metrics.extraTablesCost)}</strong>).
            </span>
          </div>
        )}

        {/* Collapsible Reserve & Extra Table Settings */}
        <div className="mt-5 border-t border-[#EFECE5] pt-4 no-print">
          <button
            type="button"
            onClick={() => setShowReserveSettings((prev) => !prev)}
            aria-expanded={showReserveSettings}
            className="flex w-full min-h-[44px] flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF9F6] border border-[#EFECE5] px-3.5 py-2.5 text-right transition-colors hover:border-[#B8956A]/50 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <ChevronDown
                className={`h-4 w-4 text-[#8C6D46] transition-transform ${
                  showReserveSettings ? 'rotate-180' : ''
                }`}
              />
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                הגדרות רזרבה ופתיחת שולחנות (אופציונלי)
              </span>
            </div>

            {!showReserveSettings && (
              <span className="rounded-full bg-white border border-[#E8E4DC] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                רזרבה אישית: {venue.personalReserveQuota} | שולחן: {venue.seatsPerTable}{' '}
                כיסאות
              </span>
            )}
          </button>

          {showReserveSettings && (
            <div className="mt-3 rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1. Personal Reserve Quota */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <label
                    htmlFor="personal-reserve-quota"
                    className="text-xs font-bold text-slate-700"
                  >
                    מכסת רזרבה אישית (ללא קנס שולחן)
                  </label>
                  <InfoTooltip
                    label="מהי מכסת רזרבה אישית?"
                    text="כמות אורחים מעבר למינימום שעליהם משלמים פר מנה בלבד, בלי לפתוח שולחן שלם"
                  />
                </div>
                <input
                  id="personal-reserve-quota"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={200}
                  value={venue.personalReserveQuota}
                  onChange={(e) =>
                    onVenueChange({
                      ...venue,
                      personalReserveQuota: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  dir="ltr"
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-center text-base sm:text-sm font-bold text-slate-900 focus:border-[#B8956A] focus:outline-none"
                />
              </div>

              {/* 2. Seats Per Table */}
              <div className="space-y-1.5">
                <label
                  htmlFor="seats-per-table"
                  className="block text-xs font-bold text-slate-700"
                >
                  מספר כיסאות בשולחן
                </label>
                <div className="flex items-center gap-2">
                  {[10, 12].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onVenueChange({ ...venue, seatsPerTable: preset })
                      }
                      className={`min-h-[44px] sm:min-h-[38px] px-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        venue.seatsPerTable === preset
                          ? 'border-[#B8956A] bg-[#B8956A]/15 text-[#7A5C38]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-[#B8956A]/50'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    id="seats-per-table"
                    type="number"
                    inputMode="numeric"
                    min={6}
                    max={20}
                    value={venue.seatsPerTable}
                    onChange={(e) =>
                      onVenueChange({
                        ...venue,
                        seatsPerTable: Math.max(1, Number(e.target.value) || 10),
                      })
                    }
                    dir="ltr"
                    className="flex-1 min-w-[64px] min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center text-base sm:text-sm font-bold text-slate-900 focus:border-[#B8956A] focus:outline-none"
                  />
                </div>
              </div>

              {/* 3. Reserve Plate Price */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    מחיר מנה ברזרבה
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={venue.sameReservePlatePrice}
                      onChange={(e) =>
                        onVenueChange({
                          ...venue,
                          sameReservePlatePrice: e.target.checked,
                          reservePlatePrice: e.target.checked
                            ? venue.pricePerPlate
                            : venue.reservePlatePrice || venue.pricePerPlate,
                        })
                      }
                      className="h-4 w-4 rounded accent-[#B8956A] cursor-pointer"
                    />
                    <span>זהה למחיר מנה רגילה</span>
                  </label>
                </div>

                {venue.sameReservePlatePrice ? (
                  <div className="flex min-h-[44px] sm:min-h-[38px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/70 text-xs font-semibold text-slate-500">
                    {formatILS(venue.pricePerPlate)} (זהה למנה רגילה)
                  </div>
                ) : (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={5}
                    value={venue.reservePlatePrice}
                    onChange={(e) =>
                      onVenueChange({
                        ...venue,
                        reservePlatePrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    aria-label="מחיר מנה ברזרבה (₪)"
                    dir="ltr"
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-[#B8956A]/60 bg-white px-3 py-1.5 text-center text-base sm:text-sm font-bold text-[#84643E] focus:border-[#B8956A] focus:outline-none"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Bar + Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {(['הכל', ...EXPENSE_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] sm:min-h-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'bg-white border border-[#E8E4DC] text-slate-600 hover:border-[#B8956A] hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAlcoholCalculator}
            className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#B8956A]/45 bg-[#FDFBF7] px-3.5 py-2.5 sm:py-2 text-xs font-bold text-[#84643E] shadow-2xs transition-all hover:bg-[#B8956A]/10 cursor-pointer"
          >
            <Wine className="h-4 w-4" />
            <span>מחשבון אלכוהול</span>
          </button>

          <button
            type="button"
            onClick={addExpense}
            className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2.5 sm:py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#9E7C53] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>הוסף הוצאה חדשה</span>
          </button>
        </div>
      </div>

      {/* Mobile Expense Cards (shown on < md screens for effortless iPhone UX) */}
      <div className="md:hidden space-y-3 no-print">
        {filteredExpenses.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-8 text-center">
            <div className="text-sm font-bold text-slate-700">
              אין עדיין הוצאות בקטגוריה &quot;{selectedCategory}&quot;
            </div>
            <p className="mt-1 text-xs text-slate-500">
              אפשר להוסיף סעיף חדש בקליק אחד או לעבור לתצוגת &quot;הכל&quot;
            </p>
            <button
              type="button"
              onClick={addExpense}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white hover:bg-[#9E7C53] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              הוסף הוצאה לקטגוריה זו
            </button>
          </div>
        ) : (
          filteredExpenses.map((item) => {
            const isVenue = Boolean(item.isVenue);
            const qty = isVenue ? metrics.effectivePlates : item.quantity;
            const unitPrice = isVenue ? venue.pricePerPlate : item.unitPrice;
            const rowTotal = getExpenseRowTotal(item, metrics.venueTotal);
            const perGuest = totalGuests > 0 ? rowTotal / totalGuests : 0;
            const vendorSum = vendorTotalsByExpenseId[item.id];
            const hasVendorDiff =
              vendorSum !== undefined &&
              vendorSum > 0 &&
              Math.round(vendorSum) !== Math.round(rowTotal);

            return (
              <div
                key={`mobile-${item.id}`}
                className={`rounded-2xl border p-4 shadow-xs space-y-3 transition-opacity ${
                  !item.active
                    ? 'border-slate-200 bg-slate-50/80 opacity-60'
                    : isVenue
                      ? 'border-[#B8956A]/40 bg-[#FDFBF7]'
                      : 'border-[#E8E4DC] bg-white'
                }`}
              >
                {/* Top row: Checkbox + Name + Delete */}
                <div className="flex items-center gap-2">
                  <label className="inline-flex h-11 w-11 -mr-2 shrink-0 items-center justify-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.active}
                      onChange={(e) =>
                        updateExpense(item.id, { active: e.target.checked })
                      }
                      aria-label={`הכלל ${item.name}`}
                      className="h-5 w-5 rounded border-slate-300 accent-[#B8956A] cursor-pointer"
                    />
                  </label>

                  <div className="min-w-0 flex-1">
                    {isVenue ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-sm">
                          {item.name}
                        </span>
                        <span className="rounded-full bg-[#B8956A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8C6D46]">
                          מקושר למחשבון אולם
                        </span>
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          updateExpense(item.id, { name: e.target.value })
                        }
                        aria-label={`תיאור שירות ${item.name}`}
                        className="w-full rounded-xl border border-slate-200/80 bg-[#FAF9F6] px-3 py-2 font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>

                  {!isVenue && (
                    <button
                      type="button"
                      onClick={() => deleteExpense(item.id)}
                      aria-label={`מחיקת סעיף ${item.name}`}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Category + Qty + Price */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      קטגוריה
                    </label>
                    <select
                      value={item.category}
                      disabled={isVenue}
                      onChange={(e) =>
                        updateExpense(item.id, {
                          category: e.target.value as ExpenseCategory,
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 font-medium text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none disabled:opacity-70"
                    >
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      כמות
                    </label>
                    {isVenue ? (
                      <div className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#B8956A]/10 text-sm font-bold text-[#8C6D46]">
                        {qty} מנות
                      </div>
                    ) : (
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={item.quantity}
                        onChange={(e) =>
                          updateExpense(item.id, {
                            quantity: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        dir="ltr"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-center font-bold text-slate-800 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      מחיר ליחידה (₪)
                    </label>
                    {isVenue ? (
                      <div className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#B8956A]/10 text-sm font-bold text-[#8C6D46]">
                        {formatILS(unitPrice)}
                      </div>
                    ) : (
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={50}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateExpense(item.id, {
                            unitPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        dir="ltr"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-center font-bold text-slate-800 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                {hasVendorDiff && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-800">
                    <span className="flex items-center gap-1.5 font-medium">
                      <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
                      במעקב ספקים סגור על {formatILS(vendorSum)}
                    </span>
                    {!isVenue && (
                      <button
                        type="button"
                        onClick={() =>
                          updateExpense(item.id, {
                            quantity: 1,
                            unitPrice: vendorSum,
                          })
                        }
                        className="font-bold underline cursor-pointer"
                      >
                        עדכן תקציב
                      </button>
                    )}
                  </div>
                )}

                {/* Card Footer Summary */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-500">
                    עלות לאורח:{' '}
                    <strong className="text-slate-700">
                      {formatILS(perGuest)}
                    </strong>
                  </span>
                  <span className="text-base font-extrabold text-slate-900">
                    {formatILS(rowTotal)}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {/* Mobile Totals Summary Card */}
        <div className="rounded-2xl border-2 border-[#E8E4DC] bg-[#FAF9F6] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-600">
              סה״כ הוצאות פעילות
            </div>
            <div className="text-xs text-[#8C6D46] font-semibold mt-0.5">
              {formatILS(metrics.avgCostPerGuest)} ממוצע לאורח
            </div>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {formatILS(metrics.totalExpenses)}
          </div>
        </div>
      </div>

      {/* Desktop Expenses Table */}
      <div className="hidden md:block rounded-2xl border border-[#E8E4DC] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] bg-[#FAF9F6] text-xs font-bold text-slate-500">
                <th className="py-3.5 px-3 text-center w-12">פעיל</th>
                <th className="py-3.5 px-3 min-w-[200px]">תיאור שירות</th>
                <th className="py-3.5 px-3 min-w-[140px]">קטגוריה</th>
                <th className="py-3.5 px-3 w-24 text-center">כמות</th>
                <th className="py-3.5 px-3 w-36 text-center">מחיר ליחידה (₪)</th>
                <th className="py-3.5 px-3 w-28 text-left">עלות לאורח</th>
                <th className="py-3.5 px-3 w-32 text-left">סה״כ</th>
                <th className="py-3.5 px-3 w-12 text-center no-print"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <div className="text-sm font-bold text-slate-700">
                      אין עדיין הוצאות בקטגוריה &quot;{selectedCategory}&quot;
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      אפשר להוסיף סעיף חדש בקליק אחד או לעבור לתצוגת &quot;הכל&quot;
                    </p>
                    <button
                      type="button"
                      onClick={addExpense}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white hover:bg-[#9E7C53] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      הוסף הוצאה לקטגוריה זו
                    </button>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((item) => {
                const isVenue = Boolean(item.isVenue);
                const qty = isVenue ? metrics.effectivePlates : item.quantity;
                const unitPrice = isVenue ? venue.pricePerPlate : item.unitPrice;
                const rowTotal = getExpenseRowTotal(item, metrics.venueTotal);
                const perGuest = totalGuests > 0 ? rowTotal / totalGuests : 0;
                const vendorSum = vendorTotalsByExpenseId[item.id];
                const hasVendorDiff =
                  vendorSum !== undefined &&
                  vendorSum > 0 &&
                  Math.round(vendorSum) !== Math.round(rowTotal);

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      !item.active
                        ? 'bg-slate-50/70 opacity-55'
                        : isVenue
                          ? 'bg-[#FDFBF7]/70'
                          : 'hover:bg-[#FAF9F6]/60'
                    }`}
                  >
                    {/* Active Checkbox */}
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(e) =>
                          updateExpense(item.id, { active: e.target.checked })
                        }
                        aria-label={`הכלל ${item.name}`}
                        className="h-4 w-4 rounded border-slate-300 accent-[#B8956A] cursor-pointer"
                      />
                    </td>

                    {/* Name */}
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col gap-1">
                        {isVenue ? (
                          <div className="flex items-center gap-2 font-bold text-slate-900">
                            <span>{item.name}</span>
                            <span className="rounded-full bg-[#B8956A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8C6D46]">
                              מקושר למחשבון אולם
                            </span>
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              updateExpense(item.id, { name: e.target.value })
                            }
                            className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 font-medium text-slate-800 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                          />
                        )}

                        {(item.id === 'exp-alcohol' || item.name.includes('שתייה חריפה')) && (
                          <button
                            type="button"
                            onClick={onOpenAlcoholCalculator}
                            className="inline-flex items-center gap-1 self-start px-2 text-[11px] font-bold text-[#84643E] hover:underline cursor-pointer no-print"
                          >
                            <Wine className="h-3 w-3" />
                            חשב כמויות במחשבון אלכוהול
                          </button>
                        )}

                        {hasVendorDiff && (
                          <div className="flex items-center gap-1.5 text-[11px] text-amber-700 px-2">
                            <ArrowLeftRight className="h-3 w-3 shrink-0" />
                            <span>
                              במעקב ספקים סגור על {formatILS(vendorSum)}
                            </span>
                            {!isVenue && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateExpense(item.id, {
                                    quantity: 1,
                                    unitPrice: vendorSum,
                                  })
                                }
                                className="underline font-bold hover:text-amber-900 cursor-pointer no-print"
                              >
                                עדכן תקציב
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3">
                      <select
                        value={item.category}
                        disabled={isVenue}
                        onChange={(e) =>
                          updateExpense(item.id, {
                            category: e.target.value as ExpenseCategory,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1 text-xs font-medium text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none disabled:opacity-70"
                      >
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Quantity */}
                    <td className="py-2.5 px-3 text-center">
                      {isVenue ? (
                        <span className="inline-block rounded-lg bg-[#B8956A]/10 px-2.5 py-1 text-xs font-bold text-[#8C6D46]">
                          {qty}
                        </span>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          value={item.quantity}
                          onChange={(e) =>
                            updateExpense(item.id, {
                              quantity: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1 text-center text-xs font-semibold text-slate-800 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* Unit Price */}
                    <td className="py-2.5 px-3 text-center">
                      {isVenue ? (
                        <span className="text-xs font-bold text-slate-700">
                          {formatILS(unitPrice)}
                        </span>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateExpense(item.id, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-28 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-center text-xs font-bold text-slate-800 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* Cost per guest */}
                    <td className="py-2.5 px-3 text-left text-xs font-medium text-slate-500 whitespace-nowrap">
                      {formatILS(perGuest)}
                    </td>

                    {/* Row Total */}
                    <td className="py-2.5 px-3 text-left text-sm font-bold text-slate-900 whitespace-nowrap">
                      {formatILS(rowTotal)}
                    </td>

                    {/* Delete */}
                    <td className="py-2.5 px-3 text-center no-print">
                      {!isVenue && (
                        <button
                          type="button"
                          onClick={() => deleteExpense(item.id)}
                          title="מחיקת סעיף"
                          aria-label={`מחיקת סעיף ${item.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>

            {/* Footer Totals Row */}
            <tfoot>
              <tr className="border-t-2 border-[#E8E4DC] bg-[#FAF9F6] font-extrabold text-slate-900">
                <td colSpan={5} className="py-3.5 px-4 text-sm">
                  סה״כ הוצאות פעילות{' '}
                  {selectedCategory !== 'הכל' && (
                    <span className="text-xs font-medium text-slate-500">
                      (סיכום כללי לכל הקטגוריות)
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-3 text-left text-xs sm:text-sm text-[#8C6D46] whitespace-nowrap">
                  <div>{formatILS(metrics.avgCostPerGuest)}</div>
                  <div className="text-[10px] font-medium text-slate-400">
                    עלות לאורח
                  </div>
                </td>
                <td className="py-3.5 px-3 text-left text-base text-slate-900 whitespace-nowrap">
                  {formatILS(metrics.totalExpenses)}
                </td>
                <td className="no-print"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Category Donut Chart + Breakdown */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 sm:p-6 shadow-xs print-break-inside-avoid">
        <div className="flex items-center gap-2 mb-4">
          <PieChartIcon className="h-4 w-4 text-[#B8956A]" />
          <h3 className="text-base font-bold text-slate-900">
            התפלגות תקציב לפי קטגוריות
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={2.5}
                >
                  {categoryChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [formatILS(value), 'סכום']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8E4DC',
                    fontFamily: 'Heebo, sans-serif',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="md:col-span-7 space-y-2.5">
            {categoryChartData.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between rounded-xl border border-[#EFECE5] bg-[#FAF9F6] px-4 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm font-semibold text-slate-800">
                    {cat.name}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-semibold text-slate-500">
                    {cat.percent.toFixed(1)}%
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 min-w-[90px] text-left">
                    {formatILS(cat.value)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
