import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  GUEST_GROUPS,
  GUEST_RSVP_STATUSES,
  GUEST_SIDES,
} from '../data/defaults';
import {
  GuestGroup,
  GuestItem,
  GuestRsvpStatus,
  GuestSide,
} from '../types';
import {
  downloadExcelTemplate,
  exportGuestsToCSV,
  findBestHeader,
  ParsedSpreadsheet,
  parseSpreadsheetFile,
} from '../utils/spreadsheetImport';

interface GuestsTabProps {
  guests: GuestItem[];
  coupleNames: string;
  onGuestsChange: (guests: GuestItem[]) => void;
  onSyncConfirmedToSimulator: (confirmedCount: number, couplesRatio?: number) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

function normalizeSide(raw: string): GuestSide {
  const v = raw.trim();
  if (v.includes('חתן') || v.toLowerCase().includes('groom')) return 'חתן';
  if (v.includes('כלה') || v.toLowerCase().includes('bride')) return 'כלה';
  return 'משותף';
}

function normalizeGroup(raw: string): GuestGroup {
  const v = raw.trim();
  if (v.includes('משפחה') || v.toLowerCase().includes('family')) return 'משפחה';
  if (v.includes('חבר') || v.toLowerCase().includes('friend')) return 'חברים';
  if (v.includes('עבודה') || v.toLowerCase().includes('work')) return 'עבודה';
  return 'אחר';
}

function normalizeRsvp(raw: string): GuestRsvpStatus {
  const v = raw.trim();
  if (v.includes('אישר') || v.includes('מגיע') && !v.includes('לא') || v.toLowerCase() === 'yes') {
    return 'אישר';
  }
  if (v.includes('לא') || v.toLowerCase() === 'no') return 'לא מגיע';
  if (v.includes('אולי') || v.toLowerCase().includes('maybe')) return 'אולי';
  return 'ממתין';
}

function formatWhatsAppPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) return `972${digits.slice(1)}`;
  return digits;
}

