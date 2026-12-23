import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  ClipboardList,
  Gift,
  ReceiptText,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AlcoholTab } from './components/AlcoholTab';
import { CloudModalMode, CloudSyncModal } from './components/CloudSyncModal';
import { ExpensesTab } from './components/ExpensesTab';
import { GiftsTab } from './components/GiftsTab';
import { GuestsTab } from './components/GuestsTab';
import { Header } from './components/Header';
import { KpiSummaryStrip } from './components/KpiSummaryStrip';
import { OnboardingModal } from './components/OnboardingModal';
import { SimulatorTab } from './components/SimulatorTab';
import {
  OnboardingValues,
  SmartOnboardingScreen,
} from './components/SmartOnboardingScreen';
import { VendorsTab } from './components/VendorsTab';
import { createBlankState, createDefaultState } from './data/defaults';
import { ActiveTab, WeddingState } from './types';
import { computeWeddingMetrics } from './utils/calculations';
import {
  CloudSession,
  createCloudBudget,
  getCodeFromUrl,
  loadCloudBudget,
  loadCloudSession,
  saveCloudBudget,
  saveCloudSession,
  subscribeToCloudBudget,
  verifyCloudSession,
} from './utils/cloudSync';
import {
  buildWhatsAppSummary,
  exportToCSV,
  exportToJSON,
  parseImportedJSON,
} from './utils/exportUtils';
import { isFirebaseConfigured } from './utils/firebase';
import { loadWeddingState, saveWeddingState, STORAGE_KEY } from './utils/storage';

const SMART_ONBOARDING_KEY = 'wedding-budget-smart-onboarding-done-v1';

function shouldShowInitialOnboarding(): boolean {
  try {
    // Skip onboarding if user opened a shared cloud link (?code=WED-XXXX)
    if (getCodeFromUrl()) return false;
    // Skip if user already completed or dismissed onboarding
    if (localStorage.getItem(SMART_ONBOARDING_KEY) === 'true') return false;
    // Skip if returning user already has a saved local budget or cloud session
    if (localStorage.getItem(STORAGE_KEY)) return false;
    if (loadCloudSession()) return false;
    return true;
  } catch {
    return false;
  }
}

