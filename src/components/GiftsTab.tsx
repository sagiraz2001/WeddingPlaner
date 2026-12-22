import React, { useMemo, useRef, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Gift,
  Landmark,
  Plus,
  Search,
  Smartphone,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { GIFT_DEPOSIT_STATUSES, GIFT_PAYMENT_METHODS } from '../data/defaults';
import {
  ComputedMetrics,
  GiftDepositStatus,
  GiftItem,
  GiftPaymentMethod,
} from '../types';
import { formatILS } from '../utils/calculations';
import {
  downloadExcelTemplate,
  exportGiftsToCSV,
  findBestHeader,
  ParsedSpreadsheet,
  parseSpreadsheetFile,
} from '../utils/spreadsheetImport';

interface GiftsTabProps {
  gifts: GiftItem[];
  metrics: ComputedMetrics;
  coupleNames: string;
  onGiftsChange: (gifts: GiftItem[]) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

function normalizePaymentMethod(raw: string): GiftPaymentMethod {
  const val = raw.trim();
  if (val.includes('צ') || val.toLowerCase().includes('check')) return 'צ׳ק';
  if (val.includes('ביט') || val.toLowerCase().includes('bit')) return 'ביט';
  if (val.includes('פייבוקס') || val.toLowerCase().includes('paybox')) return 'פייבוקס';
  if (val.includes('העברה') || val.toLowerCase().includes('bank')) return 'העברה בנקאית';
  return 'מזומן';
}

function normalizeDepositStatus(raw: string): GiftDepositStatus {
  const val = raw.trim();
  if (val.includes('הופקד') || val.includes('כן') || val.toLowerCase().includes('done')) {
    return 'הופקד';
  }
  return 'ממתין';
}

export const GiftsTab: React.FC<GiftsTabProps> = ({
  gifts,
  metrics,
  coupleNames,
  onGiftsChange,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<GiftPaymentMethod | 'הכל'>('הכל');
  const [statusFilter, setStatusFilter] = useState<GiftDepositStatus | 'הכל'>('הכל');

  // Import Modal State
  const [importData, setImportData] = useState<ParsedSpreadsheet | null>(null);
  const [colMap, setColMap] = useState({
    guestName: '',
    sideGroup: '',
    amount: '',
    paymentMethod: '',
    notes: '',
    depositStatus: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => {
    let actualTotal = 0;
    let cashTotal = 0;
    let checkTotal = 0;
    let bitPayboxTotal = 0;
    let bankTotal = 0;

    for (const g of gifts) {
      const amt = Math.max(0, g.amount);
      actualTotal += amt;
      if (g.paymentMethod === 'מזומן') cashTotal += amt;
      else if (g.paymentMethod === 'צ׳ק') checkTotal += amt;
      else if (g.paymentMethod === 'ביט' || g.paymentMethod === 'פייבוקס') bitPayboxTotal += amt;
      else if (g.paymentMethod === 'העברה בנקאית') bankTotal += amt;
    }

    const diffFromExpected = actualTotal - metrics.totalIncome;
    const realNetProfitLoss = actualTotal - metrics.totalExpenses;

    return {
      actualTotal,
      cashTotal,
      checkTotal,
      bitPayboxTotal,
      bankTotal,
      diffFromExpected,
      realNetProfitLoss,
    };
  }, [gifts, metrics.totalIncome, metrics.totalExpenses]);

  const filteredGifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gifts.filter((g) => {
      if (methodFilter !== 'הכל' && g.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'הכל' && g.depositStatus !== statusFilter) return false;
      if (q) {
        const hay = `${g.guestName} ${g.sideGroup} ${g.checkNumberOrNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gifts, search, methodFilter, statusFilter]);

  const addGift = () => {
    const newItem: GiftItem = {
      id: `gift-${Date.now()}`,
      guestName: '',
      sideGroup: '',
      amount: 0,
      paymentMethod: 'מזומן',
      checkNumberOrNotes: '',
      depositStatus: 'ממתין',
    };
    onGiftsChange([newItem, ...gifts]);
  };

  const updateGift = (id: string, patch: Partial<GiftItem>) => {
    onGiftsChange(gifts.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const deleteGift = (id: string) => {
    onGiftsChange(gifts.filter((g) => g.id !== id));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.rows.length === 0) {
        onNotify('הקובץ ריק או שלא נמצאו בו שורות לייבוא', 'error');
        return;
      }
      setColMap({
        guestName: findBestHeader(parsed.headers, ['שם', 'אורח', 'משפחה', 'name']) || parsed.headers[0] || '',
        sideGroup: findBestHeader(parsed.headers, ['צד', 'קבוצה', 'שיוך', 'side', 'group']),
        amount: findBestHeader(parsed.headers, ['סכום', 'מתנה', 'ש״ח', 'amount', 'sum']),
        paymentMethod: findBestHeader(parsed.headers, ['אמצעי', 'תשלום', 'סוג', 'method']),
        notes: findBestHeader(parsed.headers, ['צ׳ק', 'הערות', 'מספר', 'note']),
        depositStatus: findBestHeader(parsed.headers, ['סטטוס', 'הפקדה', 'status']),
      });
      setImportData(parsed);
    } catch {
      onNotify('לא הצלחנו לקרוא את הקובץ. ודאו שזהו קובץ Excel (.xlsx) או CSV תקין.', 'error');
    }
  };

  const confirmImport = () => {
    if (!importData) return;
    const imported: GiftItem[] = importData.rows
      .map((row, idx) => {
        const guestName = colMap.guestName ? row[colMap.guestName] || '' : '';
        const rawAmount = colMap.amount ? row[colMap.amount] || '0' : '0';
        const amount = Math.max(0, Number(String(rawAmount).replace(/[^\d.]/g, '')) || 0);
        return {
          id: `gift-imp-${Date.now()}-${idx}`,
          guestName: guestName || `אורח ${idx + 1}`,
          sideGroup: colMap.sideGroup ? row[colMap.sideGroup] || '' : '',
          amount,
          paymentMethod: colMap.paymentMethod
            ? normalizePaymentMethod(row[colMap.paymentMethod] || '')
            : 'מזומן',
          checkNumberOrNotes: colMap.notes ? row[colMap.notes] || '' : '',
          depositStatus: colMap.depositStatus
            ? normalizeDepositStatus(row[colMap.depositStatus] || '')
            : 'ממתין',
        };
      })
      .filter((item) => item.guestName.trim() !== '' || item.amount > 0);

    onGiftsChange([...imported, ...gifts]);
    setImportData(null);
    onNotify(`יובאו בהצלחה ${imported.length} מתנות מהקובץ!`);
  };

  const handleDownloadTemplate = () => {
    downloadExcelTemplate(
      'תבנית_מתנות_חתונה.xlsx',
      ['שם האורח / משפחה', 'צד / קבוצה', 'סכום', 'אמצעי תשלום', 'מספר צ׳ק / הערות', 'סטטוס הפקדה'],
      [
        ['משפחת כהן (דוגמה)', 'צד כלה - משפחה', 1200, 'צ׳ק', 'צ׳ק 4021', 'ממתין'],
        ['דני ויעל (דוגמה)', 'חברים', 800, 'ביט', 'התקבל בביט', 'הופקד'],
        ['רועי לוי (דוגמה)', 'עבודה', 450, 'מזומן', '', 'הופקד'],
      ]
    );
  };

  const isDiffPositive = summary.diffFromExpected >= 0;
  const isRealProfit = summary.realNetProfitLoss >= 0;

  return (
    <div className="space-y-6">
      {/* Expected vs. Actual Comparison Card */}
      <div className="rounded-2xl border-2 border-[#B8956A]/35 bg-gradient-to-br from-[#FDFBF7] to-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#EFECE5] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B8956A]/15 text-[#8C6D46]">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                צפי מול מציאות — מעקב מתנות בפועל
              </h2>
              <p className="text-xs text-slate-500">
                השוואה חיה בין ההכנסות שצפיתם בסימולטור לבין מה שהתקבל בפועל
              </p>
            </div>
          </div>
          <span className="inline-flex items-center self-start sm:self-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {gifts.length} מתנות רשומות
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-[#EFECE5] bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">צפי הכנסות (סימולטור)</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-extrabold text-slate-900">
              {formatILS(metrics.totalIncome)}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
            <div className="text-xs font-bold text-emerald-700">סה״כ התקבל בפועל</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-extrabold text-emerald-800">
              {formatILS(summary.actualTotal)}
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isDiffPositive
                ? 'border-emerald-200/80 bg-emerald-50/60'
                : 'border-rose-200/80 bg-rose-50/60'
            }`}
          >
            <div
              className={`text-xs font-bold flex items-center gap-1 ${
                isDiffPositive ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isDiffPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              פער מול הצפי
            </div>
            <div
              className={`mt-1.5 text-xl sm:text-2xl font-extrabold ${
                isDiffPositive ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isDiffPositive && summary.diffFromExpected > 0 ? '+' : ''}
              {formatILS(summary.diffFromExpected)}
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isRealProfit
                ? 'border-emerald-300/80 bg-gradient-to-br from-emerald-50 to-white'
                : 'border-rose-300/80 bg-gradient-to-br from-rose-50 to-white'
            }`}
          >
            <div className={`text-xs font-bold ${isRealProfit ? 'text-emerald-800' : 'text-rose-800'}`}>
              רווח / הפסד אמיתי (מתנות − הוצאות)
            </div>
            <div
              className={`mt-1.5 text-xl sm:text-2xl font-extrabold ${
                isRealProfit ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isRealProfit && summary.realNetProfitLoss > 0 ? '+' : ''}
              {formatILS(summary.realNetProfitLoss)}
            </div>
          </div>
        </div>

        {/* Breakdown by Payment Method */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <div className="flex items-center justify-between rounded-xl border border-[#EFECE5] bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Banknote className="h-4 w-4 text-emerald-600" /> מזומן
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900">
              {formatILS(summary.cashTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#EFECE5] bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <FileSpreadsheet className="h-4 w-4 text-[#B8956A]" /> צ׳ק
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900">
              {formatILS(summary.checkTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#EFECE5] bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Smartphone className="h-4 w-4 text-sky-600" /> ביט / פייבוקס
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900">
              {formatILS(summary.bitPayboxTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#EFECE5] bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Landmark className="h-4 w-4 text-indigo-600" /> העברה בנקאית
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900">
              {formatILS(summary.bankTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Search, Filters & Import/Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש לפי שם, קבוצה או הערה..."
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white pr-9 pl-3 py-1.5 text-base sm:text-xs font-medium text-slate-800 focus:border-[#B8956A] focus:outline-none"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as GiftPaymentMethod | 'הכל')}
            aria-label="סינון לפי אמצעי תשלום"
            className="min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-base sm:text-xs font-semibold text-slate-700 focus:border-[#B8956A] focus:outline-none"
          >
            <option value="הכל">כל אמצעי התשלום</option>
            {GIFT_PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as GiftDepositStatus | 'הכל')}
            aria-label="סינון לפי סטטוס הפקדה"
            className="min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-base sm:text-xs font-semibold text-slate-700 focus:border-[#B8956A] focus:outline-none"
          >
            <option value="הכל">כל סטטוסי ההפקדה</option>
            {GIFT_DEPOSIT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#B8956A]/45 bg-[#FDFBF7] px-3.5 py-2 text-xs font-bold text-[#84643E] hover:bg-[#B8956A]/10 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>ייבוא מקובץ (Excel / CSV)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#B8956A] cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#6F8A72]" />
            <span>תבנית</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportGiftsToCSV(gifts, coupleNames);
              onNotify('רשימת המתנות יוצאה ל-Excel (CSV) בהצלחה');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#B8956A] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>ייצוא</span>
          </button>

          <button
            type="button"
            onClick={addGift}
            className="inline-flex min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#9E7C53] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>הוסף מתנה</span>
          </button>
        </div>
      </div>

      {/* Mobile Gift Cards */}
      <div className="md:hidden space-y-3 no-print">
        {filteredGifts.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-8 text-center">
            <div className="text-sm font-bold text-slate-700">
              {gifts.length === 0
                ? 'עדיין לא נרשמו מתנות בפועל'
                : 'לא נמצאו מתנות התואמות לחיפוש'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {gifts.length === 0
                ? 'הוסיפו מתנות ידנית אחרי החתונה או ייבאו קובץ Excel/CSV בקליק אחד'
                : 'נסו לשנות את מילות החיפוש או הסינון'}
            </p>
            {gifts.length === 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={addGift}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> הוסף מתנה ראשונה
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#B8956A]/45 bg-[#FDFBF7] px-4 py-2 text-xs font-bold text-[#84643E] cursor-pointer"
                >
                  <Upload className="h-4 w-4" /> ייבוא מ-Excel
                </button>
              </div>
            )}
          </div>
        ) : (
          filteredGifts.map((g) => (
            <div
              key={`mob-gift-${g.id}`}
              className="rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start gap-2">
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={g.guestName}
                    placeholder="שם האורח / משפחה..."
                    onChange={(e) => updateGift(g.id, { guestName: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={g.sideGroup}
                    placeholder="צד / קבוצה (לדוגמה: חברים חתן)"
                    onChange={(e) => updateGift(g.id, { sideGroup: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => deleteGift(g.id)}
                  aria-label={`מחיקת מתנה ${g.guestName}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    סכום (₪)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={50}
                    value={g.amount}
                    onChange={(e) =>
                      updateGift(g.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                    }
                    dir="ltr"
                    className="w-full min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-center font-extrabold text-emerald-900 focus:border-emerald-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    אמצעי תשלום
                  </label>
                  <select
                    value={g.paymentMethod}
                    onChange={(e) =>
                      updateGift(g.id, { paymentMethod: e.target.value as GiftPaymentMethod })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-2.5 py-2 font-semibold text-slate-700 focus:border-[#B8956A] focus:outline-none"
                  >
                    {GIFT_PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={g.checkNumberOrNotes}
                  placeholder="מס׳ צ׳ק / הערות..."
                  onChange={(e) => updateGift(g.id, { checkNumberOrNotes: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                />
                <select
                  value={g.depositStatus}
                  onChange={(e) =>
                    updateGift(g.id, { depositStatus: e.target.value as GiftDepositStatus })
                  }
                  className={`w-full min-h-[44px] rounded-xl border px-2.5 py-2 font-bold focus:outline-none ${
                    g.depositStatus === 'הופקד'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {GIFT_DEPOSIT_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Gifts Table */}
      <div className="hidden md:block rounded-2xl border border-[#E8E4DC] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] bg-[#FAF9F6] text-xs font-bold text-slate-500">
                <th className="py-3.5 px-3 min-w-[180px]">שם האורח / משפחה</th>
                <th className="py-3.5 px-3 min-w-[150px]">צד / קבוצה</th>
                <th className="py-3.5 px-3 w-32 text-center">סכום (₪)</th>
                <th className="py-3.5 px-3 w-36">אמצעי תשלום</th>
                <th className="py-3.5 px-3 min-w-[170px]">מספר צ׳ק / הערות</th>
                <th className="py-3.5 px-3 w-32">סטטוס הפקדה</th>
                <th className="py-3.5 px-3 w-12 no-print"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredGifts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center">
                    <div className="text-sm font-bold text-slate-700">
                      {gifts.length === 0
                        ? 'עדיין לא נרשמו מתנות בפועל'
                        : 'לא נמצאו מתנות התואמות לחיפוש'}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      הוסיפו מתנות ידנית או ייבאו קובץ Excel / CSV קיים בלחיצת כפתור
                    </p>
                  </td>
                </tr>
              ) : (
                filteredGifts.map((g) => (
                  <tr key={g.id} className="hover:bg-[#FAF9F6]/60 transition-colors">
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={g.guestName}
                        placeholder="שם האורח / משפחה..."
                        onChange={(e) => updateGift(g.id, { guestName: e.target.value })}
                        className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-slate-800 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={g.sideGroup}
                        placeholder="צד כלה / חברים..."
                        onChange={(e) => updateGift(g.id, { sideGroup: e.target.value })}
                        className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-700 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={g.amount}
                        onChange={(e) =>
                          updateGift(g.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                        }
                        dir="ltr"
                        className="w-26 rounded-lg border border-emerald-200 bg-emerald-50/40 px-2 py-1 text-center text-xs font-extrabold text-emerald-900 focus:border-emerald-400 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={g.paymentMethod}
                        onChange={(e) =>
                          updateGift(g.id, { paymentMethod: e.target.value as GiftPaymentMethod })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      >
                        {GIFT_PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={g.checkNumberOrNotes}
                        placeholder="מס׳ צ׳ק / הערות..."
                        onChange={(e) => updateGift(g.id, { checkNumberOrNotes: e.target.value })}
                        className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-600 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={g.depositStatus}
                        onChange={(e) =>
                          updateGift(g.id, { depositStatus: e.target.value as GiftDepositStatus })
                        }
                        className={`w-full rounded-lg border px-2 py-1.5 text-xs font-bold focus:outline-none ${
                          g.depositStatus === 'הופקד'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {GIFT_DEPOSIT_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-center no-print">
                      <button
                        type="button"
                        onClick={() => deleteGift(g.id)}
                        aria-label={`מחיקת מתנה ${g.guestName}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Mapping & Preview Import Modal */}
      {importData && (
        <div
          className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center bg-slate-900/45 backdrop-blur-xs px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] no-print"
          onClick={() => setImportData(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl rounded-3xl border border-[#E8E4DC] bg-white p-5 sm:p-6 shadow-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  מיפוי עמודות לפני ייבוא מתנות ({importData.rows.length} שורות)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  התאימו כל שדה לעמודה המתאימה מהקובץ שלכם
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportData(null)}
                aria-label="סגירה"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { key: 'guestName', label: 'שם האורח / משפחה' },
                  { key: 'amount', label: 'סכום (₪)' },
                  { key: 'sideGroup', label: 'צד / קבוצה' },
                  { key: 'paymentMethod', label: 'אמצעי תשלום' },
                  { key: 'notes', label: 'מספר צ׳ק / הערות' },
                  { key: 'depositStatus', label: 'סטטוס הפקדה' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {label}
                  </label>
                  <select
                    value={colMap[key]}
                    onChange={(e) => setColMap((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="">— לא לייבא —</option>
                    {importData.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Preview first 3 rows */}
            <div className="rounded-xl border border-[#EFECE5] bg-[#FAF9F6] p-3 text-xs space-y-1.5">
              <div className="font-bold text-slate-700">תצוגה מקדימה (3 שורות ראשונות):</div>
              {importData.rows.slice(0, 3).map((r, i) => (
                <div key={i} className="flex flex-wrap gap-2 text-slate-600 border-t border-slate-200/60 pt-1">
                  <span className="font-bold text-slate-900">{colMap.guestName ? r[colMap.guestName] : '—'}</span>
                  <span>•</span>
                  <span className="font-bold text-emerald-700">{colMap.amount ? `${r[colMap.amount]} ₪` : '0 ₪'}</span>
                  {colMap.paymentMethod && r[colMap.paymentMethod] && (
                    <>
                      <span>•</span>
                      <span>{r[colMap.paymentMethod]}</span>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportData(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2C3531] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ייבא {importData.rows.length} מתנות
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
