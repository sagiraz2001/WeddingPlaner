import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  CloudUpload,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  X,
} from 'lucide-react';
import { CloudSession, getShareLink, isValidPin, normalizeWeddingCode } from '../utils/cloudSync';
import { isFirebaseConfigured } from '../utils/firebase';

export type CloudModalMode = 'create' | 'load' | 'share' | null;

interface CloudSyncModalProps {
  mode: CloudModalMode;
  initialCode?: string;
  activeSession?: CloudSession | null;
  onClose: () => void;
  onCreateCloud: (pin: string) => Promise<CloudSession>;
  onLoadCloud: (weddingCode: string, pin: string) => Promise<void>;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  mode,
  initialCode = '',
  activeSession,
  onClose,
  onCreateCloud,
  onLoadCloud,
}) => {
  const [pin, setPin] = useState('');
  const [weddingCode, setWeddingCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSession, setCreatedSession] = useState<CloudSession | null>(null);
  const [copied, setCopied] = useState(false);

  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    if (mode) {
      setPin('');
      setError(null);
      setCopied(false);
      setCreatedSession(mode === 'share' && activeSession ? activeSession : null);
      setWeddingCode(initialCode ? normalizeWeddingCode(initialCode) : '');
    }
  }, [mode, initialCode, activeSession]);

  if (!mode) return null;

  const handlePinChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
    setError(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPin(pin)) {
      setError('יש להזין קוד PIN בן 4 ספרות (לדוגמה: 1234).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const session = await onCreateCloud(pin);
      setCreatedSession(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'אירעה שגיאה בשמירה לענן.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = normalizeWeddingCode(weddingCode);
    if (!cleanedCode) {
      setError('יש להזין קוד חתונה (לדוגמה: WED-4821).');
      return;
    }
    if (!isValidPin(pin)) {
      setError('יש להזין קוד PIN בן 4 ספרות.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onLoadCloud(cleanedCode, pin);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בטעינת התקציב מהענן.');
    } finally {
      setLoading(false);
    }
  };

  const shareCode = createdSession?.weddingCode || '';
  const shareUrl = shareCode ? getShareLink(shareCode) : '';

  const handleCopyShare = async () => {
    if (!shareCode) return;
    const text = `קוד החתונה שלנו: ${shareCode}\nקישור לתקציב המשותף: ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      window.prompt('העתיקו את קוד החתונה והקישור:', text);
    }
  };

  const handleWhatsAppShare = () => {
    if (!shareCode) return;
    const text = `היי! פתחתי לנו תקציב חתונה משותף 💍\nקוד חתונה: ${shareCode}\nקישור לכניסה מהירה: ${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center bg-slate-900/45 backdrop-blur-xs px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-modal-title"
        className="w-full max-w-md rounded-3xl border border-[#E8E4DC] bg-white p-5 sm:p-6 shadow-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B8956A]/15 text-[#8C6D46]">
              {createdSession ? (
                <Cloud className="h-5 w-5" />
              ) : mode === 'create' ? (
                <CloudUpload className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2
                id="cloud-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                {createdSession
                  ? 'התקציב מסונכרן בענן!'
                  : mode === 'create'
                    ? 'שמירה בענן ויצירת קוד חתונה'
                    : 'טעינת תקציב קיים מהענן'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {createdSession
                  ? 'שתפו את הקוד והקישור עם בן/בת הזוג לעבודה משותפת בזמן אמת'
                  : mode === 'create'
                    ? 'ללא הרשמה וללא סיסמאות מורכבות — רק קוד חתונה ו-4 ספרות'
                    : 'הזינו את קוד החתונה וקוד ה-PIN בן 4 הספרות'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Firebase Not Configured Notice */}
        {!firebaseReady && !createdSession && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>חיבור Firebase טרם הוגדר</span>
            </div>
            <p className="leading-relaxed text-amber-800">
              כרגע האפליקציה פועלת במצב <strong>שמירה מקומית בלבד</strong>. כדי
              להפעיל סנכרון בענן, העתיקו את הקובץ <code className="bg-amber-100 px-1 rounded">.env.example</code> לקובץ <code className="bg-amber-100 px-1 rounded">.env</code> ומלאו את פרטי פרויקט ה-Firebase שלכם.
            </p>
          </div>
        )}

        {/* Confirmation / Share Screen */}
        {createdSession ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border-2 border-[#B8956A]/35 bg-[#FDFBF7] p-4 text-center space-y-1.5">
              <div className="text-xs font-semibold text-slate-500">
                קוד החתונה שלכם
              </div>
              <div
                dir="ltr"
                className="text-3xl font-extrabold tracking-widest text-[#7A5C38]"
              >
                {shareCode}
              </div>
              <div className="text-[11px] text-slate-500">
                שמרו את הקוד יחד עם קוד ה-PIN בן 4 הספרות שבחרתם
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2.5 flex items-center gap-2 text-xs text-slate-600">
              <Link2 className="h-4 w-4 shrink-0 text-[#B8956A]" />
              <span dir="ltr" className="truncate font-mono text-[11px]">
                {shareUrl}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2C3531] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-slate-800 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>הועתק ללוח!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>העתק קוד וקישור לשיתוף</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 transition-all hover:bg-emerald-100 cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                <span>שלח בוואטסאפ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              חזרה לתקציב
            </button>
          </div>
        ) : mode === 'create' ? (
          /* Create Cloud Budget Form */
          <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                בחרו קוד PIN סודי בן 4 ספרות
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  placeholder="לדוגמה: 1234"
                  disabled={!firebaseReady || loading}
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] py-2.5 pr-10 pl-4 text-center text-lg font-extrabold tracking-[0.4em] text-slate-900 placeholder:tracking-normal placeholder:text-xs placeholder:font-normal focus:border-[#B8956A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8956A]/20 disabled:opacity-50"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                מיד לאחר הלחיצה ייווצר קוד חתונה קצר (למשל WED-4821) שיאפשר לכם
                להתחבר מכל מכשיר.
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!firebaseReady || loading || pin.length !== 4}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8956A] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-[#9E7C53] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>יוצר תקציב בענן...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="h-4 w-4" />
                  <span>צור קוד חתונה ושמור בענן</span>
                </>
              )}
            </button>
          </form>
        ) : (
          /* Load / Join Cloud Budget Form */
          <form onSubmit={handleLoadSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                קוד חתונה
              </label>
              <input
                type="text"
                value={weddingCode}
                onChange={(e) => {
                  setWeddingCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="WED-4821"
                disabled={!firebaseReady || loading}
                dir="ltr"
                className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-4 py-2.5 text-center text-base font-extrabold tracking-widest text-slate-900 placeholder:text-slate-400 focus:border-[#B8956A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8956A]/20 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                קוד PIN בן 4 ספרות
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus={Boolean(initialCode)}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  placeholder="••••"
                  disabled={!firebaseReady || loading}
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] py-2.5 pr-10 pl-4 text-center text-lg font-extrabold tracking-[0.4em] text-slate-900 focus:border-[#B8956A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8956A]/20 disabled:opacity-50"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                !firebaseReady ||
                loading ||
                !weddingCode.trim() ||
                pin.length !== 4
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2C3531] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>מתחבר לתקציב...</span>
                </>
              ) : (
                <>
                  <Cloud className="h-4 w-4" />
                  <span>טען תקציב והתחבר לסנכרון חי</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
