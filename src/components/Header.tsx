import React, { useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Download,
  Edit3,
  FileJson,
  Heart,
  HelpCircle,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Printer,
  RotateCcw,
  Share2,
  Upload,
} from 'lucide-react';
import { getDaysUntilWedding } from '../utils/calculations';
import { CloudSession } from '../utils/cloudSync';

interface HeaderProps {
  coupleNames: string;
  weddingDate: string;
  onCoupleNamesChange: (names: string) => void;
  onWeddingDateChange: (date: string) => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onPrint: () => void;
  onResetDefault: () => void;
  onResetBlank: () => void;
  saveStatus: 'saved' | 'saving';
  cloudSession: CloudSession | null;
  cloudSyncStatus: 'local' | 'syncing' | 'synced' | 'error';
  onOpenCreateCloud: () => void;
  onOpenLoadCloud: () => void;
  onOpenShareCloud: () => void;
  onDisconnectCloud: () => void;
  onOpenOnboarding: () => void;
  onCopyWhatsAppSummary: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  coupleNames,
  weddingDate,
  onCoupleNamesChange,
  onWeddingDateChange,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onPrint,
  onResetDefault,
  onResetBlank,
  saveStatus,
  cloudSession,
  cloudSyncStatus,
  onOpenCreateCloud,
  onOpenLoadCloud,
  onOpenShareCloud,
  onDisconnectCloud,
  onOpenOnboarding,
  onCopyWhatsAppSummary,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const daysUntil = getDaysUntilWedding(weddingDate);

