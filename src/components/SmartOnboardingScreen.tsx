import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CloudDownload,
  FilePlus2,
  Heart,
  Sparkles,
} from 'lucide-react';
import { getDefaultWeddingDate } from '../data/defaults';
import { formatILS } from '../utils/calculations';
import { DualInput } from './DualInput';

export interface OnboardingValues {
  coupleNames: string;
  weddingDate: string;
  totalGuests: number;
  pricePerPlate: number;
}

interface SmartOnboardingScreenProps {
  onBuildWithDefaults: (values: OnboardingValues) => void;
  onStartBlank: (values: OnboardingValues) => void;
  onOpenLoadCloud: () => void;
}

export const SmartOnboardingScreen: React.FC<SmartOnboardingScreenProps> = ({
  onBuildWithDefaults,
  onStartBlank,
  onOpenLoadCloud,
}) => {
  const [coupleNames, setCoupleNames] = useState('');
  const [weddingDate, setWeddingDate] = useState(() => getDefaultWeddingDate());
  const [totalGuests, setTotalGuests] = useState(250);
  const [pricePerPlate, setPricePerPlate] = useState(235);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const openDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
      } else {
        el.focus();
      }
    } catch {
      el.focus();
    }
  };

  const formattedDate = weddingDate
    ? weddingDate.split('-').reverse().join('/')
    : '';

  const getValues = (): OnboardingValues => ({
    coupleNames: coupleNames.trim() || 'החתונה שלנו',
    weddingDate,
    totalGuests: Math.max(1, totalGuests),
    pricePerPlate: Math.max(0, pricePerPlate),
  });

  const estimatedVenueTotal = Math.max(0, totalGuests) * Math.max(0, pricePerPlate);

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-slate-800 flex flex-col items-center justify-center px-4 py-6 sm:py-10 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-xl rounded-3xl border border-[#E8E4DC] bg-white p-5 sm:p-8 shadow-lg">
        {/* Header / Greeting */}
        <div className="text-center space-y-2.5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8956A] to-[#9B7A52] text-white shadow-sm">
            <Heart className="h-7 w-7 fill-white/25" />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#B8956A]/12 border border-[#B8956A]/20 px-3 py-1 text-xs font-bold text-[#84643E]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>מתכנן תקציב חתונה</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-snug">
            מזל טוב! בואו נבנה את תקציב החתונה שלכם ב-20 שניות
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
            הזינו 3 פרטים בסיסיים כדי לקבל תמונת מצב מותאמת אישית (אפשר לשנות הכל
            בכל שלב).
          </p>
        </div>

        {/* 3 Clean Onboarding Inputs */}
        <div className="mt-6 sm:mt-7 space-y-5">
          {/* Step 1: Couple Names + Estimated Date */}
          <div className="rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#84643E]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#B8956A] text-[11px] font-extrabold text-white">
                1
              </span>
              <span>מי מתחתנים ומתי?</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="onboarding-couple-names"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  שמות הזוג <span className="font-normal text-slate-400">(אופציונלי)</span>
                </label>
                <input
                  id="onboarding-couple-names"
                  type="text"
                  value={coupleNames}
                  onChange={(e) => setCoupleNames(e.target.value)}
                  placeholder="למשל: דני ומיכל"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-base sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#B8956A] focus:outline-none focus:ring-2 focus:ring-[#B8956A]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-wedding-date"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  תאריך משוער לחתונה
                </label>
                <div
                  title="לחצו לבחירת או שינוי תאריך החתונה"
                  onClick={openDatePicker}
                  className="relative flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 hover:border-[#B8956A] focus-within:border-[#B8956A] focus-within:ring-2 focus-within:ring-[#B8956A]/20 transition-all cursor-pointer select-none"
                >
                  <Calendar
                    className="h-4 w-4 text-[#B8956A] shrink-0"
                    aria-hidden="true"
                  />
                  {formattedDate ? (
                    <span dir="ltr" className="text-base sm:text-sm font-semibold text-slate-800 leading-none">
                      {formattedDate}
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-slate-400 leading-none">
                      בחרו תאריך חתונה
                    </span>
                  )}
                  <input
                    id="onboarding-wedding-date"
                    ref={dateInputRef}
                    type="date"
                    value={weddingDate}
                    onChange={(e) => setWeddingDate(e.target.value)}
                    onClick={(e) => {
                      e.stopPropagation();
                      openDatePicker();
                    }}
                    aria-label="תאריך משוער לחתונה"
                    className="wedding-date-input absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base sm:text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Estimated Guests */}
          <div className="rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#84643E] mb-2.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#B8956A] text-[11px] font-extrabold text-white">
                2
              </span>
              <span>הערכת אורחים</span>
            </div>
            <DualInput
              label="כמות מוזמנים משוערת"
              value={totalGuests}
              onChange={setTotalGuests}
              min={50}
              max={800}
              step={5}
              unit="אורחים"
            />
          </div>

          {/* Step 3: Estimated Price Per Plate */}
          <div className="rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4E6B51]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6F8A72] text-[11px] font-extrabold text-white">
                3
              </span>
              <span>הערכת מחיר באולם</span>
            </div>
            <DualInput
              label="מחיר מנה משוער באולם"
              value={pricePerPlate}
              onChange={setPricePerPlate}
              min={150}
              max={600}
              step={5}
              unit="₪"
              accentColor="sage"
            />
            <div className="flex items-center justify-between rounded-xl bg-white border border-[#E8E4DC] px-3.5 py-2 text-xs">
              <span className="text-slate-500">אומדן אולם ראשוני:</span>
              <span className="font-extrabold text-[#84643E]">
                {formatILS(estimatedVenueTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* 3 Clear Action Buttons */}
        <div className="mt-6 sm:mt-7 space-y-2.5">
          <button
            type="button"
            onClick={() => onBuildWithDefaults(getValues())}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#2C3531] px-5 py-3 text-sm sm:text-base font-bold text-white shadow-sm transition-all hover:bg-slate-800 cursor-pointer"
          >
            <span>בנה לי את התקציב</span>
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartBlank(getValues())}
            className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#E8E4DC] bg-[#FAF9F6] px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 transition-all hover:border-[#B8956A] hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4 text-[#B8956A]" />
            <span>התחל מתבנית ריקה (0 ₪)</span>
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={onOpenLoadCloud}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#84643E] transition-colors hover:bg-[#B8956A]/10 hover:text-[#6B4E2D] cursor-pointer"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              <span>כבר יש לנו קוד תקציב? טען תקציב שמור</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