export const GuestsTab: React.FC<GuestsTabProps> = ({
  guests,
  coupleNames,
  onGuestsChange,
  onSyncConfirmedToSimulator,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [sideFilter, setSideFilter] = useState<GuestSide | 'הכל'>('הכל');
  const [groupFilter, setGroupFilter] = useState<GuestGroup | 'הכל'>('הכל');
  const [rsvpFilter, setRsvpFilter] = useState<GuestRsvpStatus | 'הכל'>('הכל');

  const [importData, setImportData] = useState<ParsedSpreadsheet | null>(null);
  const [colMap, setColMap] = useState({
    fullName: '',
    side: '',
    group: '',
    count: '',
    rsvpStatus: '',
    phone: '',
    notes: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => {
    let totalInvited = 0;
    let confirmed = 0;
    let pending = 0;
    let declined = 0;
    let confirmedCouplePeople = 0;

    for (const g of guests) {
      const c = Math.max(1, g.count || 1);
      totalInvited += c;
      if (g.rsvpStatus === 'אישר') {
        confirmed += c;
        if (c === 2) confirmedCouplePeople += 2;
      } else if (g.rsvpStatus === 'לא מגיע') {
        declined += c;
      } else {
        pending += c;
      }
    }

    const estimatedCouplesRatio =
      confirmed > 0 ? Math.round((confirmedCouplePeople / confirmed) * 100) : undefined;

    return { totalInvited, confirmed, pending, declined, estimatedCouplesRatio };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (sideFilter !== 'הכל' && g.side !== sideFilter) return false;
      if (groupFilter !== 'הכל' && g.group !== groupFilter) return false;
      if (rsvpFilter !== 'הכל' && g.rsvpStatus !== rsvpFilter) return false;
      if (q) {
        const hay = `${g.fullName} ${g.phone} ${g.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [guests, search, sideFilter, groupFilter, rsvpFilter]);

  const addGuest = () => {
    const newGuest: GuestItem = {
      id: `guest-${Date.now()}`,
      fullName: '',
      side: 'משותף',
      group: 'חברים',
      count: 2,
      rsvpStatus: 'ממתין',
      phone: '',
      notes: '',
    };
    onGuestsChange([newGuest, ...guests]);
  };

  const updateGuest = (id: string, patch: Partial<GuestItem>) => {
    onGuestsChange(guests.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const deleteGuest = (id: string) => {
    onGuestsChange(guests.filter((g) => g.id !== id));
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
        fullName: findBestHeader(parsed.headers, ['שם', 'אורח', 'name']) || parsed.headers[0] || '',
        side: findBestHeader(parsed.headers, ['צד', 'side']),
        group: findBestHeader(parsed.headers, ['קבוצה', 'קרבה', 'group']),
        count: findBestHeader(parsed.headers, ['כמות', 'מוזמנים', 'מספר', 'count']),
        rsvpStatus: findBestHeader(parsed.headers, ['סטטוס', 'אישור', 'הגעה', 'rsvp', 'status']),
        phone: findBestHeader(parsed.headers, ['טלפון', 'נייד', 'פלאפון', 'phone']),
        notes: findBestHeader(parsed.headers, ['הערות', 'רגישות', 'צמחוני', 'note']),
      });
      setImportData(parsed);
    } catch {
      onNotify('לא הצלחנו לקרוא את הקובץ. ודאו שזהו קובץ Excel (.xlsx) או CSV תקין.', 'error');
    }
  };

  const confirmImport = () => {
    if (!importData) return;
    const imported: GuestItem[] = importData.rows
      .map((row, idx) => {
        const fullName = colMap.fullName ? row[colMap.fullName] || '' : '';
        const rawCount = colMap.count ? row[colMap.count] || '1' : '1';
        const count = Math.max(1, parseInt(String(rawCount).replace(/[^\d]/g, ''), 10) || 1);
        return {
          id: `guest-imp-${Date.now()}-${idx}`,
          fullName: fullName || `מוזמן ${idx + 1}`,
          side: colMap.side ? normalizeSide(row[colMap.side] || '') : 'משותף',
          group: colMap.group ? normalizeGroup(row[colMap.group] || '') : 'חברים',
          count,
          rsvpStatus: colMap.rsvpStatus
            ? normalizeRsvp(row[colMap.rsvpStatus] || '')
            : 'ממתין',
          phone: colMap.phone ? row[colMap.phone] || '' : '',
          notes: colMap.notes ? row[colMap.notes] || '' : '',
        };
      })
      .filter((item) => item.fullName.trim() !== '');

    onGuestsChange([...imported, ...guests]);
    setImportData(null);
    onNotify(`יובאו בהצלחה ${imported.length} רשומות מוזמנים!`);
  };

  const handleDownloadTemplate = () => {
    downloadExcelTemplate(
      'תבנית_רשימת_מוזמנים.xlsx',
      ['שם מלא', 'צד', 'קבוצה', 'כמות מוזמנים', 'סטטוס אישור הגעה', 'טלפון', 'הערות'],
      [
        ['משפחת לוי (דוגמה)', 'חתן', 'משפחה', 4, 'אישר', '050-1234567', 'מנה צמחונית אחת'],
        ['דני ומיכל (דוגמה)', 'כלה', 'חברים', 2, 'אישר', '052-7654321', ''],
        ['עמית כהן (דוגמה)', 'משותף', 'עבודה', 1, 'ממתין', '054-9876543', 'נגישות'],
      ]
    );
  };

  const getRsvpStyle = (status: GuestRsvpStatus) => {
    switch (status) {
      case 'אישר':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700';
      case 'לא מגיע':
        return 'border-rose-200 bg-rose-50 text-rose-700';
      case 'אולי':
        return 'border-amber-200 bg-amber-50 text-amber-800';
      default:
        return 'border-slate-200 bg-[#FAF9F6] text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Strip + Sync to Simulator */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-[#B8956A]" />
              רשימת מוזמנים ואישורי הגעה
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              נהלו את כל המוזמנים, התקשרו או שלחו וואטסאפ בקליק, וסנכרנו את המאשרים לסימולטור
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (summary.confirmed === 0) {
                onNotify('אין עדיין מוזמנים שסטטוס ההגעה שלהם הוא "אישר"', 'error');
                return;
              }
              onSyncConfirmedToSimulator(summary.confirmed, summary.estimatedCouplesRatio);
            }}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#2C3531] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#D8B98E]" />
            <span>סנכרן כמות מאשרים לסימולטור ({summary.confirmed})</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#EFECE5] bg-[#FAF9F6] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>סה״כ הוזמנו</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {summary.totalInvited.toLocaleString('he-IL')}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>אישרו הגעה</span>
              <UserCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
              {summary.confirmed.toLocaleString('he-IL')}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-amber-800">
              <span>ממתינים / אולי</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-amber-800">
              {summary.pending.toLocaleString('he-IL')}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-rose-700">
              <span>לא מגיעים</span>
              <UserX className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-rose-700">
              {summary.declined.toLocaleString('he-IL')}
            </div>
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
              placeholder="חיפוש לפי שם, טלפון או הערות..."
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white pr-9 pl-3 py-1.5 text-base sm:text-xs font-medium text-slate-800 focus:border-[#B8956A] focus:outline-none"
            />
          </div>

          <select
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value as GuestSide | 'הכל')}
            aria-label="סינון לפי צד"
            className="min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-base sm:text-xs font-semibold text-slate-700"
          >
            <option value="הכל">כל הצדדים</option>
            {GUEST_SIDES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as GuestGroup | 'הכל')}
            aria-label="סינון לפי קבוצה"
            className="min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-base sm:text-xs font-semibold text-slate-700"
          >
            <option value="הכל">כל הקבוצות</option>
            {GUEST_GROUPS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            value={rsvpFilter}
            onChange={(e) => setRsvpFilter(e.target.value as GuestRsvpStatus | 'הכל')}
            aria-label="סינון לפי אישור הגעה"
            className="min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-base sm:text-xs font-semibold text-slate-700"
          >
            <option value="הכל">כל הסטטוסים</option>
            {GUEST_RSVP_STATUSES.map((r) => (
              <option key={r} value={r}>{r}</option>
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
            <span>ייבוא מוזמנים מקובץ</span>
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
              exportGuestsToCSV(guests, coupleNames);
              onNotify('רשימת המוזמנים יוצאה ל-Excel (CSV) בהצלחה');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#B8956A] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>ייצוא</span>
          </button>

          <button
            type="button"
            onClick={addGuest}
            className="inline-flex min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#9E7C53] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>הוסף מוזמן</span>
          </button>
        </div>
      </div>

      {/* Mobile Guest Cards */}
      <div className="md:hidden space-y-3 no-print">
        {filteredGuests.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-8 text-center">
            <div className="text-sm font-bold text-slate-700">
              {guests.length === 0
                ? 'רשימת המוזמנים עדיין ריקה'
                : 'לא נמצאו מוזמנים התואמים לסינון'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {guests.length === 0
                ? 'הוסיפו מוזמנים ידנית או ייבאו קובץ Excel / CSV קיים'
                : 'נסו לנקות את הסינון או החיפוש'}
            </p>
            {guests.length === 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={addGuest}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B8956A] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> הוסף מוזמן ראשון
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
          filteredGuests.map((g) => {
            const waPhone = formatWhatsAppPhone(g.phone);
            return (
              <div
                key={`mob-guest-${g.id}`}
                className="rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs space-y-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={g.fullName}
                    placeholder="שם מלא / משפחה..."
                    onChange={(e) => updateGuest(g.id, { fullName: e.target.value })}
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 font-bold text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => deleteGuest(g.id)}
                    aria-label={`מחיקת מוזמן ${g.fullName}`}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={g.side}
                    onChange={(e) => updateGuest(g.id, { side: e.target.value as GuestSide })}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-2 py-2 font-semibold text-slate-700"
                  >
                    {GUEST_SIDES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={g.group}
                    onChange={(e) => updateGuest(g.id, { group: e.target.value as GuestGroup })}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-2 py-2 font-semibold text-slate-700"
                  >
                    {GUEST_GROUPS.map((gr) => (
                      <option key={gr} value={gr}>{gr}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={g.count}
                    onChange={(e) =>
                      updateGuest(g.id, { count: Math.max(1, Number(e.target.value) || 1) })
                    }
                    dir="ltr"
                    aria-label="כמות מוזמנים"
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-2 py-2 text-center font-extrabold text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={g.rsvpStatus}
                    onChange={(e) =>
                      updateGuest(g.id, { rsvpStatus: e.target.value as GuestRsvpStatus })
                    }
                    className={`min-h-[44px] rounded-xl border px-2.5 py-2 font-bold ${getRsvpStyle(
                      g.rsvpStatus
                    )}`}
                  >
                    {GUEST_RSVP_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="tel"
                      value={g.phone}
                      placeholder="טלפון..."
                      onChange={(e) => updateGuest(g.id, { phone: e.target.value })}
                      dir="ltr"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-2.5 py-2 text-center text-slate-800"
                    />
                  </div>
                </div>

                {waPhone && (
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${g.phone.replace(/[^\d+]/g, '')}`}
                      className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF9F6] text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#B8956A]" /> חיוג
                    </a>
                    <a
                      href={`https://wa.me/${waPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> וואטסאפ
                    </a>
                  </div>
                )}

                <input
                  type="text"
                  value={g.notes}
                  placeholder="הערות (צמחוני / טבעוני / נגישות)..."
                  onChange={(e) => updateGuest(g.id, { notes: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200/80 bg-[#FAF9F6] px-3 py-2 text-slate-700 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                />
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Guests Table */}
      <div className="hidden md:block rounded-2xl border border-[#E8E4DC] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] bg-[#FAF9F6] text-xs font-bold text-slate-500">
                <th className="py-3.5 px-3 min-w-[170px]">שם מלא</th>
                <th className="py-3.5 px-3 w-28">צד</th>
                <th className="py-3.5 px-3 w-28">קבוצה</th>
                <th className="py-3.5 px-3 w-24 text-center">כמות</th>
                <th className="py-3.5 px-3 w-32">אישור הגעה</th>
                <th className="py-3.5 px-3 min-w-[175px]">טלפון</th>
                <th className="py-3.5 px-3 min-w-[160px]">הערות</th>
                <th className="py-3.5 px-3 w-12 no-print"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <div className="text-sm font-bold text-slate-700">
                      {guests.length === 0
                        ? 'רשימת המוזמנים עדיין ריקה'
                        : 'לא נמצאו מוזמנים התואמים לסינון'}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      לחצו על &quot;+ הוסף מוזמן&quot; או ייבאו קובץ Excel / CSV
                    </p>
                  </td>
                </tr>
              ) : (
                filteredGuests.map((g) => {
                  const waPhone = formatWhatsAppPhone(g.phone);
                  return (
                    <tr key={g.id} className="hover:bg-[#FAF9F6]/60 transition-colors">
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={g.fullName}
                          placeholder="שם מלא..."
                          onChange={(e) => updateGuest(g.id, { fullName: e.target.value })}
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-slate-800 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={g.side}
                          onChange={(e) => updateGuest(g.id, { side: e.target.value as GuestSide })}
                          className="w-full rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {GUEST_SIDES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={g.group}
                          onChange={(e) => updateGuest(g.id, { group: e.target.value as GuestGroup })}
                          className="w-full rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {GUEST_GROUPS.map((gr) => (
                            <option key={gr} value={gr}>{gr}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min={1}
                          value={g.count}
                          onChange={(e) =>
                            updateGuest(g.id, { count: Math.max(1, Number(e.target.value) || 1) })
                          }
                          dir="ltr"
                          className="w-16 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2 py-1 text-center text-xs font-bold text-slate-900"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={g.rsvpStatus}
                          onChange={(e) =>
                            updateGuest(g.id, { rsvpStatus: e.target.value as GuestRsvpStatus })
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 text-xs font-bold ${getRsvpStyle(
                            g.rsvpStatus
                          )}`}
                        >
                          {GUEST_RSVP_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="tel"
                            value={g.phone}
                            placeholder="050-0000000"
                            onChange={(e) => updateGuest(g.id, { phone: e.target.value })}
                            dir="ltr"
                            className="w-28 rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-700 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                          />
                          {waPhone && (
                            <>
                              <a
                                href={`tel:${g.phone.replace(/[^\d+]/g, '')}`}
                                title="חיוג"
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#B8956A]"
                              >
                                <Phone className="h-3.5 w-3.5" />
                              </a>
                              <a
                                href={`https://wa.me/${waPhone}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="שליחת הודעת וואטסאפ"
                                className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-50"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={g.notes}
                          placeholder="צמחוני / טבעוני / נגישות..."
                          onChange={(e) => updateGuest(g.id, { notes: e.target.value })}
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-600 hover:border-slate-200 focus:border-[#B8956A] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center no-print">
                        <button
                          type="button"
                          onClick={() => deleteGuest(g.id)}
                          aria-label={`מחיקת מוזמן ${g.fullName}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
                  מיפוי עמודות לפני ייבוא מוזמנים ({importData.rows.length} שורות)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  בדקו שהעמודות מהקובץ מופו נכון לפני ההוספה לרשימה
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
                  { key: 'fullName', label: 'שם מלא' },
                  { key: 'count', label: 'כמות מוזמנים' },
                  { key: 'side', label: 'צד (חתן / כלה / משותף)' },
                  { key: 'group', label: 'קבוצה' },
                  { key: 'rsvpStatus', label: 'סטטוס אישור הגעה' },
                  { key: 'phone', label: 'טלפון' },
                  { key: 'notes', label: 'הערות' },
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

            {/* Preview */}
            <div className="rounded-xl border border-[#EFECE5] bg-[#FAF9F6] p-3 text-xs space-y-1.5">
              <div className="font-bold text-slate-700">תצוגה מקדימה (3 שורות ראשונות):</div>
              {importData.rows.slice(0, 3).map((r, i) => (
                <div key={i} className="flex flex-wrap gap-2 text-slate-600 border-t border-slate-200/60 pt-1">
                  <span className="font-bold text-slate-900">{colMap.fullName ? r[colMap.fullName] : '—'}</span>
                  <span>•</span>
                  <span>כמות: {colMap.count ? r[colMap.count] || '1' : '1'}</span>
                  {colMap.phone && r[colMap.phone] && (
                    <>
                      <span>•</span>
                      <span dir="ltr">{r[colMap.phone]}</span>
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
                ייבא {importData.rows.length} מוזמנים
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