  const renderCountdownBadge = () => {
    if (daysUntil === null) return null;
    if (daysUntil < 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
          <Heart className="w-3 h-3 fill-emerald-500 text-emerald-500" />
          מזל טוב! האירוע התקיים
        </span>
      );
    }
    if (daysUntil === 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 whitespace-nowrap">
          <Heart className="w-3 h-3 fill-amber-500 text-amber-500" />
          היום היום הגדול!
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#B8956A]/12 border border-[#B8956A]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#8A6A42] whitespace-nowrap">
        עוד {daysUntil.toLocaleString('he-IL')} ימים
      </span>
    );
  };

  const renderSyncStatusPill = () => {
    if (cloudSession) {
      if (cloudSyncStatus === 'syncing' || saveStatus === 'saving') {
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 no-print whitespace-nowrap">
            <Cloud className="h-3 w-3 animate-pulse" />
            שומר...
          </span>
        );
      }
      if (cloudSyncStatus === 'error') {
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 no-print whitespace-nowrap">
            <CloudOff className="h-3 w-3" />
            שגיאת סנכרון ({cloudSession.weddingCode})
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 no-print whitespace-nowrap">
          <Cloud className="h-3 w-3" />
          <span>מסונכרן בענן ({cloudSession.weddingCode}) ✓</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 no-print whitespace-nowrap">
        <Check className="h-3 w-3 text-emerald-600" />
        <span>{saveStatus === 'saving' ? 'שומר...' : 'שמירה מקומית בלבד'}</span>
      </span>
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = '';
    }
    setShowToolsMenu(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E4DC] bg-white/95 backdrop-blur-md shadow-2xs pt-[env(safe-area-inset-top)]">
      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand + Editable Couple Names + Date + Status */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8956A] to-[#9B7A52] text-white shadow-sm">
                <Heart className="h-5 w-5 fill-white/25" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isEditingName ? (
                    <input
                      type="text"
                      autoFocus
                      value={coupleNames}
                      onChange={(e) => onCoupleNamesChange(e.target.value)}
                      onBlur={() => {
                        if (!coupleNames.trim()) onCoupleNamesChange('החתונה שלנו');
                        setIsEditingName(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (!coupleNames.trim()) onCoupleNamesChange('החתונה שלנו');
                          setIsEditingName(false);
                        }
                      }}
                      placeholder="החתונה שלנו"
                      className="w-44 sm:w-56 rounded-lg border border-[#B8956A] bg-[#FAF9F6] px-2.5 py-0.5 text-base sm:text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#B8956A]/25"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingName(true)}
                      title="לחצו לעריכת שם האירוע"
                      className="group inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-right transition-colors hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate max-w-[200px] sm:max-w-[260px]">
                        {coupleNames || 'החתונה שלנו'}
                      </h1>
                      <Edit3 className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-[#B8956A] no-print" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  {renderSyncStatusPill()}
                  {renderCountdownBadge()}
                </div>
              </div>
            </div>

            {/* Clear, Clickable Wedding Date Pill (single icon, exact vertical centering, clear label & empty state) */}
            <div
              title="לחצו לבחירת או שינוי תאריך החתונה"
              onClick={openDatePicker}
              className="relative inline-flex h-11 sm:h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 text-xs font-medium text-slate-600 transition-all hover:border-[#B8956A] hover:bg-white hover:shadow-2xs focus-within:border-[#B8956A] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#B8956A]/20 cursor-pointer select-none"
            >
              <Calendar
                className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#B8956A] shrink-0"
                aria-hidden="true"
              />
              {formattedDate ? (
                <span className="inline-flex items-center gap-1 leading-none whitespace-nowrap">
                  <span className="text-slate-500 font-medium">תאריך חתונה:</span>
                  <span dir="ltr" className="font-bold text-slate-800">
                    {formattedDate}
                  </span>
                </span>
              ) : (
                <span className="font-semibold text-[#84643E] leading-none whitespace-nowrap">
                  בחרו תאריך חתונה
                </span>
              )}
              <input
                ref={dateInputRef}
                type="date"
                value={weddingDate}
                onChange={(e) => onWeddingDateChange(e.target.value)}
                onClick={(e) => {
                  e.stopPropagation();
                  openDatePicker();
                }}
                aria-label="תאריך חתונה"
                className="wedding-date-input absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base sm:text-xs"
              />
            </div>
          </div>

          {/* Primary Actions + Clean Secondary Tools Menu */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* Primary Cloud Actions */}
            {cloudSession ? (
              <>
                <button
                  type="button"
                  onClick={onOpenShareCloud}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl bg-[#6F8A72] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#5B745E] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>שתף קוד</span>
                </button>
                <button
                  type="button"
                  onClick={onDisconnectCloud}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-rose-300 hover:text-rose-700 hover:bg-rose-50/50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>התנתק</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenCreateCloud}
                  className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#B8956A] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#9E7C53] cursor-pointer whitespace-nowrap"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  <span>שמור בענן</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLoadCloud}
                  className="inline-flex min-h-[44px] sm:min-h-0 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#B8956A]/45 bg-[#FDFBF7] px-3.5 py-2 text-xs font-bold text-[#84643E] shadow-2xs transition-all hover:border-[#B8956A] hover:bg-[#B8956A]/10 cursor-pointer whitespace-nowrap"
                >
                  <CloudDownload className="h-3.5 w-3.5" />
                  <span>טען תקציב</span>
                </button>
              </>
            )}

            {/* One-Click Copy WhatsApp Summary */}
            <button
              type="button"
              onClick={onCopyWhatsAppSummary}
              title="העתק סיכום תקציב מעוצב להדבקה בוואטסאפ"
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-800 shadow-2xs transition-all hover:bg-emerald-100/80 hover:border-emerald-300 cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-emerald-600 shrink-0" />
              <span className="hidden sm:inline">העתק סיכום לוואטסאפ</span>
              <span className="sm:hidden">וואטסאפ</span>
            </button>

            {/* Permanent "?" How it works button */}
            <button
              type="button"
              onClick={onOpenOnboarding}
              title="איך זה עובד? מדריך קצר"
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-[#B8956A] hover:text-[#84643E] hover:bg-[#FAF9F6] cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#B8956A]" />
              <span className="hidden xs:inline sm:inline">איך זה עובד?</span>
              <span className="xs:hidden sm:hidden">עזרה</span>
            </button>

            {/* Grouped Secondary Actions Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowToolsMenu((p) => !p)}
                aria-expanded={showToolsMenu}
                aria-label="כלים נוספים"
                className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:bg-[#FAF9F6] hover:text-slate-900 cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">כלים נוספים</span>
                <ChevronDown className="h-3.5 w-3.5 hidden sm:inline text-slate-400" />
              </button>

              {showToolsMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowToolsMenu(false)}
                  />
                  <div className="fixed inset-x-4 top-[132px] sm:inset-x-auto sm:top-auto sm:absolute sm:left-0 sm:mt-2 z-30 sm:w-60 rounded-2xl border border-[#E8E4DC] bg-white p-1.5 shadow-xl">
                    <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400">
                      ייצוא, שיתוף והדפסה
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onCopyWhatsAppSummary();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      <span>העתק סיכום לוואטסאפ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportCSV();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#B8956A]" />
                      <span>ייצוא ל-Excel (CSV)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPrint();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <Printer className="h-4 w-4 text-slate-500" />
                      <span>הדפסה / שמירה כ-PDF</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />
                    <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400">
                      קובץ גיבוי מקומי
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onExportJSON();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <FileJson className="h-4 w-4 text-[#B8956A]" />
                      <span>הורדת גיבוי (JSON)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <Upload className="h-4 w-4 text-[#6F8A72]" />
                      <span>טעינת קובץ גיבוי</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />
                    <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400">
                      איפוס נתונים
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefault();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 text-slate-500" />
                      <span>שחזור נתוני ברירת מחדל</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetBlank();
                        setShowToolsMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 text-rose-500" />
                      <span>התחלה מטופס ריק</span>
                    </button>
                  </div>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
