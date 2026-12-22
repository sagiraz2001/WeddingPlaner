import React, { useMemo } from 'react';
import {
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wine,
} from 'lucide-react';
import { PARTY_INTENSITY_PRESETS } from '../data/defaults';
import { AlcoholDrinkItem, AlcoholState, PartyIntensity } from '../types';
import { formatILS } from '../utils/calculations';
import { DualInput } from './DualInput';

interface AlcoholTabProps {
  totalGuests: number;
  alcohol: AlcoholState;
  currentBudgetAlcoholPrice: number;
  onAlcoholChange: (alcohol: AlcoholState) => void;
  onSyncToExpenses: (totalAlcoholCost: number) => void;
}

export function getRecommendedQty(
  item: AlcoholDrinkItem,
  totalGuests: number,
  drinkersPercent: number,
  intensity: PartyIntensity
): number {
  const effectiveDrinkers = Math.max(0, totalGuests) * (drinkersPercent / 100);
  const multiplier = PARTY_INTENSITY_PRESETS[intensity].multiplier;
  const raw = (effectiveDrinkers / 100) * item.bottlesPer100Drinkers * multiplier;
  return Math.max(1, Math.ceil(raw));
}

export const AlcoholTab: React.FC<AlcoholTabProps> = ({
  totalGuests,
  alcohol,
  currentBudgetAlcoholPrice,
  onAlcoholChange,
  onSyncToExpenses,
}) => {
  const estimatedDrinkers = Math.round(
    Math.max(0, totalGuests) * (alcohol.drinkersPercent / 100)
  );

  const computedItems = useMemo(() => {
    return alcohol.items.map((item) => {
      const recommended = getRecommendedQty(
        item,
        totalGuests,
        alcohol.drinkersPercent,
        alcohol.intensity
      );
      const effectiveQty =
        item.customQuantity !== null ? item.customQuantity : recommended;
      const lineTotal = effectiveQty * Math.max(0, item.pricePerUnit);
      return { item, recommended, effectiveQty, lineTotal };
    });
  }, [alcohol, totalGuests]);

  const totalAlcoholCost = useMemo(
    () => computedItems.reduce((sum, x) => sum + x.lineTotal, 0),
    [computedItems]
  );

  const totalBottles = useMemo(
    () => computedItems.reduce((sum, x) => sum + x.effectiveQty, 0),
    [computedItems]
  );

  const setIntensity = (intensity: PartyIntensity) => {
    const preset = PARTY_INTENSITY_PRESETS[intensity];
    onAlcoholChange({
      ...alcohol,
      intensity,
      drinkersPercent: preset.drinkersPercent,
    });
  };

  const updateItem = (id: string, patch: Partial<AlcoholDrinkItem>) => {
    onAlcoholChange({
      ...alcohol,
      items: alcohol.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const resetAllCustomQuantities = () => {
    onAlcoholChange({
      ...alcohol,
      items: alcohol.items.map((it) => ({ ...it, customQuantity: null })),
    });
  };

  const hasCustomQty = alcohol.items.some((i) => i.customQuantity !== null);

  return (
    <div className="space-y-6">
      {/* Top Controls Card */}
      <div className="rounded-2xl border-2 border-[#B8956A]/35 bg-gradient-to-br from-[#FDFBF7] to-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#EFECE5] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#B8956A]/15 text-[#8C6D46]">
              <Wine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                מחשבון אלכוהול אוטומטי לחתונה
              </h2>
              <p className="text-xs text-slate-500">
                מחושב אוטומטית לפי{' '}
                <strong>{totalGuests.toLocaleString('he-IL')} מוזמנים</strong>{' '}
                מהסימולטור ({estimatedDrinkers.toLocaleString('he-IL')} שותים משוערים)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-white border border-[#E8E4DC] px-4 py-2 text-left">
              <div className="text-[11px] font-medium text-slate-500">
                סה״כ משוער ({totalBottles} יחידות)
              </div>
              <div className="text-xl font-extrabold text-[#8C6D46]">
                {formatILS(totalAlcoholCost)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSyncToExpenses(totalAlcoholCost)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2C3531] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#D8B98E]" />
              <span>עדכן בסעיף שתייה חריפה בתקציב</span>
            </button>
          </div>
        </div>

        {/* Party Style Selector + Drinkers % Slider */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-[#B8956A]" />
              <span>סגנון מסיבה:</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(PARTY_INTENSITY_PRESETS) as PartyIntensity[]).map(
                (key) => {
                  const preset = PARTY_INTENSITY_PRESETS[key];
                  const active = alcohol.intensity === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setIntensity(key)}
                      className={`min-h-[52px] rounded-xl border px-2.5 py-2 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#B8956A] bg-[#B8956A]/12 text-[#7A5C38] ring-1 ring-[#B8956A]/30'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#B8956A]/50'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-bold">{preset.label}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5 hidden sm:block">
                        {preset.drinkersPercent}% שותים
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <DualInput
              label="אחוז שותים מכלל האורחים"
              value={alcohol.drinkersPercent}
              onChange={(val) =>
                onAlcoholChange({ ...alcohol, drinkersPercent: Math.min(100, val) })
              }
              min={20}
              max={100}
              step={5}
              unit="%"
              accentColor="sage"
              badge={`${estimatedDrinkers} אורחים שותים`}
            />
          </div>
        </div>

        {currentBudgetAlcoholPrice !== totalAlcoholCost && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
            <span>
              בסעיף &quot;שתייה חריפה לבר&quot; בטבלת ההוצאות מופיע כרגע{' '}
              <strong>{formatILS(currentBudgetAlcoholPrice)}</strong> (פער של{' '}
              {formatILS(totalAlcoholCost - currentBudgetAlcoholPrice)}).
            </span>
            {hasCustomQty && (
              <button
                type="button"
                onClick={resetAllCustomQuantities}
                className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" /> אפס כמויות להמלצה אוטומטית
              </button>
            )}
          </div>
        )}
      </div>

      {/* Drinks Grid (Clean Cards on Mobile & Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {computedItems.map(({ item, recommended, effectiveQty, lineTotal }) => {
          const isCustom = item.customQuantity !== null;
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {item.unitLabel} • מומלץ:{' '}
                    <strong className="text-[#84643E]">{recommended}</strong>
                  </p>
                </div>

                <div className="text-left">
                  <div className="text-base font-extrabold text-slate-900">
                    {formatILS(lineTotal)}
                  </div>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { customQuantity: null })}
                      className="text-[11px] font-semibold text-[#84643E] underline cursor-pointer"
                    >
                      חזור ל-{recommended}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    כמות
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={effectiveQty}
                    onChange={(e) =>
                      updateItem(item.id, {
                        customQuantity: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    dir="ltr"
                    aria-label={`כמות ${item.name}`}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-center font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    מחיר ליחידה (₪)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={5}
                    value={item.pricePerUnit}
                    onChange={(e) =>
                      updateItem(item.id, {
                        pricePerUnit: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    dir="ltr"
                    aria-label={`מחיר ליחידה ${item.name}`}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-center font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