export function App() {
  const [state, setState] = useState<WeddingState>(() => loadWeddingState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [showSmartOnboarding, setShowSmartOnboarding] = useState<boolean>(() =>
    shouldShowInitialOnboarding()
  );
  const [showHelpGuide, setShowHelpGuide] = useState<boolean>(false);
  const [showAlcoholModal, setShowAlcoholModal] = useState<boolean>(false);

  // Cloud Sync state
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(() =>
    isFirebaseConfigured() ? loadCloudSession() : null
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'local' | 'syncing' | 'synced' | 'error'
  >(() => (isFirebaseConfigured() && loadCloudSession() ? 'syncing' : 'local'));
  const [cloudModalMode, setCloudModalMode] = useState<CloudModalMode>(null);
  const [urlInviteCode, setUrlInviteCode] = useState<string>('');

  // Unique per-tab client ID to ignore our own echoed Firestore snapshots
  const clientIdRef = useRef<string>(
    `client-${Math.random().toString(36).slice(2, 10)}-${Date.now()}`
  );
  const isApplyingRemoteRef = useRef<boolean>(false);
  const isFirstAutoSaveRef = useRef<boolean>(true);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Detect ?code=WED-XXXX in URL on initial mount
  useEffect(() => {
    const codeFromUrl = getCodeFromUrl();
    if (!codeFromUrl) return;

    const existing = loadCloudSession();
    if (!existing || existing.weddingCode !== codeFromUrl) {
      setUrlInviteCode(codeFromUrl);
      setCloudModalMode('load');
    }
  }, []);

  // Re-verify saved cloud session on startup & subscribe to real-time updates
  useEffect(() => {
    if (!cloudSession || !isFirebaseConfigured()) {
      setCloudSyncStatus('local');
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | null = null;

    setCloudSyncStatus('syncing');

    verifyCloudSession(cloudSession).then((remoteState) => {
      if (!active) return;
      if (!remoteState) {
        // Session invalid or document deleted
        saveCloudSession(null);
        setCloudSession(null);
        setCloudSyncStatus('local');
        showToast('החיבור לתקציב הענן פג — עברנו לשמירה מקומית', 'error');
        return;
      }

      isApplyingRemoteRef.current = true;
      setState(remoteState);
      saveWeddingState(remoteState);
      setCloudSyncStatus('synced');

      unsubscribe = subscribeToCloudBudget(
        cloudSession,
        clientIdRef.current,
        (updatedRemote) => {
          isApplyingRemoteRef.current = true;
          setState(updatedRemote);
          saveWeddingState(updatedRemote);
          setCloudSyncStatus('synced');
        },
        () => {
          setCloudSyncStatus('error');
        }
      );
    });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [cloudSession]);

  // Auto-save to localStorage (fast, 250ms) — skip initial mount & smart onboarding
  useEffect(() => {
    if (showSmartOnboarding) return;
    if (isFirstAutoSaveRef.current) {
      isFirstAutoSaveRef.current = false;
      return;
    }
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      saveWeddingState({ ...state, lastUpdated: new Date().toISOString() });
      setSaveStatus('saved');
    }, 250);
    return () => clearTimeout(timer);
  }, [state, showSmartOnboarding]);

  // Debounced Cloud Firestore write (600ms) so dragging sliders remains silky smooth
  useEffect(() => {
    if (!cloudSession || !isFirebaseConfigured()) return;

    if (isApplyingRemoteRef.current) {
      isApplyingRemoteRef.current = false;
      return;
    }

    setCloudSyncStatus('syncing');
    const timer = setTimeout(async () => {
      try {
        await saveCloudBudget(cloudSession, state, clientIdRef.current);
        setCloudSyncStatus('synced');
      } catch (err) {
        console.error('Debounced Firestore save failed:', err);
        setCloudSyncStatus('error');
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [state, cloudSession]);

  const metrics = useMemo(() => computeWeddingMetrics(state), [state]);

  const handleCreateCloud = async (pin: string): Promise<CloudSession> => {
    const newSession = await createCloudBudget(state, pin, clientIdRef.current);
    saveCloudSession(newSession);
    isApplyingRemoteRef.current = true;
    setCloudSession(newSession);
    setCloudSyncStatus('synced');
    showToast(`נוצר קוד חתונה בענן: ${newSession.weddingCode}`);
    return newSession;
  };

  const handleLoadCloud = async (
    weddingCode: string,
    pin: string
  ): Promise<void> => {
    const { session, state: loadedState } = await loadCloudBudget(
      weddingCode,
      pin
    );
    saveCloudSession(session);
    isApplyingRemoteRef.current = true;
    setState(loadedState);
    saveWeddingState(loadedState);
    setCloudSession(session);
    setCloudSyncStatus('synced');
    setUrlInviteCode('');
    try {
      localStorage.setItem(SMART_ONBOARDING_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setShowSmartOnboarding(false);
    // Clean ?code= from URL after successful join
    const url = new URL(window.location.href);
    if (url.searchParams.has('code')) {
      url.searchParams.delete('code');
      window.history.replaceState({}, '', url.toString());
    }
    showToast(`התחברתם בהצלחה לתקציב ${session.weddingCode}`);
  };

  const handleDisconnectCloud = () => {
    if (
      window.confirm(
        `להתנתק מתקציב הענן (${cloudSession?.weddingCode})? הנתונים הנוכחיים יישמרו מקומית במכשיר זה.`
      )
    ) {
      saveCloudSession(null);
      setCloudSession(null);
      setCloudSyncStatus('local');
      showToast('התנתקתם מהענן — עובדים כעת בשמירה מקומית בלבד');
    }
  };

  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const imported = parseImportedJSON(content);
      if (!imported) {
        showToast('הקובץ שנבחר אינו קובץ גיבוי תקין', 'error');
        return;
      }
      setState(imported);
      showToast('קובץ הגיבוי נטען בהצלחה!');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleResetDefault = () => {
    if (
      window.confirm(
        'האם לאפס את כל הנתונים לערכי ברירת המחדל? השינויים הנוכחיים יוחלפו.'
      )
    ) {
      setState(createDefaultState());
      showToast('הנתונים אופסו לערכי ברירת המחדל');
    }
  };

  const handleResetBlank = () => {
    if (
      window.confirm(
        'האם להתחיל מטופס ריק? רשימת הספקים וההוצאות הנוספות ינוקו.'
      )
    ) {
      setState(createBlankState());
      showToast('נוצר טופס חדש ונקי');
    }
  };

  const handleSyncVendorsToExpenses = (): number => {
    const totalsByExpId: Record<string, number> = {};
    for (const v of state.vendors) {
      if (v.expenseItemId && v.agreedPrice > 0) {
        totalsByExpId[v.expenseItemId] =
          (totalsByExpId[v.expenseItemId] || 0) + v.agreedPrice;
      }
    }

    let updatedCount = 0;
    const nextExpenses = state.expenses.map((exp) => {
      if (exp.isVenue) return exp;
      const vendorSum = totalsByExpId[exp.id];
      if (vendorSum !== undefined && vendorSum !== exp.quantity * exp.unitPrice) {
        updatedCount += 1;
        return {
          ...exp,
          quantity: 1,
          unitPrice: vendorSum,
          active: true,
        };
      }
      return exp;
    });

    if (updatedCount > 0) {
      setState((prev) => ({ ...prev, expenses: nextExpenses }));
    }
    return updatedCount;
  };

  const completeSmartOnboarding = (nextState: WeddingState, message: string) => {
    try {
      localStorage.setItem(SMART_ONBOARDING_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    saveWeddingState(nextState);
    setState(nextState);
    setActiveTab('simulator');
    setShowSmartOnboarding(false);
    showToast(message);
  };

  const handleOnboardingBuildWithDefaults = (values: OnboardingValues) => {
    const base = createDefaultState();
    const nextState: WeddingState = {
      ...base,
      coupleNames: values.coupleNames,
      weddingDate: values.weddingDate,
      simulation: {
        ...base.simulation,
        totalGuests: values.totalGuests,
      },
      venue: {
        ...base.venue,
        pricePerPlate: values.pricePerPlate,
        minVenueGuests: values.totalGuests,
        reservePlatePrice: values.pricePerPlate,
      },
      lastUpdated: new Date().toISOString(),
    };
    completeSmartOnboarding(nextState, 'התקציב הראשוני שלכם מוכן! מזל טוב 💍');
  };

  const handleOnboardingStartBlank = (values: OnboardingValues) => {
    const base = createDefaultState();
    const nextState: WeddingState = {
      ...base,
      coupleNames: values.coupleNames,
      weddingDate: values.weddingDate,
      simulation: {
        ...base.simulation,
        totalGuests: values.totalGuests,
      },
      venue: {
        ...base.venue,
        pricePerPlate: values.pricePerPlate,
        minVenueGuests: values.totalGuests,
        reservePlatePrice: values.pricePerPlate,
      },
      expenses: base.expenses.map((exp) =>
        exp.isVenue ? exp : { ...exp, unitPrice: 0 }
      ),
      vendors: [],
      lastUpdated: new Date().toISOString(),
    };
    completeSmartOnboarding(nextState, 'תבנית נקייה (0 ₪) מוכנה למילוי');
  };

  const handleCopyWhatsAppSummary = async () => {
    const summaryText = buildWhatsAppSummary(state, metrics);
    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('הסיכום הועתק! אפשר להדביק עכשיו בוואטסאפ');
    } catch {
      window.prompt('העתיקו את הסיכום להדבקה בוואטסאפ:', summaryText);
    }
  };

  const handleSyncConfirmedGuestsToSimulator = (
    confirmedCount: number,
    couplesRatio?: number
  ) => {
    setState((prev) => ({
      ...prev,
      simulation: {
        ...prev.simulation,
        totalGuests: confirmedCount,
        ...(couplesRatio !== undefined ? { couplesRatio } : {}),
      },
    }));
    showToast(
      `כמות המוזמנים בסימולטור עודכנה ל-${confirmedCount.toLocaleString('he-IL')} מאשרים!`
    );
  };

  const handleSyncAlcoholToExpenses = (totalAlcoholCost: number) => {
    setState((prev) => {
      const hasAlcoholRow = prev.expenses.some(
        (e) => e.id === 'exp-alcohol' || e.name.includes('שתייה חריפה')
      );
      const nextExpenses = hasAlcoholRow
        ? prev.expenses.map((e) =>
            e.id === 'exp-alcohol' || e.name.includes('שתייה חריפה')
              ? { ...e, quantity: 1, unitPrice: totalAlcoholCost, active: true }
              : e
          )
        : [
            ...prev.expenses,
            {
              id: 'exp-alcohol',
              name: 'שתייה חריפה לבר',
              category: 'אולם ואוכל' as const,
              quantity: 1,
              unitPrice: totalAlcoholCost,
              active: true,
            },
          ];
      return { ...prev, expenses: nextExpenses };
    });
    setShowAlcoholModal(false);
    showToast('סעיף "שתייה חריפה לבר" עודכן בתקציב ההוצאות!');
  };

  const currentBudgetAlcoholPrice = useMemo(() => {
    const row = state.expenses.find(
      (e) => e.id === 'exp-alcohol' || e.name.includes('שתייה חריפה')
    );
    if (!row || !row.active) return 0;
    return row.quantity * row.unitPrice;
  }, [state.expenses]);

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'simulator',
      label: 'סימולטור הכנסות',
      shortLabel: 'סימולטור',
      icon: <Calculator className="h-4 w-4" />,
    },
    {
      id: 'expenses',
      label: 'הוצאות ותקציב',
      shortLabel: 'הוצאות',
      icon: <ReceiptText className="h-4 w-4" />,
      badge: String(state.expenses.filter((e) => e.active).length),
    },
    {
      id: 'vendors',
      label: 'ספקים ותשלומים',
      shortLabel: 'ספקים',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: String(state.vendors.length),
    },
    {
      id: 'guests',
      label: 'רשימת מוזמנים',
      shortLabel: 'מוזמנים',
      icon: <Users className="h-4 w-4" />,
      badge: state.guests.length > 0 ? String(state.guests.length) : undefined,
    },
    {
      id: 'gifts',
      label: 'מתנות בפועל',
      shortLabel: 'מתנות',
      icon: <Gift className="h-4 w-4" />,
      badge: state.gifts.length > 0 ? String(state.gifts.length) : undefined,
    },
  ];

  if (showSmartOnboarding) {
    return (
      <>
        <SmartOnboardingScreen
          onBuildWithDefaults={handleOnboardingBuildWithDefaults}
          onStartBlank={handleOnboardingStartBlank}
          onOpenLoadCloud={() => setCloudModalMode('load')}
        />
        <CloudSyncModal
          mode={cloudModalMode}
          initialCode={urlInviteCode}
          activeSession={cloudSession}
          onClose={() => setCloudModalMode(null)}
          onCreateCloud={handleCreateCloud}
          onLoadCloud={handleLoadCloud}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header
        coupleNames={state.coupleNames}
        weddingDate={state.weddingDate}
        onCoupleNamesChange={(coupleNames) =>
          setState((prev) => ({ ...prev, coupleNames }))
        }
        onWeddingDateChange={(weddingDate) =>
          setState((prev) => ({ ...prev, weddingDate }))
        }
        onExportCSV={() => {
          exportToCSV(state, metrics);
          showToast('קובץ Excel (CSV) יוצא בהצלחה');
        }}
        onExportJSON={() => {
          exportToJSON(state);
          showToast('קובץ גיבוי JSON הורד בהצלחה');
        }}
        onImportJSON={handleImportJSON}
        onPrint={() => window.print()}
        onResetDefault={handleResetDefault}
        onResetBlank={handleResetBlank}
        saveStatus={saveStatus}
        cloudSession={cloudSession}
        cloudSyncStatus={cloudSyncStatus}
        onOpenCreateCloud={() => setCloudModalMode('create')}
        onOpenLoadCloud={() => setCloudModalMode('load')}
        onOpenShareCloud={() => setCloudModalMode('share')}
        onDisconnectCloud={handleDisconnectCloud}
        onOpenOnboarding={() => setShowHelpGuide(true)}
        onCopyWhatsAppSummary={handleCopyWhatsAppSummary}
      />

      {/* Quick-Start Help Guide Modal (reopenable anytime via "איך זה עובד?") */}
      <OnboardingModal
        open={showHelpGuide}
        onClose={() => setShowHelpGuide(false)}
      />

      {/* Cloud Sync Modal */}
      <CloudSyncModal
        mode={cloudModalMode}
        initialCode={urlInviteCode}
        activeSession={cloudSession}
        onClose={() => setCloudModalMode(null)}
        onCreateCloud={handleCreateCloud}
        onLoadCloud={handleLoadCloud}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 no-print">
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-bold shadow-lg ${
              toast.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Live KPI Summary Strip */}
        <KpiSummaryStrip
          metrics={metrics}
          totalGuests={state.simulation.totalGuests}
        />

        {/* Navigation Tabs (clean 5-tab bar: scrollable on mobile, 5-col grid on desktop) */}
        <nav
          aria-label="ניווט ראשי"
          className="rounded-2xl border border-[#E8E4DC] bg-white p-1.5 shadow-xs no-print"
        >
          <div className="flex lg:grid lg:grid-cols-5 gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 lg:px-2 py-2 text-xs sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2C3531] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#FAF9F6] hover:text-slate-900'
                  }`}
                >
                  <span className={active ? 'text-[#D8B98E]' : 'text-slate-400'}>
                    {tab.icon}
                  </span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  {tab.badge && (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Tab View */}
        <section aria-live="polite">
          {activeTab === 'simulator' && (
            <SimulatorTab
              simulation={state.simulation}
              metrics={metrics}
              onChange={(simulation) =>
                setState((prev) => ({ ...prev, simulation }))
              }
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesTab
              venue={state.venue}
              totalGuests={state.simulation.totalGuests}
              expenses={state.expenses}
              vendors={state.vendors}
              metrics={metrics}
              onVenueChange={(venue) => setState((prev) => ({ ...prev, venue }))}
              onExpensesChange={(expenses) =>
                setState((prev) => ({ ...prev, expenses }))
              }
              onOpenAlcoholCalculator={() => setShowAlcoholModal(true)}
            />
          )}

          {activeTab === 'vendors' && (
            <VendorsTab
              vendors={state.vendors}
              expenses={state.expenses}
              onVendorsChange={(vendors) =>
                setState((prev) => ({ ...prev, vendors }))
              }
              onSyncVendorsToExpenses={handleSyncVendorsToExpenses}
            />
          )}

          {activeTab === 'guests' && (
            <GuestsTab
              guests={state.guests}
              coupleNames={state.coupleNames}
              onGuestsChange={(guests) =>
                setState((prev) => ({ ...prev, guests }))
              }
              onSyncConfirmedToSimulator={handleSyncConfirmedGuestsToSimulator}
              onNotify={showToast}
            />
          )}

          {activeTab === 'gifts' && (
            <GiftsTab
              gifts={state.gifts}
              metrics={metrics}
              coupleNames={state.coupleNames}
              onGiftsChange={(gifts) =>
                setState((prev) => ({ ...prev, gifts }))
              }
              onNotify={showToast}
            />
          )}
        </section>

        {/* Alcohol Calculator Modal (accessible from Expenses tab) */}
        {showAlcoholModal && (
          <div
            className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center bg-slate-900/45 backdrop-blur-xs px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] no-print"
            onClick={() => setShowAlcoholModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="מחשבון אלכוהול אוטומטי"
              className="relative w-full max-w-4xl rounded-3xl border border-[#E8E4DC] bg-[#FAF9F6] p-4 sm:p-6 shadow-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-[#84643E] bg-[#B8956A]/12 rounded-full px-3 py-1">
                  מחשבון עזר לתקציב הבר
                </span>
                <button
                  type="button"
                  onClick={() => setShowAlcoholModal(false)}
                  aria-label="סגירת מחשבון אלכוהול"
                  className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <AlcoholTab
                totalGuests={state.simulation.totalGuests}
                alcohol={state.alcohol}
                currentBudgetAlcoholPrice={currentBudgetAlcoholPrice}
                onAlcoholChange={(alcohol) =>
                  setState((prev) => ({ ...prev, alcohol }))
                }
                onSyncToExpenses={handleSyncAlcoholToExpenses}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="mt-10 border-t border-[#E8E4DC] bg-white/70 py-5 text-center text-xs text-slate-500 no-print">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-medium text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-[#B8956A]" />
            <span>
              {cloudSession
                ? `מתכנן תקציב חתונה — מסונכרן בזמן אמת בענן (${cloudSession.weddingCode})`
                : 'מתכנן תקציב חתונה — שמירה מקומית אוטומטית + אפשרות לסנכרון ענן בזמן אמת'}
            </span>
          </div>
          <div>מזל טוב ובהצלחה בתכנון האירוע!</div>
        </div>
      </footer>
    </div>
  );
}

export default App;
