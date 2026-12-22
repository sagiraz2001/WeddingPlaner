import React, { useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Download,
  Edit3,
  FileJson,
  Heart,
  LogOut,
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
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [showResetMenu, setShowResetMenu] = useState(false);
  const [showBackupMenu, setShowBackupMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const daysUntil = getDaysUntilWedding(weddingDate);

  const renderCountdownBadge = () => {
    if (daysUntil === null) return null;
    if (daysUntil < 0) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Heart className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
          מזל טוב! האירוע התקיים
        </span>
      );
    }
    if (daysUntil === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
          <Heart className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
          היום היום הגדול! מזל טוב!
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8956A]/12 border border-[#B8956A]/25 px-3 py-1 text-xs font-semibold text-[#8A6A42]">
        <Calendar className="w-3.5 h-3.5" />
        עוד {daysUntil.toLocaleString('he-IL')} ימים לחתונה
      </span>
    );
  };

  const renderSyncStatusPill = () => {
    if (cloudSession) {
      if (cloudSyncStatus === 'syncing' || saveStatus === 'saving') {
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 no-print">
            <Cloud className="h-3 w-3 animate-pulse" />
            שומר...
          </span>
        );
      }
      if (cloudSyncStatus === 'error') {
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 no-print">
            <CloudOff className="h-3 w-3" />
            שגיאת סנכרון ({cloudSession.weddingCode})
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 no-print">
          <Cloud className="h-3 w-3" />
          <span>מסונכרן בענן ({cloudSession.weddingCode}) ✓</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 no-print">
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
    setShowBackupMenu(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E4DC] bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Brand + Editable Couple Names + Date + Status */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8956A] to-[#9B7A52] text-white shadow-sm">
                <Heart className="h-5 w-5 fill-white/25" />
              </div>

              <div>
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
                      className="rounded-lg border border-[#B8956A] bg-[#FAF9F6] px-2.5 py-0.5 text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#B8956A]/25"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingName(true)}
                      title="לחצו לעריכת שם האירוע"
                      className="group inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-right transition-colors hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
                        {coupleNames || 'החתונה שלנו'}
                      </h1>
                      <Edit3 className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-[#B8956A] no-print" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                  <span>מתכנן תקציב חתונה</span>
                  {renderSyncStatusPill()}
                </div>
              </div>
            </div>

            {/* Wedding Date Picker & Countdown */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-[#B8956A]/50 transition-colors">
                <Calendar className="h-3.5 w-3.5 text-[#B8956A]" />
                <span className="hidden sm:inline">תאריך:</span>
                <input
                  type="date"
                  value={weddingDate}
                  onChange={(e) => onWeddingDateChange(e.target.value)}
                  aria-label="תאריך החתונה"
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                />
              </label>
              {renderCountdownBadge()}
            </div>
          </div>

          {/* Action Buttons: Cloud Sync + Export/Print/Reset */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* Cloud Sync Controls */}
            {cloudSession ? (
              <>
                <button
                  type="button"
                  onClick={onOpenShareCloud}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6F8A72] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#5B745E] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>שתף קוד</span>
                </button>
                <button
                  type="button"
                  onClick={onDisconnectCloud}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-rose-300 hover:text-rose-700 hover:bg-rose-50/50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>התנתק מתקציב זה</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenCreateCloud}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B8956A] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#9E7C53] cursor-pointer"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  <span>שמור בענן (צור קוד)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLoadCloud}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8956A]/45 bg-[#FDFBF7] px-3 py-1.5 text-xs font-bold text-[#8C6D46] shadow-2xs transition-all hover:border-[#B8956A] hover:bg-[#B8956A]/10 cursor-pointer"
                >
                  <CloudDownload className="h-3.5 w-3.5" />
                  <span>טען תקציב קיים</span>
                </button>
              </>
            )}

            <span className="hidden sm:inline-block h-5 w-px bg-slate-200 mx-0.5" />

            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-[#B8956A] hover:text-[#8C6D46] hover:bg-[#FAF9F6] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Excel</span>
            </button>

            {/* JSON Backup Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowBackupMenu((p) => !p);
                  setShowResetMenu(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-[#B8956A] hover:text-[#8C6D46] hover:bg-[#FAF9F6] cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5" />
                <span>גיבוי</span>
              </button>

              {showBackupMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowBackupMenu(false)}
                  />
                  <div className="absolute left-0 mt-1.5 z-20 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        onExportJSON();
                        setShowBackupMenu(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-xs font-medium text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-[#B8956A]" />
                      הורדת קובץ גיבוי (JSON)
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-xs font-medium text-slate-700 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#6F8A72]" />
                      טעינת גיבוי ממכשיר אחר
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

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-[#B8956A] hover:text-[#8C6D46] hover:bg-[#FAF9F6] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>PDF</span>
            </button>

            {/* Reset Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowResetMenu((p) => !p);
                  setShowBackupMenu(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-rose-300 hover:text-rose-700 hover:bg-rose-50/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>איפוס</span>
              </button>

              {showResetMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowResetMenu(false)}
                  />
                  <div className="absolute left-0 mt-1.5 z-20 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefault();
                        setShowResetMenu(false);
                      }}
                      className="flex w-full flex-col rounded-lg px-3 py-2 text-right hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-slate-800">
                        איפוס לנתוני ברירת מחדל
                      </span>
                      <span className="text-[11px] text-slate-500">
                        שחזור כל הסעיפים והמחירים לדוגמה
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetBlank();
                        setShowResetMenu(false);
                      }}
                      className="flex w-full flex-col rounded-lg px-3 py-2 text-right hover:bg-rose-50 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-rose-700">
                        התחלה מטופס ריק
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ניקוי ספקים והשארת סעיף אולם בלבד
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
