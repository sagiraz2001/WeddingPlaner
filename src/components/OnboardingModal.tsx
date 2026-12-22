import React from 'react';
import {
  CloudUpload,
  Heart,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    number: '1',
    title: 'משחקים עם המספרים',
    description:
      'מזיזים את הסליידרים או מקלידים ידנית את כמות האורחים, המתנות וההוצאות ורואים מיד רווח/הפסד ונקודת איזון.',
    icon: SlidersHorizontal,
    accent: 'bg-[#B8956A]/15 text-[#8C6D46]',
  },
  {
    number: '2',
    title: 'שומרים בענן בקליק',
    description:
      "לוחצים על 'שמור בענן', בוחרים קוד PIN של 4 ספרות ומקבלים קוד חתונה וקישור שאפשר לשלוח לבן/בת הזוג בוואטסאפ.",
    icon: CloudUpload,
    accent: 'bg-[#6F8A72]/15 text-[#4E6B51]',
  },
  {
    number: '3',
    title: 'מתחברים מכל מכשיר',
    description:
      "נכנסים מהטלפון או מהמחשב, לוחצים 'טען תקציב קיים', מזינים את הקוד וה-PIN וממשיכים מאותה נקודה בסנכרון חי.",
    icon: Smartphone,
    accent: 'bg-sky-50 text-sky-700',
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center bg-slate-900/45 backdrop-blur-xs px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        className="w-full max-w-lg rounded-3xl border border-[#E8E4DC] bg-white p-5 sm:p-7 shadow-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8956A] to-[#9B7A52] text-white shadow-sm">
              <Heart className="h-6 w-6 fill-white/25" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C6D46] bg-[#B8956A]/12 rounded-full px-2.5 py-0.5">
                <Sparkles className="h-3 w-3" />
                מזל טוב! מתחילים לתכנן ברוגע
              </span>
              <h2
                id="onboarding-title"
                className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1"
              >
                איך עובד מתכנן תקציב החתונה?
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          הכל מוכן עבורכם עם מחירי שוק ממוצעים לחתונה בישראל — פשוט מתאימים
          לנתונים שלכם ב-3 צעדים פשוטים:
        </p>

        {/* 3 Visual Steps */}
        <div className="mt-5 space-y-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="flex items-start gap-3.5 rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-4 transition-colors hover:border-[#B8956A]/35"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white border border-[#E8E4DC] text-[11px] font-extrabold text-slate-700">
                      {step.number}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <p className="text-[11px] text-slate-400 text-center sm:text-right">
            ניתן לפתוח מדריך זה בכל רגע דרך כפתור &quot;איך זה עובד?&quot; בראש העמוד
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] rounded-xl bg-[#2C3531] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-slate-800 cursor-pointer"
          >
            מעולה, בואו נתחיל!
          </button>
        </div>
      </div>
    </div>
  );
};
